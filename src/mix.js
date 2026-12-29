// /sound-check: hands out the music, and knows who paid for saving. The video itself never reaches us.
// The browser coming back from Stripe proves nothing; only a message signed by Stripe opens a code. The code is the number of the checkout, which only the buyer sees.
export const LINKS = ["plink_1UrrWF1304o8GpScWPQ3pNQe"]; // our payment links for this, old prices too
export const CODE = /^cs_(live|test)_[A-Za-z0-9]{40,120}$/;
const NEW = "CREATE TABLE IF NOT EXISTS mix_sales (payment TEXT PRIMARY KEY, code TEXT UNIQUE, cents INTEGER, ref TEXT, at INTEGER, refunded INTEGER)";
const json = (o, status = 200) => Response.json(o, { status, headers: { "cache-control": "no-store" } });

async function signed(secret, header, body, now) {
  const t = /(?:^|,)t=(\d+)/.exec(header)?.[1]; if (!secret || !t || Math.abs(now / 1000 - t) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]), text = new TextEncoder().encode(`${t}.${body}`);
  for (const [, v] of header.matchAll(/(?:^|,)v1=([0-9a-f]{64})(?=,|$)/g)) if (await crypto.subtle.verify("HMAC", key, Uint8Array.from(v.match(/../g), (x) => parseInt(x, 16)), text)) return true;
  return false;
}
// Stripe sends these again until it gets a 200, sometimes twice and in any order. Each writes only its own columns, and a refund that comes first still counts.
async function hook(req, env, now) {
  const body = await req.text();
  if (!await signed(env.MIX_HOOK, req.headers.get("stripe-signature") || "", body, now)) return new Response("Bad signature", { status: 400 });
  const { type, livemode, data: { object: o } } = JSON.parse(body);
  if (livemode !== !env.TEST_MONEY) return new Response("Not for this shop");
  await env.USAGE.prepare(NEW).run();
  if (/^checkout\.session\.(completed|async_payment_succeeded)$/.test(type) && o.payment_status === "paid" && LINKS.includes(o.payment_link) && CODE.test(o.id))
    await env.USAGE.prepare("INSERT INTO mix_sales (payment, code, cents, ref, at) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT (payment) DO UPDATE SET code = ?2, cents = ?3, ref = ?4").bind(o.payment_intent || o.id, o.id, o.amount_total ?? null, o.client_reference_id ?? null, now).run();
  // All of the money back, or the buyer's bank took it back. A part refund leaves the code working. Refunds of our other products leave a row too, without a code.
  if (((type === "charge.refunded" && o.refunded) || type === "charge.dispute.funds_withdrawn") && o.payment_intent)
    await env.USAGE.prepare("INSERT INTO mix_sales (payment, at, refunded) VALUES (?1, ?2, ?2) ON CONFLICT (payment) DO UPDATE SET refunded = ?2").bind(o.payment_intent, now).run();
  return new Response("ok");
}

/** Answers everything under /sound-check/ that is not a plain file. null: it is one. */
export async function mix(req, env, url, now = Date.now()) {
  const path = url.pathname.slice("/sound-check/".length);
  if (path === "stripe" && req.method === "POST") return hook(req, env, now);
  if (path === "code") {
    const code = req.method === "POST" ? (await req.text()).slice(0, 200) : "";
    if (!CODE.test(code)) return json({ paid: false });
    const row = await env.USAGE.prepare("SELECT refunded FROM mix_sales WHERE code = ?1").bind(code).first().catch((e) => { if (/no such table/.test(e.message)) return null; throw e; });
    return json({ paid: !!row && !row.refunded, ...(row?.refunded && { refunded: true }) });
  }
  const song = /^music\/([a-z0-9-]{1,60}\.mp3)$/.exec(path)?.[1];
  if (!song) return null;
  const file = req.method === "GET" && await env.MUSIC?.get(song);
  return file ? new Response(file.body, { headers: { "content-type": "audio/mpeg", "content-length": String(file.size), "cache-control": "public, max-age=2592000" } }) : new Response("Not found", { status: 404 });
}
