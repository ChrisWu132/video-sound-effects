// Two products here that are not for people who make software, each at an address of its own. Until December 30, 2026 they were at anvolworks.com/<name>.
// Every other address of one of their pages leads here with a 301, one to one. What a page loads or reports keeps its path on both. The links inside the pages are written for this address, so to move one back, revert the commit that moved it and deploy: both addresses stay connected, and links to either keep working.
export const HOMES = { letters: "https://letters.anvolworks.com", "used-car-check": "https://cars.anvolworks.com" };
const HOSTS = { "letters.anvolworks.com": "letters", "cars.anvolworks.com": "used-car-check" };
const SHARED = /^\/(site\.css|icon\.png|fonts\/[\w.-]+|66cd447bc3b9d6d0b7bfccf0ece65907\.txt)$/; // the styles, the fonts, the icon and the IndexNow key

/** Around the program for the whole site: it gets every request with the address the page has inside, /<name>/…, so pages, counts and steps keep their names. pages: { name: [path, …] } for search engines. */
export const athome = (app, pages) => ({ ...app, async fetch(req, env, ctx) {
  const url = new URL(req.url), asked = url.origin + url.pathname, name = HOSTS[url.hostname], inside = (path) => path === `/${name}` || path.startsWith(`/${name}/`) ? path : `/${name}${path === "/" ? "" : path}`;
  if (name) {
    if (SHARED.test(url.pathname)) return app.fetch(req, env, ctx);
    if (/^\/notify(\/|$)/.test(url.pathname)) return env.KITS.fetch(req); // the email box
    if (url.pathname === "/robots.txt") return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${HOMES[name]}/sitemap.xml\n`);
    if (url.pathname === "/sitemap.xml") return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages[name].map((p) => `<url><loc>${HOMES[name]}${p}</loc></url>`).join("\n")}\n</urlset>\n`, { headers: { "content-type": "application/xml" } });
    if (url.pathname === "/step" && req.method === "POST") { const [path, what] = (await req.text()).slice(0, 200).split(" "); return app.fetch(new Request(req, { body: `${inside(path)} ${what}` }), env, ctx); }
    url.pathname = inside(url.pathname);
  }
  const [, top, rest] = /^\/([^/]+)(.*)$/.exec(url.pathname) || [];
  if (Object.hasOwn(HOMES, top) && ["GET", "HEAD"].includes(req.method) && url.hostname.endsWith("anvolworks.com") && !/\.(?!html$)\w+$/.test(rest)) {
    const right = new URL(HOMES[top] + rest.replace(/\.html$|\/$/, "")).href;
    if (asked !== right) return new Response(null, { status: 301, headers: { location: right + url.search, "cache-control": "public, max-age=300" } }); // five minutes, so that a browser does not remember it for ever if we move back
  }
  return app.fetch(name ? new Request(url, req) : req, env, ctx);
} });
