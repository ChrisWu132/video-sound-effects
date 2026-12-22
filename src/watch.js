// Finds the moments worth a sound: cuts, slides, things popping in, typing and clicks. Only ffmpeg, no model.
// Each frame becomes a grid of small cells. What matters is which cells start to move after being still.
import { spawn } from "node:child_process";

const FPS = 25, CELL = 4, LONG = 320;
const REST = 8; // frames a cell must be still before moving again counts as new

/** Decode small grey frames and keep, per cell, its brightness and whether it changed. */
export function frames(video, { width, height, index = "v:0" }) {
  const k = LONG / Math.max(width, height), size = (n) => Math.max(CELL, Math.round((n * k) / CELL) * CELL);
  const w = size(width), h = size(height), cols = w / CELL, rows = h / CELL, bytes = w * h;
  const args = ["-v", "error", "-i", video, "-an", "-filter_complex", `[0:${index}]split[a][b];[a]scale=320:-2,select='gt(scene,0.25)',metadata=print:file='pipe\\:2',nullsink;[b]fps=${FPS}:start_time=0,scale=${w}:${h}:flags=area,format=gray[small]`, "-map", "[small]", "-f", "rawvideo", "pipe:1"];
  return new Promise((done, fail) => {
    const p = spawn("ffmpeg", args), light = [], moved = [];
    let log = "", prev = Buffer.alloc(bytes), cur = Buffer.alloc(bytes), at = 0;
    const take = () => {
      const l = new Uint8Array(cols * rows), m = new Uint8Array(cols * rows);
      for (let r = 0, c = 0; r < rows; r++) for (let q = 0; q < cols; q++, c++) {
        let sum = 0, n = 0;
        for (let y = r * CELL; y < (r + 1) * CELL; y++) for (let i = y * w + q * CELL, e = i + CELL; i < e; i++) { sum += cur[i]; if (Math.abs(cur[i] - prev[i]) > 12) n++; }
        l[c] = sum / (CELL * CELL); m[c] = light.length && n >= 2 ? 1 : 0;
      }
      light.push(l); moved.push(m); [prev, cur] = [cur, prev];
    };
    p.stdout.on("data", (d) => { for (let i = 0; i < d.length;) { const n = Math.min(d.length - i, bytes - at); d.copy(cur, at, i, i + n); i += n; at += n; if (at === bytes) { take(); at = 0; } } });
    p.stderr.on("data", (d) => { log += d; });
    p.on("error", fail);
    p.on("close", (code) => code ? fail(new Error(log.trim().slice(-800))) : done({ cols, rows, light, moved, cuts: [...log.matchAll(/pts_time:([\d.]+)[\s\S]*?scene_score=([\d.]+)/g)].map((m) => ({ at: Number(m[1]), score: Number(m[2]) })) }));
  });
}

