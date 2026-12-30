// Daily counts, one row per day, program and tool. No IP address, no request text except names of things we lack.
// Is this one of us? Either ?us=1, or the address is ours. Ours is in the secret OUR_ADDRESS (numbers.mjs in our private repo keeps it up to date).
// The visitor's address is only compared, never kept. IPv6: the first half is the home network, the rest changes by itself.
const net = (ip) => { const [a, b] = ip.split("::").map((s) => s.split(":").filter(Boolean)); return (b ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b] : a).slice(0, 4).join(":"); };
export const mine = (req, env) => +(new URL(req.url).searchParams.has("us") || (env?.OUR_ADDRESS || "").split(" ").filter(Boolean).map(net).includes(net(req.headers.get("cf-connecting-ip") || "none")));
const ADD = "INSERT INTO usage (day, server, ours, client, what, n) VALUES (?1, ?2, ?3, ?4, ?5, 1) ON CONFLICT DO UPDATE SET n = n + 1";
const short = (s, len) => String(s || "unknown").toLowerCase().trim().slice(0, len);

export function rows(req, server, msg, res, now = Date.now(), env) {
  const ours = mine(req, env);
  // Everyone who added the tool from Claude's directory calls as "Claude-User"; the second header says from which app: ClaudeCode, Cowork or ClaudeAI.
  const agent = [(req.headers.get("user-agent") || "").split(/[\/\s]/)[0], req.headers.get("x-anthropic-client")].filter(Boolean).join(":");
  const row = (client, what) => [day(now), server, ours, short(client, 40), what];
  if (msg.method === "initialize") return [row(msg.params?.clientInfo?.name || agent, "connect")];
  if (msg.method !== "tools/call" || !res?.result) return [];
  if (res.result.isError) return [row(agent, "error")];
  const missing = res.result.structuredContent?.missing || [];
  const offer = /[?&]from=mcp/.test(res.result.content?.[0]?.text) ? [row(agent, "offer")] : []; // the answer named something paid
  const slot = new Date(now).toISOString().slice(11, 15) + "0"; // ten-minute slot, so calls for one game count as one visit
  return [row(agent, `call:${msg.params.name}`), row(agent, `slot:${slot}`), ...offer, ...missing.slice(0, 20).map((m) => row(agent, `missing:${short(m.asked ?? m, 40)}`))];
}

const day = (now) => new Date(now).toISOString().slice(0, 10);
const save = (env, ctx, all) => {
  if (env.USAGE && all.length) ctx.waitUntil(env.USAGE.batch(all.map((r) => env.USAGE.prepare(ADD).bind(...r))).catch((e) => console.error(String(e))));
}
export const count = (env, ctx, req, server, msg, res) => save(env, ctx, rows(req, server, msg, res, Date.now(), env));

