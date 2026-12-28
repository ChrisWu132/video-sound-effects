// Runs first inside every sample. The page sits in a sandbox where cookies and storage throw errors, so this gives it a storage that forgets. It also tells the bar above which heading is on the screen and what was tapped, and stops links and forms, which would lead out of a page that is not live.
(() => {
  const tell = (m) => parent.postMessage(m, "*");
  const box = () => { const d = new Map(), t = { getItem: (k) => d.get(String(k)) ?? null, setItem: (k, v) => void d.set(String(k), String(v)), removeItem: (k) => void d.delete(String(k)), clear: () => d.clear(), key: (i) => [...d.keys()][i] ?? null, get length() { return d.size; } };
    return new Proxy(t, { get: (t, k) => (k in t ? t[k] : d.get(k)), set: (t, k, v) => (d.set(k, String(v)), true) }); };
  for (const [o, k, value] of [[window, "localStorage", box()], [window, "sessionStorage", box()], [document, "cookie", ""]]) try { Object.defineProperty(o, k, { value, configurable: true }); } catch {}
  // The sandbox does not cover peer-to-peer connections. This stops the plain use of them; someone set on it can get around it.
  for (const k of ["RTCPeerConnection", "webkitRTCPeerConnection"]) try { delete window[k]; } catch {}
  const words = (e) => (e.getAttribute("aria-label") || e.innerText || e.querySelector("img")?.alt || "").replace(/\s+/g, " ").trim().slice(0, 80);
  addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href]"); if (!a) return;
    const u = new URL(a.href, location.href), here = location.pathname;
    if (u.origin === location.origin && (u.pathname === here ? u.hash || a.getAttribute("href") === "#" : true) && a.target !== "_blank") return void (words(a) && tell({ pitch: "tap", text: words(a) }));
    e.preventDefault();
    const to = u.protocol === "tel:" ? `calls ${words(a).match(/\+?\(?\d[\d\s().-]{5,}\d/)?.[0] || decodeURIComponent(u.pathname)}` : u.protocol === "sms:" ? "starts a text message" : u.protocol === "mailto:" ? `writes to ${decodeURIComponent(u.pathname)}` : u.origin === location.origin ? "opens another page" : `opens ${u.hostname.replace(/^www\./, "")}`;
    tell({ pitch: "tap", text: words(a) || to, note: `On the real site this ${to}.` });
  }, true);
  addEventListener("submit", (e) => { e.preventDefault(); e.stopImmediatePropagation(); tell({ pitch: "tap", text: "A form", note: "On the real site this form goes to the shop. Nothing was sent." }); }, true);
  let was;
  const look = () => {
    let at = ""; for (const h of document.querySelectorAll("h1,h2")) { const r = h.getBoundingClientRect(); if (r.height && r.top < innerHeight * 0.55) at = words(h) || at; }
    if (at !== was) tell({ pitch: "at", text: was = at });
  };
  addEventListener("DOMContentLoaded", look); setInterval(look, 500);
})();
