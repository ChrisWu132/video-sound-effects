import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
const video = await import("../src/worker.js");
const call = async (s, name, args) => (await s.default.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }, "https://x.test")).result;

test("video: words find sounds, unknown ones are reported", async () => {
  for (const [q, n] of [["camera shutter", "shutter"], ["swoosh", "whoosh"], ["keyboard typing", "typing"], ["cash register", "cash"], ["转场", "whoosh"], ["bass drop", "boom"], ["page turn", "page_turn"]]) assert.equal(video.match(q), n, q);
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
