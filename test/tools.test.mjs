import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { filter, match, names, plan, scoreCuts, scoreMoments, styles, takes } from "../src/library.js";
import { listen } from "../src/listen.js";
import { frames, moments } from "../src/watch.js";
const video = await import("../src/worker.js");
const call = async (s, name, args) => (await s.default.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }, "https://x.test")).result;

test("video: words find sounds, unknown ones are reported", async () => {
  for (const [q, n] of [["camera shutter", "shutter"], ["swoosh", "whoosh"], ["keyboard typing", "typing"], ["cash register", "cash"], ["转场", "whoosh"], ["bass hit", "hit"], ["logo reveal", "logo"], ["通知", "notification"], ["page turn", "page_turn"]]) assert.equal(match(q), n, q);
  const r = (await call(video, "get_video_sounds", { sounds: ["pop", "lion roar"] })).structuredContent;
  assert.deepEqual(r.missing, ["lion roar"]);
  assert.ok(existsSync(new URL("../public" + new URL(r.sounds[0].url).pathname, import.meta.url)));
});
test("video: only checked values reach the shell command", async () => {
  const r = (await call(video, "add_sounds_to_video", { cues: [{ sound: "whoosh; rm -rf /", at: 2 }, { sound: "pop", at: 0 }], video_has_audio: true })).structuredContent;
  assert.ok(!(r.ffmpeg + r.download).includes("rm -rf"));
  for (const c of [{ sound: "pop", at: "1;ls" }, { sound: "pop", at: -1 }, { sound: "pop", at: 1, volume: 9 }]) assert.ok((await call(video, "add_sounds_to_video", { cues: [c], video_has_audio: true })).isError);
  assert.ok((await call(video, "add_sounds_to_video", { cues: [{ sound: "pop", at: 1 }] })).isError);
});
test("video: our own tests get marked links, everyone else the plain ones", async () => {
  const ask = async (us, name, args) => (await video.default.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }, "https://x.test", us)).result.structuredContent;
  const one = { sounds: ["pop"] }, two = { cues: [{ sound: "pop", at: 1 }, { sound: "whoosh", at: 2 }], video_has_audio: true };
  for (const s of (await ask(true, "get_video_sounds", one)).sounds) for (const u of [s, ...(s.other_takes || [])]) assert.match(u.url, /\.mp3\?us=1$/);
  const a = await ask(false, "add_sounds_to_video", two), b = await ask(true, "add_sounds_to_video", two);
  assert.equal(b.download.match(/ 'https:\S+\.mp3\?us=1'/g).length, 2); // quoted: zsh reads a bare ? as a pattern
  assert.equal(b.download.replace(/'(\S+)\?us=1'/g, "$1"), a.download);
  assert.ok(!JSON.stringify([a, await ask(false, "get_video_sounds", one)]).includes("us=1"));
});
test("library: every sound exists in every style", () => {
  for (const s of Object.keys(styles)) for (const n of names) for (const t of takes(n, s)) assert.ok(existsSync(new URL(`../public/sounds/${t.file}`, import.meta.url)), `${s} ${n}`);
});
test("library: a sound lands on its moment, even near the start", () => {
  for (const at of [0.1, 5]) { const p = plan([{ sound: "riser", at }], "clean").timeline[0]; assert.ok(Math.abs(p.start - p.skip + 1.97 - at) < 0.002); }
});
test("library: a flurry of cuts does not become a machine gun", () => {
  const cues = scoreCuts([1, 1.1, 1.2, 1.3, 5].map((at) => ({ at, score: at === 5 ? 0.9 : 0.4 })), 10);
  assert.deepEqual(cues.map((c) => `${c.sound}@${c.at}`), ["whoosh@1", "riser@5", "boom@5"]);
});
test("library: a stretch gets a long enough take and an end", () => {
  const p = plan([{ sound: "typing", at: 0.4, until: 2 }], "clean").timeline[0];
  assert.ok(p.start === 0.4 && filter([p], false).includes("afade=t=out:st=1.560"));
  assert.equal(plan([{ sound: "typing", at: 2, until: 5 }], "recorded").timeline[0].start, 2);
  const [typing, pop] = plan([{ sound: "typing", at: 1, until: 8 }, { sound: "pop", at: 1, until: 8 }], "clean").timeline;
  assert.ok(filter([typing], false).includes("aloop") && !filter([pop], false).includes("aloop"));
});
test("library: a click is kept over a pop at the same moment, typing keeps its end", () => {
  const cues = scoreMoments([{ kind: "typing", at: 1, until: 2 }, { kind: "appear", at: 1.5 }, { kind: "appear", at: 3 }, { kind: "click", at: 3.1 }], 10);
  assert.deepEqual(cues.map((c) => `${c.sound}@${c.at}${c.until ? `-${c.until}` : ""}`), ["typing@1-2", "click@3.1"]);
});
const ffmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;
test("score: sees typing, a click and a box appear, and stays quiet under a voice", { skip: !ffmpeg && "needs ffmpeg" }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "sfx-")), file = join(dir, "a.mp4"), box = (x, y, w, h, c, from, to = 99) => `drawbox=${x}:${y}:${w}:${h}:${c}:fill:enable='between(t,${from},${to})'`;
  try {
    // Letters of uneven height, then a pointer that glides to a button, the button blinks, and a card appears.
    const keys = Array.from({ length: 14 }, (_, i) => box(100 + i * 24, 100 + (i % 3) * 8, 14, 40 - (i % 3) * 8, i % 2 ? "white" : "gray", 1 + i * 0.1));
    const graph = `[0]${[...keys, box(500, 420, 160, 60, "blue", 0), box(506, 424, 148, 52, "navy", 3.6, 3.7), box(700, 60, 400, 120, "green", 5)].join(",")}[b];[b][1]overlay=x='100+470*min(1,max(0,(t-2.8)/0.6))':y='650-200*min(1,max(0,(t-2.8)/0.6))':shortest=1[v]`;
    const made = spawnSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "color=0x181818:1280x720:r=30:d=7", "-f", "lavfi", "-i", "color=white:22x26:r=30:d=7", "-f", "lavfi", "-i", "sine=400:d=7", "-filter_complex", `${graph};[2]volume='if(gt(t,4.5),0.5,0)':eval=frame[a]`, "-map", "[v]", "-map", "[a]", "-pix_fmt", "yuv420p", file], { encoding: "utf8" });
    assert.equal(made.status, 0, made.stderr);
    const seen = moments(await frames(file, { width: 1280, height: 720 }));
    assert.deepEqual(seen.map((m) => m.kind), ["typing", "click", "appear"]);
    for (const [i, at] of [1, 3.6, 5].entries()) assert.ok(Math.abs(seen[i].at - at) < 0.08, `${seen[i].kind} at ${seen[i].at}`);
    assert.ok(Math.abs(seen[0].until - 2.3) < 0.12);
    const heard = listen(file);
    assert.ok(heard.busy(3.5, 4) === 0 && heard.busy(5, 5.5) === 1);
  } finally { rmSync(dir, { recursive: true }); }
});
const see = async (seconds, boxes, input = `color=0x181818:1280x720:r=25:d=${seconds}`) => {
  const dir = mkdtempSync(join(tmpdir(), "sfx-")), file = join(dir, "a.mp4");
  try {
    const made = spawnSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", input, "-vf", boxes.map(([x, y, w, h, c, from, to = 99]) => `drawbox=${x}:${y}:${w}:${h}:${c}:fill:enable='gte(t,${from})*lt(t,${to})'`).join(","), "-pix_fmt", "yuv420p", file], { encoding: "utf8" });
    assert.equal(made.status, 0, made.stderr);
    return moments(await frames(file, { width: 1280, height: 720 }));
  } finally { rmSync(dir, { recursive: true }); }
};
const kinds = (seen, kind) => seen.filter((m) => m.kind === kind).length, letter = (x, i, size, from, to) => [x + i * size * 0.6, 300 + (i % 3) * size * 0.2, size * 0.4, size - (i % 3) * size * 0.2, i % 2 ? "white" : "gray", from, to];
test("score: a terminal printing lines gets no pops, a list on a slide gets one for each", { skip: !ffmpeg && "needs ffmpeg" }, async () => {
  const line = (pitch, gap, h) => Array.from({ length: 7 }, (_, i) => [120, 60 + i * pitch, 260 + (i % 3) * 60, h, "white", 1 + i * gap]);
  assert.equal(kinds(await see(8, line(22, 0.8, 16)), "appear"), 0);
  assert.equal(kinds(await see(7, line(80, 0.8, 32)), "appear"), 7);
  for (const gap of [0.6, 1.5]) assert.equal(kinds(await see(3 + gap * 7, line(40, gap, 20)), "appear"), 7, `a tight list, one line every ${gap} s`);
  const notice = await see(8, [...line(22, 0.8, 16), [900, 500, 256, 48, "white", 2.6]]);
  assert.ok(notice.length === 1 && Math.abs(notice[0].at - 2.6) < 0.08, `a notice in the same frame as a printed line: ${JSON.stringify(notice)}`);
  assert.equal(kinds(await see(16, line(24, 2, 16)), "appear"), 7);
  const titles = Array.from({ length: 7 }, (_, i) => [[0, 0, 1280, 720, ["0x113355", "0xeedd88"][i % 2], i * 2, i * 2 + 2], [120, 300, 260, 32, i % 2 ? "black" : "white", i * 2 + 1, i * 2 + 2]]).flat();
  assert.equal(kinds(await see(14, titles), "appear"), 7);
});
test("score: typing is found from the left and from the middle, slow and fast; steps lighting up are not typing", { skip: !ffmpeg && "needs ffmpeg" }, async () => {
  for (const [size, rate] of [[28, 10], [48, 6], [72, 6]]) {
    const n = 16, end = 1 + n / rate;
    const left = Array.from({ length: n }, (_, i) => letter(100, i, size, 1 + i / rate));
    const middle = Array.from({ length: n }, (_, k) => Array.from({ length: k + 1 }, (_, i) => letter(640 - (k + 1) * size * 0.3, i, size, 1 + k / rate, k === n - 1 ? 99 : 1 + (k + 1) / rate))).flat();
    for (const [name, boxes] of [["left", left], ["middle", middle]]) {
      const seen = await see(end + 1.5, boxes);
      assert.deepEqual(seen.map((m) => m.kind), ["typing"], `${name} ${size}px ${rate}/s: ${JSON.stringify(seen)}`);
      assert.ok(Math.abs(seen[0].at - 1) < 0.25 && Math.abs(seen[0].until - end) < 0.3, `${name} ${size}px ${rate}/s: ${JSON.stringify(seen)}`);
    }
  }
  const steps = [0, 1, 0, 2, 1, 3, 2, 3].map((n, i) => [560 + n * 170, 500 + (i % 2) * 30, 60, 22, i % 3 ? "white" : "gray", 1 + i * 0.3, i > 3 ? 99 : 1.25 + i * 0.3]);
  assert.equal(kinds(await see(5, steps), "typing"), 0);
});
test("score: a late sound track, cover art, a long stretch of typing and a voice before the peak all come out right", { skip: !ffmpeg && "needs ffmpeg" }, () => {
  const dir = mkdtempSync(join(tmpdir(), "sfx-")), at = (f) => join(dir, f), run = (...a) => { const r = spawnSync(...a, { encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  const level = (file, from, to) => Number(spawnSync("ffmpeg", ["-hide_banner", "-ss", String(from), "-t", String(to - from), "-i", file, "-vn", "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" }).stderr.match(/max_volume: (\S+)/)[1]);
  try {
    // Cover art first, then the video; a tone that is heard from 1 to 2 s and starts 1 s late in the file.
    run("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "color=red:64x64", "-frames:v", "1", at("c.png")]);
    run("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "color=gray:320x180:r=30:d=7", "-f", "lavfi", "-itsoffset", "1", "-i", "sine=400:d=1", "-i", at("c.png"), "-map", "2:v", "-map", "0:v", "-map", "1:a", "-c:v:0", "png", "-c:v:1", "libx264", "-disposition:v:0", "attached_pic", at("a.mp4")]);
    const text = run(process.execPath, ["cli.mjs", "score", at("a.mp4"), "--no-auto", "--cue", "click@0.5", "--cue", "riser@3", "--cue", "typing@3.5-6.5", "--track"]);
    assert.match(text, /riser .*quieter/);
    assert.doesNotMatch(text, /click .*quieter/);
    assert.equal(run("ffprobe", ["-v", "error", "-select_streams", "v", "-show_entries", "stream=width", "-of", "csv=p=0", at("a-sound.mp4")]).trim(), "320");
    for (const f of [at("a-sound.mp4"), at("a-effects.wav")]) {
      assert.ok(level(f, 0.45, 0.65) > -25 && level(f, 0, 0.4) < -50, `click in ${f}`);
      assert.ok(level(f, 6, 6.5) > -40 && level(f, 6.6, 6.9) < -50, `typing to the end in ${f}`);
    }
    assert.ok(level(at("a-sound.mp4"), 1.1, 1.9) > level(at("a-effects.wav"), 1.1, 1.9) + 6);
  } finally { rmSync(dir, { recursive: true }); }
});
