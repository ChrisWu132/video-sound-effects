import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { mix, LINKS } from "../src/mix.js";
import { fit } from "../public/sound-check/fit.js";
import { lay, sum, RATE } from "../public/sound-check/sound.js";

const tracks = JSON.parse(readFileSync(new URL("../public/sound-check/tracks.json", import.meta.url)));
const shop = () => { const db = new DatabaseSync(":memory:"); return { MIX_HOOK: "whsec_x", USAGE: { prepare: (sql) => { const s = db.prepare.bind(db); let args = []; const me = { bind: (...a) => (assert.ok(!a.includes(undefined), "D1 takes no undefined"), args = a, me), run: async () => s(sql).run(...args), first: async () => s(sql).get(...args) ?? null }; return me; } } }; };
const NOW = Date.UTC(2026, 11, 28), code = "cs_live_" + "a1".repeat(29);
const call = (env, path, init) => { const url = new URL("https://anvolworks.com/sound-check/" + path); return mix(new Request(url, init), env, url, NOW); };
const say = (env, type, object, { secret = "whsec_x", live = true, at = NOW } = {}) => { const body = JSON.stringify({ type, livemode: live, data: { object } }), t = Math.floor(at / 1000); return call(env, "stripe", { method: "POST", body, headers: { "stripe-signature": `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${body}`).digest("hex")}` } }); };
const paid = async (env, c = code) => (await (await call(env, "code", { method: "POST", body: c })).json()).paid;
const order = { id: code, payment_status: "paid", payment_link: LINKS[0], payment_intent: "pi_1", amount_total: 900 };

test("a code works after Stripe says so, and only then", async () => {
  const env = shop(); assert.equal(await paid(env), false);
  assert.equal((await say(env, "checkout.session.completed", order, { secret: "wrong" })).status, 400);
  assert.equal((await say(env, "checkout.session.completed", order, { at: NOW - 6e5 })).status, 400);
  assert.equal((await say({ ...env, MIX_HOOK: undefined }, "checkout.session.completed", order, { secret: "" }).catch(() => ({ status: 400 }))).status, 400);
  await say(env, "checkout.session.completed", order, { live: false }); await say(env, "checkout.session.completed", { ...order, payment_status: "unpaid" }); await say(env, "checkout.session.completed", { ...order, payment_link: "plink_of_something_else" });
  assert.equal(await paid(env), false);
  await say(env, "checkout.session.completed", order); await say(env, "checkout.session.completed", order);
  assert.equal(await paid(env), true); assert.equal(await paid(env, code.replace(/1$/, "2")), false); assert.equal(await paid(env, "' OR 1=1"), false);
});
test("all of the money back ends the code, in any order, and a part does not", async () => {
  const env = shop(); await say(env, "checkout.session.completed", order);
  await say(env, "charge.refunded", { refunded: false, payment_intent: "pi_1" }); assert.equal(await paid(env), true);
  await say(env, "charge.refunded", { refunded: true, payment_intent: "pi_1" }); assert.equal(await paid(env), false);
  await say(env, "checkout.session.completed", order); assert.equal(await paid(env), false);
  const other = shop(); await say(other, "charge.dispute.funds_withdrawn", { payment_intent: "pi_1" }); await say(other, "checkout.session.completed", order); assert.equal(await paid(other), false);
});
test("a $0 order without a payment number also opens its code", async () => { const env = shop(); await say(env, "checkout.session.completed", { ...order, payment_intent: null, amount_total: 0, payment_status: "paid" }); assert.equal(await paid(env), true); });
test("music comes from the bucket by name only", async () => {
  const env = { MUSIC: { get: async (k) => k === "arpent.mp3" ? { body: "x", size: 1 } : null } };
  assert.equal((await call(env, "music/arpent.mp3")).headers.get("content-type"), "audio/mpeg");
  assert.equal((await call(env, "music/nothing.mp3")).status, 404); assert.equal(await call(env, "music/../secret"), null); assert.equal(await call(env, "app.js"), null);
});
test("every piece fits every length: no gap, the end where the video ends", () => {
  assert.equal(tracks.length, 39);
  for (const t of tracks) for (const seconds of [2, 6, 12.5, 24, 61, 180, 600]) for (const moment of [undefined, seconds * .4]) {
    const { pieces } = fit(t, seconds, moment), where = `${t.slug} ${seconds} ${moment}`;
    let at = 0; for (const p of pieces) { assert.ok(Math.abs(p.at - at) < .002 && p.to > p.from && p.from >= 0 && p.to <= t.end + .01, where); at += p.to - p.from; }
    assert.ok(at <= seconds + .01 && at > seconds - .65, `${where}: ${at}`);
    if (t.ends) assert.ok(pieces.at(-1).to > t.end - .21, where + ": stops before its ending");
  }
});
test("music steps back under talking and never breaks up", () => {
  const n = RATE * 20, wave = (f, a) => Float32Array.from({ length: RATE * 170 }, (_, i) => a * Math.sin(i * f)), song = [wave(.05, .5), wave(.05, .5)], own = [new Float32Array(n), new Float32Array(n)];
  for (let i = RATE * 8; i < RATE * 13; i++) own[0][i] = own[1][i] = .3 * Math.sin(i * .03);
  const { out } = lay(tracks[0], song, 20, { own }), top = (a, b) => { let m = 0; for (let i = a * RATE; i < b * RATE; i++) m = Math.max(m, Math.abs(out[0][i])); return m; };
  assert.ok(top(10, 12) < top(3, 6) * .5); assert.ok(top(16, 18) > top(3, 6) * .9);
  const loud = sum(n, [wave(.05, .9), wave(.05, .9)], [wave(.05, .9), wave(.05, .9)]); assert.ok(loud[0].every((x) => Math.abs(x) <= .9501));
});
test("the answer to the agent carries the sounds to the page", async () => {
  const { default: server } = await import("../src/worker.js");
  const ask = async (args) => (await server.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "add_sounds_to_video", arguments: args } }, "https://anvolworks.com")).result.structuredContent;
  const a = await ask({ cues: [{ sound: "mouse click", at: 1.5 }, { sound: "whoosh", at: 3, volume: .4 }], video_has_audio: false, style: "warm" });
  assert.match(a.hear_it, /sound-check\?from=mcp#s=warm&c=click@1\.5,whoosh@3@0\.4 /);
});
