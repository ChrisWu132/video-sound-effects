import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { filter, match, names, plan, scoreCuts, styles, takes } from "../src/library.js";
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
  assert.ok(p.seconds >= 1.6 && filter([p], false).includes("afade=t=out:st=1.560"));
});
