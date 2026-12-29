// Cuts a piece of music to the length of a video: it starts on a beat, jumps once between two beats that sound alike,
// and the real ending of the piece comes at the end of the video. No model, only the beat list in tracks.json.
const PARTS = 18; // per beat: 12 notes, 5 of colour, 1 loudness (written by music/analyze.py)
export function unpack(t) {
  if (typeof t.f === "string") t.f = Uint8Array.from(atob(t.f), (c) => c.charCodeAt(0));
  return t;
}
// How different the music around two beats sounds. 0 is the same.
function unlike(t, i, j) {
  let sum = 0, n = 0;
  for (let k = -2; k < 4; k++) {
    const a = (i + k) * PARTS, b = (j + k) * PARTS;
    if (a < 0 || b < 0 || a + PARTS > t.f.length || b + PARTS > t.f.length) continue;
    const near = k === 0 || k === -1 ? 2 : 1; let d = 0;
    for (let p = 0; p < PARTS; p++) { const x = (t.f[a + p] - t.f[b + p]) / 255; d += x * x * (p === PARTS - 1 ? 6 : p > 11 ? 1.5 : 1); }
    sum += d * near; n += near;
  }
  return n ? sum / n : 9;
}
const FADE = 1.6, EARLY = .6, LATE = .2; // the last note may be over this much before the end of the video, or be cut this much short while it dies away
/** t: one entry of tracks.json. seconds: how long the video is. moment: the second where the music should lift, if any.
 *  → { pieces: [{ from, to, at }], fade, cost, lift }: play from..to of the file at second `at`. fade: seconds to fade at the end, 0 when the piece ends by itself. */
export function fit(t, seconds, moment) {
  unpack(t);
  const { beats, end, start } = t, length = end - start, fade = t.ends ? 0 : FADE;
  // Longer than the music: go round once or more, between the two most alike beats near the end and near the start.
  if (seconds > length * 1.5) {
    let best = null;
    for (let i = Math.floor(beats.length * .7); i < beats.length - 6; i++) for (let j = 2; j < beats.length * .3; j++) {
      const c = unlike(t, i, j) + ((i - j) % 4 ? .15 : 0); if (!best || c < best.c) best = { c, i, j };
    }
    const once = beats[best.i] - beats[best.j], pieces = []; let from = start, at = 0;
    while (seconds - at > length * 1.5) { pieces.push({ from, to: beats[best.i], at }); at += beats[best.i] - from; from = beats[best.j]; if (once < 5) break; }
    const rest = join(t, seconds - at, undefined, from);
    return { pieces: [...pieces, ...rest.pieces.map((p) => ({ ...p, at: p.at + at }))], fade, cost: Math.max(best.c, rest.cost), lift: false };
  }
  return { ...join(t, seconds, moment), fade };
}
function join(t, seconds, moment, first) {
  const { beats, end, start } = t, n = beats.length, length = end - start;
  const lifts = t.hits.map((h) => beats[h]);
  // Where it may begin: [second in the file, how much we dislike it, does a lift land on the moment]
  let begins;
  if (first !== undefined) begins = [[first, 0, false]];
  else if (moment > 1) begins = [...lifts.filter((l) => l - moment >= start - .05).map((l) => [Math.max(start, l - moment), 0, true]), ...beats.filter((b) => b - moment >= start && b < end * .6).map((b) => [b - moment, .5, false])];
  else begins = [[Math.max(start, beats[0] < 1.5 ? beats[0] - .04 : start), 0, false], ...lifts.filter((l) => l > start + 1).map((l) => [l - .04, .05, false])];
  if (!begins.length) begins = [[start, .5, false]];
  const whole = begins.find(([b]) => Math.abs(end - b - seconds) < .05);
  if (whole) return { pieces: [{ from: end - seconds, to: end, at: 0 }], cost: 0, lift: whole[2] };
  if (seconds < 9 && !(moment > 1)) return { pieces: [{ from: Math.max(0, end - seconds), to: end, at: 0 }], cost: 0, lift: false };
  const least = Math.min(5, seconds * .3), early = moment > 1 ? moment + 2 : Math.min(3, seconds * .25);
  let best = null;
  for (const [b, dislike, lift] of begins) {
    const jump = end - seconds - b; // what has to be left out (below 0: played twice)
    let low = 0;
    for (let i = 0; i < n; i++) {
      const at = beats[i] - b; if (at < early) continue; if (at > seconds - least) break;
      while (low < n - 1 && beats[low] - beats[i] < jump - LATE) low++;
      while (low > 0 && beats[low - 1] - beats[i] >= jump - LATE) low--;
      for (let j = low; j < n && beats[j] - beats[i] <= jump + EARLY; j++) {
        if (i === j) continue;
        const off = beats[j] - beats[i] - jump; // above 0: the last note is over a little before the video is
        const c = unlike(t, i, j) + dislike + (t.ends ? Math.abs(off) * .3 : 0) + ((j - i) % 4 ? .15 : 0);
        if (!best || c < best.cost) best = { cost: c, i, j, b, lift };
      }
    }
  }
  // No two beats alike enough: better the last part of the piece in one go, from a beat, than a jump people notice.
  if (!best || (best.cost > .9 && !best.lift && seconds < length)) {
    const b = beats.filter((x) => end - x <= seconds + LATE && end - x >= seconds - EARLY).sort((x, y) => Math.abs(end - x - seconds) - Math.abs(end - y - seconds))[0] ?? Math.max(0, end - seconds);
    return { pieces: [{ from: b, to: Math.min(end, b + seconds), at: 0 }], cost: 0, lift: false };
  }
  const from = Math.max(0, best.b), cut = beats[best.i] - from;
  return { pieces: [{ from, to: beats[best.i], at: 0 }, { from: beats[best.j], to: Math.min(end, beats[best.j] + seconds - cut), at: cut }], cost: best.cost, lift: best.lift };
}