/** Turn frames into [{ kind: "cut" | "slide" | "appear" | "typing" | "click", at, until?, score? }], in order. */
export function moments({ cols, rows, light, moved, cuts }) {
  const cells = cols * rows, total = light.length, last = new Int32Array(cells).fill(-99), cutAt = cuts.map((c) => Math.round(c.at * FPS));
  const nearCut = (t, before, after) => cutAt.some((c) => t >= c - before && t <= c + after);
  const col = (c) => c % cols, row = (c) => Math.floor(c / cols);
  const mean = (list, f) => list.reduce((s, c) => s + f(c), 0) / list.length;
  const range = (list, f) => { let lo = Infinity, hi = -Infinity; for (const c of list) { lo = Math.min(lo, f(c)); hi = Math.max(hi, f(c)); } return [lo, hi]; };
  // Cells that start to move near each other, in neighbouring frames, make one burst. Things in different places stay apart.
  const bursts = [], busy = [];
  let open = [];
  for (let t = 0; t < total; t++) {
    const now = new Set(); let n = 0;
    for (let c = 0; c < cells; c++) if (moved[t][c]) { n++; if (t - last[c] > REST) now.add(c); last[c] = t; }
    busy.push(n / cells);
    if (nearCut(t, 1, 1)) { open = []; continue; }
    open = open.filter((b) => t - b.end <= 3);
    for (const first of now) {
      now.delete(first);
      const group = [first];
      for (let i = 0; i < group.length; i++) for (let y = row(group[i]) - 2; y <= row(group[i]) + 2; y++) for (let x = col(group[i]) - 3; x <= col(group[i]) + 3; x++) {
        const c = y * cols + x;
        if (x >= 0 && x < cols && now.delete(c)) group.push(c);
      }
      const [x0, x1] = range(group, col), [y0, y1] = range(group, row);
      const b = open.find((o) => x0 <= o.box[1] + 5 && x1 >= o.box[0] - 5 && y0 <= o.box[3] + 2 && y1 >= o.box[2] - 2);
      if (!b) { const made = { start: t, end: t, steps: [group], box: [x0, x1, y0, y1] }; bursts.push(made); open.push(made); continue; }
      if (b.end === t) { b.steps.at(-1).push(...group); b.box = [Math.min(b.box[0], x0), Math.max(b.box[1], x1), Math.min(b.box[2], y0), Math.max(b.box[3], y1)]; } else { b.steps.push(group); b.end = t; b.box = [x0, x1, y0, y1]; }
    }
  }
  const describe = (b) => {
    const all = [...new Set(b.steps.flat())], before = light[Math.max(0, b.start - 1)], after = light[Math.min(total - 1, b.end + 6)];
    let from = b.start - 1; // look back 1.5 s, but not past a cut or a slide
    while (from > 0 && from > b.start - 38 && busy[from - 1] < 0.12) from--;
    const [left, right] = range(all, col), [top, bottom] = range(all, row);
    let restless = 0;
    for (const c of all) for (let t = from; t < b.start - 1; t++) if (moved[t][c]) { restless++; break; }
    return { ...b, all, left, right, top, bottom, share: all.length / cells, filled: all.length / ((right - left + 1) * (bottom - top + 1)),
      trail: mean(b.steps.slice(0, Math.ceil(b.steps.length * 0.6)).flat(), (c) => (Math.abs(before[c] - after[c]) > 4 ? 1 : 0)), stays: mean(all, (c) => (Math.abs(before[c] - after[c]) > 4 ? 1 : 0)), change: mean(all, (c) => Math.abs(before[c] - after[c])), restless: restless / all.length,
      first: [mean(b.steps[0], col), mean(b.steps[0], row)], final: [mean(b.steps.at(-1), col), mean(b.steps.at(-1), row)] };
  };
  // How much moves in the second before and after: a slide sits between two still pictures, a moving camera does not.
  const around = (b) => { const s = [...busy.slice(Math.max(0, b.start - 25), b.start), ...busy.slice(b.end + 8, b.end + 25)]; return s.length ? s.reduce((x, y) => x + y, 0) / s.length : 1; };
  // Filmed footage has noise everywhere; a screen recording or an animation is perfectly still where nothing happens.
  // In footage only cuts and slides count. Checked per second, from the light that drifts without really moving.
  const noise = new Map();
  const filmed = (b) => {
    const s = Math.floor(b.start / FPS);
    if (!noise.has(s)) {
      let n = 0;
      for (let c = 0; c < cells; c++) { let drift = 0; for (let t = Math.max(1, (s - 1) * FPS); t < Math.min(total, (s + 2) * FPS); t++) if (!moved[t][c] && light[t][c] !== light[t - 1][c] && ++drift === 6) { n++; break; } }
      noise.set(s, n / cells);
    }
    return noise.get(s) > 0.1;
  };
  const found = cuts.map((c) => ({ kind: "cut", at: c.at, score: c.score }));
  const add = (kind, t, more) => found.push({ kind, at: Math.round(Math.max(0, (t - 0.5) / FPS) * 100) / 100, ...more });
  const isPointer = (b) => b.steps.length >= 4 && b.trail < 0.45 && Math.hypot(b.final[0] - b.first[0], b.final[1] - b.first[1]) >= 4 && mean(b.steps, (s) => s.length) <= cells * 0.005;
  const isCaret = (b) => b.steps.length === 1 && b.all.length <= 4;
  const list = bursts.filter((b) => !filmed(b) || new Set(b.steps.flat()).size >= cells * 0.3).map(describe), used = new Set();

  // Typing: small bursts in one line, in quick rhythm, spreading sideways.
  for (let i = 0; i < list.length; i++) {
    if (used.has(i) || isPointer(list[i])) continue;
    const group = [list[i]], index = [i]; let [top, bottom] = [list[i].top, list[i].bottom];
    for (let j = i + 1; j < list.length && list[j].start - group.at(-1).end <= 12; j++) {
      const b = list[j], y0 = Math.min(top, b.top), y1 = Math.max(bottom, b.bottom);
      if (used.has(j) || isPointer(b) || cutAt.some((c) => c > group.at(-1).end && c <= b.start) || b.steps.some((s) => s.length > cells * 0.012) || y1 - y0 > rows * 0.2 || b.top > bottom || b.bottom < top) continue;
      group.push(b); index.push(j); [top, bottom] = [y0, y1];
    }
    // A caret that blinks before or after the typing is not a key.
    while (group.length > 2 && isCaret(group[0])) { group.shift(); index.shift(); }
    while (group.length > 2 && isCaret(group.at(-1))) { group.pop(); index.pop(); }
    const steps = group.flatMap((b) => b.steps), start = group[0].start, end = group.at(-1).end;
    if (steps.length < 6 || end - start < 12 || group[0].share > 0.05 || bottom - top > rows * 0.2 || mean(steps, (s) => s.length) > cells * 0.012) continue;
    const width = ([a, b]) => b - a + 1, early = range(steps.slice(0, Math.ceil(steps.length / 4)).flat(), col), whole = range(steps.flat(), col);
    const all = [...new Set(steps.flat())], before = light[Math.max(0, start - 1)], after = light[Math.min(total - 1, end + 6)];
    const stays = mean(all, (c) => (Math.abs(before[c] - after[c]) > 4 ? 1 : 0));
    const level = mean(all, (c) => after[c]), texture = Math.sqrt(mean(all, (c) => (after[c] - level) ** 2)); // letters are uneven, a progress bar is flat
    if (stays < 0.5 || texture < 8 || width(whole) < 8 || width(early) > width(whole) * 0.6 || mean(group, (b) => b.restless) > 0.5) continue;
    // A typed line gets wider letter by letter, from the left or from the middle. A printed line or a wide highlight is there at once.
    const widths = [];
    for (let t = start - 1; t <= end + 2 && t < total; t++) { const ink = all.filter((c) => Math.abs(light[t][c] - before[c]) > 4); widths.push(ink.length ? width(range(ink, col)) : 0); }
    const jump = Math.max(...widths.map((w, i) => w - widths[Math.max(0, i - 3)])), full = Math.max(...widths);
    if (jump > full * 0.22 && (jump > 8 || jump > full * 0.5)) continue;
    index.forEach((j) => used.add(j));
    add("typing", start, { until: Math.round((end + 1) / FPS * 100) / 100 });
  }

  let pointer = null;
  const shots = [...cutAt];
  const pops = [];
  list.forEach((b, i) => {
    if (used.has(i)) return;
    const frames = b.end - b.start + 1;
    if (b.share >= 0.3) {
      if (b.share >= 0.6 && frames <= 22 && b.restless < 0.25 && b.stays > 0.5 && b.change >= 20 && around(b) < 0.06 && !nearCut(b.start, 8, 8)) { add("slide", b.start + Math.round(frames * 0.35)); shots.push(b.start); }
      return;
    }
    if (isPointer(b) && !nearCut(b.start, 2, 8) && b.restless < 0.3 && around(b) < 0.06) { pointer = b; return; }
    if (b.filled < 0.25 || b.all.length < 6 || nearCut(b.start, 2, 8)) return;
    const [x, y] = pointer?.final ?? [], close = pointer && b.start - pointer.end <= 20 && x >= b.left - 4 && x <= b.right + 4 && y >= b.top - 4 && y <= b.bottom + 4;
    if (close) { add("click", b.start); pointer = null; if (b.stays < 0.5) return; }
    if (b.restless <= 0.3 && b.stays >= 0.5 && frames <= 20) pops.push({ ...b, near: close });
  });
  // The same place changing again and again is a caption, a counter or a blinking light, not something arriving.
  const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left) + 1) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) + 1);
  const area = (b) => (b.right - b.left + 1) * (b.bottom - b.top + 1);
  // A program printing: five or more thin lines in one shot, packed closer than two rows apart, each soon after the last. A list is set wider or takes its time.
  const runs = [];
  for (const b of list) {
    if (b.bottom - b.top > 3 || isCaret(b)) continue;
    const run = runs.find((r) => { const o = r.at(-1); return Math.abs(b.left - o.left) <= 2 && b.top > o.top && b.top - o.top <= 3 && b.start - o.end < FPS * 1.8 && !shots.some((c) => c > o.start && c <= b.start); });
    if (run) run.push(b); else runs.push([b]);
  }
  const printed = runs.filter((r) => r.length >= 5 && (r.at(-1).top - r[0].top) / (r.length - 1) < 2).flat();
  for (const b of pops) {
    if (printed.some((o) => o.start === b.start && b.top >= o.top - 1 && b.bottom <= o.bottom + 1)) continue;
    const again = list.filter((o) => o.start !== b.start && o.share < 0.3 && overlap(o, b) >= 0.5 * Math.min(area(o), area(b)) && o.all.length >= b.all.length * 0.3 && !shots.some((c) => c > Math.min(o.start, b.start) && c < Math.max(o.start, b.start)));
    if (!b.near && again.length < 2) add("appear", b.start);
  }
  // Things that arrive together get one sound, and so does whatever comes in with a cut or a slide.
  const kept = [];
  for (const m of found.sort((a, b) => a.at - b.at)) {
    if (m.kind === "appear" && (m.at < 0.1 || kept.some((k) => k.kind !== "typing" && m.at - k.at < (k.kind === "click" ? 0.1 : 0.2)) || found.some((k) => k.kind === "slide" && Math.abs(k.at - m.at) < 0.4) || kept.some((k) => k.kind === "typing" && m.at < k.until + 0.1))) continue;
    kept.push(m);
  }
  return kept;
}
