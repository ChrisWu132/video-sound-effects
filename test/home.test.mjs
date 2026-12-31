import assert from "node:assert/strict"; import { existsSync, readFileSync } from "node:fs"; import { test } from "node:test";
import { athome, HOMES } from "../src/home.js";
const seen = [], app = athome({ fetch: async (r) => { seen.push(`${r.method} ${new URL(r.url).pathname}`); return new Response(r.method === "POST" ? await r.text() : "page"); } }, { letters: ["", "/rules"], "used-car-check": [""] });
const go = async (url, o = {}) => { seen.length = 0; const r = await app.fetch(new Request(url, { redirect: "manual", ...o }), { KITS: { fetch: async () => new Response("box") } }); return { status: r.status, to: r.headers.get("location"), text: await r.text(), seen: [...seen] }; };
const L = HOMES.letters, C = HOMES["used-car-check"], OLD = "https://anvolworks.com";
test("old pages lead to the product's own address one to one, with everything after the ?", async () => {
  for (const [from, to] of [["/letters", L + "/"], ["/letters/", L + "/"], ["/letters.html", OLD], ["/letters/rules?ref=a&us=1", L + "/rules?ref=a&us=1"], ["/letters/guides/pmi-removal-letter?gclid=x", L + "/guides/pmi-removal-letter?gclid=x"], ["/used-car-check/guides/nope", C + "/guides/nope"]]) for (const method of ["GET", "HEAD"]) { const r = await go(OLD + from, { method }); if (to === OLD) assert.equal(r.status, 200); else assert.deepEqual([r.status, r.to], [301, to]); }
  assert.equal((await go(L + "/letters/rules")).to, L + "/rules"); assert.equal((await go("http://letters.anvolworks.com/rules")).to, L + "/rules");
  for (const p of ["/", "/lettersx", "/letters/letters.css", "/used-car-check/check.js", "/mcp", "/games"]) assert.equal((await go(OLD + p)).to, null, p);
});
test("its own address shows its pages under the names they are counted by, and nothing else of the site", async () => {
  assert.deepEqual((await go(L + "/")).seen, ["GET /letters"]); assert.deepEqual((await go(C + "/guides/total-loss-clean-title?us=1")).seen, ["GET /used-car-check/guides/total-loss-clean-title"]);
  assert.deepEqual((await go(C + "/used-car-check/page.js")).seen, ["GET /used-car-check/page.js"]); assert.deepEqual((await go(L + "/site.css")).seen, ["GET /site.css"]); assert.deepEqual((await go(L + "/agent-check")).seen, ["GET /letters/agent-check"]);
  assert.equal((await go(C + "/step", { method: "POST", body: "/ check" })).text, "/used-car-check check"); assert.equal((await go(L + "/step", { method: "POST", body: "/guides/pmi-removal-letter hand" })).text, "/letters/guides/pmi-removal-letter hand"); assert.equal((await go(OLD + "/step", { method: "POST", body: "/letters ran" })).text, "/letters ran");
  assert.equal((await go(L + "/notify", { method: "POST", body: "x" })).text, "box"); assert.match((await go(L + "/sitemap.xml")).text, /<loc>https:\/\/letters\.anvolworks\.com\/rules</);
});
test("every page in the two site maps is there and names its new address", async () => {
  const worker = (await import("../src/worker.js")).default;
  for (const [name, home] of Object.entries(HOMES)) for (const [, u] of (await (await worker.fetch(new Request(home + "/sitemap.xml"), {}, {})).text()).matchAll(/<loc>([^<]+)/g)) { const f = `public/${name}${u.slice(home.length)}.html`; assert.ok(existsSync(f), f); const t = readFileSync(f, "utf8"); assert.ok(t.includes(`rel="canonical" href="${u}"`), f); assert.doesNotMatch(t, new RegExp(`href="/${name}(?!/[\\w-]+\\.css)|href="https://anvolworks\\.com/"|/products`), f); }
});
test("the pages of a product we stopped lead to the nearest one, and no other page does", async () => {
  const worker = (await import("../src/worker.js")).default, env = { ASSETS: { fetch: async () => new Response("page") }, KITS: { fetch: async () => new Response("box") } }, to = async (url) => (await worker.fetch(new Request(url), env, { waitUntil() {} })).headers.get("location");
  for (const p of ["/pitch-page", "/pitch-page/", "/pitch-page.html", "/pitch-page/guides/sell-a-website-to-a-local-business", "/pitch-page/demo/", "/pitch-page/demo/page.html"]) assert.equal(await to(OLD + p + "?us=1"), OLD + "/kits/local-shop-pages/?us=1", p);
  for (const p of ["/ttb-reports", "/ttb-reports/", "/ttb-reports/page.js"]) assert.equal((await worker.fetch(new Request(OLD + p + "?us=1"), env, { waitUntil() {} })).status, 410, p);
  for (const u of [OLD + "/", OLD + "/pitch-pages", OLD + "/products", OLD + "/screens", OLD + "/guides/pitch-page", OLD + "/app-words/check", L + "/", L + "/pitch-page", C + "/"]) assert.equal(await to(u), null, u);
});
