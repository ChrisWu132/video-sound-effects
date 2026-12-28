import { test } from "node:test";
import assert from "node:assert/strict";
import { clicked, fetched, read, rows } from "../src/usage.js";

const req = (q = "") => new Request("https://x.test/mcp" + q, { headers: { "user-agent": "claude-code/2.1 (cli)" } });
const NOW = Date.parse("2026-12-22T19:37:02Z");
const call = { method: "tools/call", params: { name: "get" } };

test("a call counts once, and once per missing thing", () => {
  const res = { result: { structuredContent: { missing: ["Dragon Roar", { asked: "sofa" }] } } };
  assert.deepEqual(rows(req(), "s", call, res, NOW), [
    ["2026-12-22", "s", 0, "claude-code", "call:get"],
    ["2026-12-22", "s", 0, "claude-code", "slot:19:30"],
    ["2026-12-22", "s", 0, "claude-code", "missing:dragon roar"],
    ["2026-12-22", "s", 0, "claude-code", "missing:sofa"],
  ]);
});
test("our own tests are kept apart, errors and connections are named", () => {
  assert.deepEqual(rows(req("?us=1"), "s", call, { result: { isError: true } }, NOW), [["2026-12-22", "s", 1, "claude-code", "error"]]);
  assert.deepEqual(rows(req(), "s", { method: "initialize", params: { clientInfo: { name: "Cursor" } } }, { result: {} }, NOW), [["2026-12-22", "s", 0, "cursor", "connect"]]);
  assert.deepEqual(rows(req(), "s", { method: "tools/list" }, { result: {} }, NOW), []);
});

test("a directory user is named by app", () => {
  const r = new Request("https://x.test/mcp", { headers: { "user-agent": "Claude-User", "x-anthropic-client": "Cowork" } });
  assert.equal(rows(r, "s", call, { result: {} }, NOW)[0][3], "claude-user:cowork");
});
test("a fetched file counts unless our own page asked for it", () => {
  const saved = [], env = { USAGE: { prepare: () => ({ bind: (...r) => r }), batch: async (all) => saved.push(...all) } }, ctx = { waitUntil() {} };
  const get = (headers) => fetched(env, ctx, new Request("https://x.test/sounds/a.mp3", { headers }), "s", new Response("x"), NOW);
  get({ "user-agent": "curl/8" }); get({ "user-agent": "Mozilla/5.0", referer: "https://anvolworks.com/games/" });
  assert.deepEqual(saved, [["2026-12-22", "s", 0, "curl", "file"]]);
});

test("an opened page counts by who opened it, and a broken count does not stop the page", () => {
  const saved = [], env = { USAGE: { prepare: () => ({ bind: (...r) => r }), batch: async (all) => saved.push(...all) } }, ctx = { waitUntil() {} };
  const open = (path, ua, { method = "GET", status = 200, dest } = {}) => { saved.length = 0; read(env, ctx, new Request("https://x.test" + path, { method, headers: { "user-agent": ua, ...(dest && { "sec-fetch-dest": dest }) } }), "s", new Response(null, { status }), NOW); return saved.map((r) => r.slice(2)); };
  const chrome = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36", document = { dest: "document" };
  assert.deepEqual(open("/agent-check", chrome, document), [[0, "mozilla", "page:open:agent-check"]]);
  assert.deepEqual(open("/agent-check?us=1", chrome, document), [[1, "mozilla", "page:open:agent-check"]]);
  assert.deepEqual(open("/guides/mcp-free-limit-message", "Mozilla/5.0 (Linux; Android 9; CUBOT_X19) Chrome/120", document), [[0, "mozilla", "page:open:guides/mcp-free-limit-message"]]);
  for (const [ua, client] of [[chrome, "browser-claim"], ["curl/8.7", "curl"], ["", "other"], ["alice@example.org/1", "other"], ["203.0.113.9", "other"], ["Mozilla/5.0 (compatible; alice@example.org-bot)", "bot:other"], ["Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "bot:googlebot"], [chrome + " (Applebot/0.1; +http://www.apple.com/go/applebot)", "bot:applebot"], ["facebookexternalhit/1.1", "bot:facebookexternalhit"], ["Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ChatGPT-User/1.0; +https://openai.com/bot)", "chatgpt-user"]])
    assert.equal(open("/get-listed", ua)[0][1], client);
  for (const name of ["client-posts", "client-posts/guides/blotato-pricing-claude", "letters", "letters/sample-order", "screens", "screens/guides/terms-link-missing", "app-words/check"]) assert.deepEqual(open("/" + name, chrome, document), [[0, "mozilla", `page:open:${name}`]]);
  for (const [path, more] of [["/letters/letters.css", {}], ["/screens/live/", {}], ["/app-words/check.js", {}], ["/agent-check", { method: "HEAD" }], ["/agent-check", { status: 404 }], ["/", {}], ["/agent-check/report", {}]]) assert.deepEqual(open(path, chrome, { ...document, ...more }), []);
  for (const more of [{ "sec-purpose": "prefetch;prerender" }, { purpose: "Prefetch" }, { "user-agent": chrome + " ".repeat(400) + "Googlebot/2.1" }]) {
    saved.length = 0; read(env, ctx, new Request("https://x.test/agent-check", { headers: { "user-agent": chrome, "sec-fetch-dest": "document", ...more } }), "s", new Response("x"), NOW); assert.equal(saved[0][3], "browser-claim");
  }
  env.USAGE.prepare = () => { throw new Error("no database"); }; open("/agent-check", chrome, document);
});

test("a click on Email me when it opens counts per product, and only a sent click", () => {
  const saved = [], env = { USAGE: { prepare: () => ({ bind: (...r) => r }), batch: async (all) => saved.push(...all) } }, ctx = { waitUntil() {} };
  const click = (path, method = "POST", dest = "empty") => clicked(env, ctx, new Request("https://x.test" + path, { method, headers: { "user-agent": "Mozilla/5.0 Chrome/143.0.0.0", "sec-fetch-dest": dest } }), "s", NOW);
  assert.ok(click("/client-posts/notify") && click("/letters/notify?us=1") && click("/letters/notify", "POST", "document") && click("/screens/notify") && click("/app-words/notify"));
  assert.deepEqual(saved.map((r) => r.slice(2)), [[0, "mozilla", "page:open:client-posts/notify"], [1, "mozilla", "page:open:letters/notify"], [0, "browser-claim", "page:open:letters/notify"], [0, "mozilla", "page:open:screens/notify"], [0, "mozilla", "page:open:app-words/notify"]]);
  assert.ok(!click("/letters/notify", "GET") && !click("/letters", "POST") && !click("/games/notify")); assert.equal(saved.length, 5);
});
