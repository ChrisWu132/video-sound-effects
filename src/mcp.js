// Minimal stateless MCP server over streamable HTTP. No dependencies.
import { count, fetched, page as told, read, step } from "./usage.js";
import { mix } from "./mix.js";
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET, POST, OPTIONS" };
export const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true };
const BASE = "";
const HOME = "https://anvolworks.com";
const PAGES = /^\/(sounds-list|privacy|support|terms|agent-check|agent-check-sample|get-listed|get-listed-sample|sound-check|guides\/[\w-]+|(letters|app-words|closed-testing)(\/guides\/[\w-]+)?|letters\/(rules|sample-order)|app-words\/check)?(\.html)?$/;
// The site lives at anvolworks.com. Pages on the old workers.dev address move there; everything programs use
// (/mcp, sounds, JSON) keeps answering on both.
function place(req) {
  const url = new URL(req.url);
  if (/^\/pitch-page(\/|\.html$|$)/.test(url.pathname)) return { move: HOME + "/kits/local-shop-pages/" + url.search }; // we stopped it on December 30, 2026; this is what is nearest to it
  if (url.hostname === "www.anvolworks.com" || (url.hostname.endsWith(".workers.dev") && PAGES.test(url.pathname)))
    return { move: HOME + (url.pathname.startsWith(BASE) ? "" : BASE) + url.pathname.replace(/\.html$/, "") + url.search };
  if (/^\/client-posts(\/|\.html$|$)/.test(url.pathname)) return { move: HOME + "/" }; // a product we no longer plan
  if (BASE && url.pathname === BASE) return { move: `${url.origin}${BASE}/` };
  const inside = BASE && url.pathname.startsWith(BASE + "/");
  if (inside) url.pathname = url.pathname.slice(BASE.length);
  if (/^\/google[0-9a-f]+\.html$/.test(url.pathname)) url.pathname = url.pathname.slice(0, -5); // Search Console wants this file without a redirect
  return { url, origin: (/^[a-z0-9.:-]+$/i.test(url.host) ? url.origin : "https://invalid.example") + (inside ? BASE : "") };
}
export class BadInput extends Error {}

export function strings(v, name, max, len = 80) {
  if (!Array.isArray(v) || !v.length || v.length > max || v.some((s) => typeof s !== "string" || !s.trim() || s.length > len))
    throw new BadInput(`${name} must be a list of 1 to ${max} short strings.`);
  return v;
}

// Our own tests (?us=1): the links in the answer carry the mark too, so files fetched from them are not counted as strangers.
const marked = (out) => JSON.parse(JSON.stringify(out).replace(/(curl -fsSo \S+ )(\S+?\.mp3)/g, "$1'$2?us=1'").replace(/(\/sounds\/[^"\s]+\.mp3)"/g, '$1?us=1"'));

// tools: [{ name, title, description, inputSchema, annotations, run(args, origin) }]
export const server = ({ info, instructions, tools }) => ({
  async handle(msg, origin, us) {
    const { id, method, params = {} } = msg;
    if (id === undefined) return null;
    const ok = (result) => ({ jsonrpc: "2.0", id, result });
    if (method === "initialize") return ok({ protocolVersion: VERSIONS.includes(params.protocolVersion) ? params.protocolVersion : VERSIONS[0], capabilities: { tools: {} }, serverInfo: info, instructions });
    if (method === "ping") return ok({});
    if (method === "tools/list") return ok({ tools: tools.map(({ run, ...t }) => t) });
    if (method !== "tools/call") return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
    const tool = tools.find((t) => t.name === params.name);
    if (!tool) return { jsonrpc: "2.0", id, error: { code: -32602, message: `Unknown tool: ${params.name}` } };
    try {
      let out = await tool.run(params.arguments || {}, origin);
      if (us) out = marked(out);
      return ok({ content: [{ type: "text", text: JSON.stringify(out) }], structuredContent: out });
    } catch (e) {
      if (!(e instanceof BadInput)) console.error(e.stack || String(e));
      return ok({ isError: true, content: [{ type: "text", text: e instanceof BadInput ? e.message : "The sound or model source did not answer. Try again in a minute." }] });
    }
  },
  async fetch(req, env, ctx) {
    if (new URL(req.url).pathname.startsWith("/ttb-reports")) return new Response("We no longer offer this service.\n", { status: 410 }); // stopped on December 30, 2026
    const { url, origin, move } = place(req);
    if (move) return Response.redirect(move, 301);
    if (url.pathname === "/step" && req.method === "POST") return step(env, ctx, req, "mcp-server-check");
    if (url.pathname.startsWith("/sound-check/")) { const answer = await mix(req, env, url); if (answer) return answer; }
    if (url.pathname !== "/mcp") {
      const page = await env.ASSETS.fetch(new Request(url, req));
      if (url.pathname.endsWith(".mp3")) fetched(env, ctx, req, "video-sound-effects", page);
      read(env, ctx, req, "mcp-server-check", page);
      return told(page, req, env);
    }
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (req.method !== "POST") return new Response("Use POST (MCP streamable HTTP).", { status: 405, headers: { ...CORS, allow: "POST, OPTIONS" } });
    const msg = await req.json().catch(() => null);
    if (!msg || typeof msg !== "object" || Array.isArray(msg)) return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Send one JSON-RPC message." } }, { status: 400, headers: CORS });
    const res = await this.handle(msg, origin, url.searchParams.has("us"));
    count(env, ctx, req, info.name, msg, res);
    return res ? Response.json(res, { headers: CORS }) : new Response(null, { status: 202, headers: CORS });
  },
});