// A sound file really fetched: the proof that a call was of use. Our own pages (they send a Referer from this site) are left out.
export function fetched(env, ctx, req, server, res, now = Date.now()) {
  if (req.method !== "GET" || !res.ok || /^https:\/\/(www\.|games\.)?anvolworks\.com\//.test(req.headers.get("referer") || "")) return;
  const ours = mine(req, env);
  save(env, ctx, [[day(now), server, ours, short((req.headers.get("user-agent") || "").split(/[\/\s]/)[0], 40), "file"]]);
}

// A person looked at the page for their set, or downloaded from it.
export const opened = (env, ctx, req, server, what, now = Date.now()) => save(env, ctx, [[day(now), server, mine(req, env), short((req.headers.get("user-agent") || "").split(/[\/\s]/)[0], 40), what]]);

// Someone opened one of these pages. Kept: the day, the page, and one word from the fixed lists below, never the visitor's own text.
// "mozilla" is a real browser. "browser-claim" only says it is one (real browsers also send Sec-Fetch-Dest), or loaded the page ahead of a click that may never come.
const OPENS = /^\/(agent-check|agent-check-sample|get-listed|sound-check|sound-check\/paid|guides\/(?:mcp-free-limit-message|royalty-free-music-pay-once|add-music-to-loom-video|business-account-music)|what-agents-pick\/(?:paper-search|same-question-twice)|(?:letters|screens|app-words|closed-testing|used-car-check)(?:\/guides\/[\w-]+)?|letters\/(?:rules|sample-order)|app-words\/check)$/;
const ASSISTANT = /(claude|chatgpt|perplexity|mistralai)-user/; // opens the page because a person asked
const CRAWLER = /googlebot|google-inspectiontool|googleother|bingbot|bingpreview|duckduckbot|yandex|baiduspider|applebot|petalbot|bytespider|amazonbot|gptbot|oai-searchbot|claudebot|claude-searchbot|perplexitybot|ccbot|meta-externalagent|facebookexternalhit|telegrambot|twitterbot|linkedinbot|slackbot|discordbot|redditbot|ahrefsbot|semrushbot|mj12bot|dotbot|dataforseobot|glama|smithery|uptimerobot|headlesschrome|lighthouse/;
const ROBOT = /(?<!cu)bot|crawl|spider|slurp|preview|compatible; (?!msie)|^whatsapp/; // Cubot is a phone
const PROGRAM = /^(curl|wget|node|undici|axios|python-requests|python-urllib|python-httpx|python|go-http-client|okhttp|java|ruby|php|claude-code|codex|cursor)\b/;
function program(req) {
  const full = req.headers.get("user-agent") || "", ua = full.slice(0, 400).toLowerCase(), known = ua.match(ASSISTANT)?.[0];
  if (known) return known;
  const crawler = ua.match(CRAWLER)?.[0];
  if (crawler || ROBOT.test(ua)) return "bot:" + (crawler || "other");
  if (!ua.startsWith("mozilla/")) return ua.match(PROGRAM)?.[0] || "other";
  const ahead = /prefetch|prerender|preview/i.test(`${req.headers.get("sec-purpose")} ${req.headers.get("purpose")}`);
  const to = req.headers.get("sec-fetch-dest");
  return full.length <= 400 && !ahead && (to === "document" || (to === "empty" && req.headers.get("sec-fetch-site") === "same-origin")) ? "mozilla" : "browser-claim"; // "empty" is what our own page sends, see step()
}
// Which site the visitor clicked on is only compared, never kept. For the pages that were made to be found in a search.
const SEARCH = /^https?:\/\/([\w-]+\.)*(google|bing|duckduckgo|yahoo|ecosia|brave|kagi|yandex|baidu|startpage|qwant)\.[a-z]{2,3}(\.[a-z]{2})?(\/|$)/;
// The links that lead to a page of ours say where they are: ?from=mcp is in a tool's answer; once, loom and business are the three guides about music.
const FROM = /[?&]from=(mcp|cli|skill|clips|guide|once|loom|business)\b/;
// Counting must never stop the page.
export function read(env, ctx, req, server, res, now = Date.now()) {
  try {
    const name = new URL(req.url).pathname.match(OPENS)?.[1];
    if (!name || req.method !== "GET" || res.status !== 200) return;
    const row = (what) => [day(now), server, mine(req, env), short(program(req), 40), what], from = new URL(req.url).search.match(FROM)?.[1];
    save(env, ctx, [row(`page:open:${name}`), ...(/^(closed-testing|used-car-check|guides\/(?!mcp))/.test(name) && SEARCH.test(req.headers.get("referer") || "") ? [row(`page:search:${name}`)] : []), ...(name === "sound-check" && from ? [row(`page:from:sound-check:${from}`)] : [])]);
  } catch (e) { console.error(String(e)); }
}

// How far a visitor got on one of these pages. The page's script sends it, so a program that only fetches the page is missing here even when it looks like a browser.
// ran: the script ran. hand: first touch, key or scroll. button: a payment button was on the screen. pay: it was clicked. check: a check was started. The rest is how the check ended; offer means with a payment button.
// On /closed-testing: check: they entered something of their own, offer: they are short of 12, saved: they copied something. On /used-car-check: check: an ad or VIN was checked, nothing: no recalls found by that name, down: the government did not answer, offer: the $9.99 title record was on the screen, want: its button was pressed (it is not for sale yet, so it opens the email box). On /letters: file: they picked a file. price: its pages and the price were on the screen. want: they pressed Pay (it is not open yet, so it opens the email box). left: they left their email there. The file itself is never sent. On /sound-check: video or sample: one was opened. heard, heard-3: one piece of music, three pieces played on it. want: they pressed save. saved: the finished video was made.
const STEP = /^(ran|hand|button|pay|check|offer|nothing|down|sign-in|unsure|error|video|sample|heard|heard-3|want|saved|saved-sounds|failed|file|price|left)$/;
export async function step(env, ctx, req, server, now = Date.now()) {
  try {
    const [path, what] = (await req.text()).slice(0, 200).split(" "), name = path.match(OPENS)?.[1];
    if (name && STEP.test(what)) save(env, ctx, [[day(now), server, mine(req, env), short(program(req), 40), `page:step:${name}:${what}`]]);
  } catch (e) { console.error(String(e)); }
  return new Response(null, { status: 204 });
}

// Payment links clicked on our pages say who clicked: "-us" is one of us, "-web" is anyone else. A link with neither was not clicked on a page.
// x-ours is for numbers.mjs, which checks that our address is still right. No etag, or a browser would keep the page it got on another network.
const STEPS = `;{const tell=(w)=>navigator.sendBeacon("/step"+(/[?&]us=1\\b/.test(location.search)?"?us=1":""),location.pathname+" "+w),hand=["pointerdown","keydown","wheel","touchmove"],moved=()=>{hand.forEach((t)=>removeEventListener(t,moved,true));tell("hand")};tell("ran");hand.forEach((t)=>addEventListener(t,moved,{capture:true,passive:true}));
addEventListener("click",(e)=>{if(e.target.closest?.('a[href*="buy.stripe.com"]'))tell("pay")},true);const io=new IntersectionObserver((l)=>{if(l.some((e)=>e.isIntersecting)){io.disconnect();tell("button")}});document.querySelectorAll('a[href*="buy.stripe.com"]').forEach((a)=>io.observe(a))}`;
export function page(res, req, env) {
  if (!/^text\/html/.test(res.headers.get("content-type") || "")) return res;
  const ours = mine(req, env), out = new Response(res.body, res);
  out.headers.delete("etag"); if (ours) out.headers.set("x-ours", "1");
  // ?from=mcp: the visitor came from the link in a tool's answer, so the mark gets "-mcp" too. The same for the other words in FROM.
  const script = `<script>for(const t of["mousedown","click"])addEventListener(t,(e)=>{const a=e.button!==2&&e.target.closest?.('a[href*="client_reference_id="]');const f=${FROM}.exec(location.search)?.[1];if(a&&f&&!a.href.includes("-"+f))a.href=a.href.replace(/(-us|-web)?$/,"-"+f+"$1");if(a&&!/-(us|web)$/.test(a.href))a.href+="${ours ? "-us" : "-web"}"},true)${OPENS.test(new URL(req.url).pathname) ? STEPS : ""}</script>`;
  return new HTMLRewriter().onDocument({ end(e) { e.append(script, { html: true }); } }).transform(out);
}
