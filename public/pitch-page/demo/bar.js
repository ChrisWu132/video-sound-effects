// The bar above a sample: shows the offer, takes the answer, and tells the maker how long the page was looked at. It keeps nothing about who is looking.
const $ = (id) => document.getElementById(id), d = JSON.parse($("data").textContent), frame = $("page"), panel = $("panel"), toast = $("toast");
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k !== "" && k != null)); return e; };
const mem = (store, k, v) => { try { return v === undefined ? store().getItem(k) : store().setItem(k, v); } catch { return null; } };
// The maker's own looks do not count: the address with #mine marks this browser.
if (location.hash === "#mine") { mem(() => localStorage, "mine", "1"); history.replaceState(null, "", "/"); }
const mine = mem(() => localStorage, "mine") === "1", reach = d.contact.includes("@") ? `mailto:${d.contact}` : `tel:${d.contact.replace(/[^\d+]/g, "")}`;

// Opening it again within half an hour in the same tab is the same visit.
const [old, at] = (mem(() => sessionStorage, "visit") || "").split(" "), again = old && Date.now() - at < 18e5, visit = again ? old : crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
const time = (again && JSON.parse(mem(() => sessionStorage, "time") || "null")) || { all: 0, spots: {} }; let spot = "", sent = -1;
const post = async (what, body) => {
  if (d.demo) return void parent.postMessage({ pitch: what, ...body }, d.demo);
  if (mine && what !== "down") return;
  const r = await fetch("/_/" + what, { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ visit, ...body }) }).catch(() => { throw new Error("No connection just now. Try again."); });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "That did not work. Try again.");
};
const did = (kind, text = "") => post("did", { kind, text, spot });
const look = () => {
  if (time.all < 3 || time.all === sent) return; sent = time.all; // shorter than 3 seconds is a program checking the link, or a slip of the thumb
  const [longest, longest_s] = Object.entries(time.spots).sort((a, b) => b[1] - a[1])[0] || ["", 0];
  mem(() => sessionStorage, "visit", `${visit} ${Date.now()}`); mem(() => sessionStorage, "time", JSON.stringify(time));
  post("look", { seconds: time.all, longest, longest_s, last: spot }).catch(() => {});
};
setInterval(() => { if (document.visibilityState !== "visible") return; time.all++; if (spot) time.spots[spot] = (time.spots[spot] || 0) + 1; if (d.demo || time.all === 3 || time.all % (time.all < 60 ? 5 : 15) === 0) look(); }, 1000);
document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && look()); addEventListener("pagehide", look);

let opener, fade;
const hide = () => { panel.hidden = true; opener?.focus(); };
const show = (from, title, ...kids) => { opener = from; panel.replaceChildren(el("div", { className: "head" }, el("h2", { textContent: title, tabIndex: -1 }), el("button", { type: "button", className: "x", textContent: "Close", onclick: hide })), ...kids); panel.hidden = false; toast.hidden = true; panel.querySelector("h2").focus({ preventScroll: true }); };
const p = (text, ...more) => el("p", { textContent: text }, ...more);
const tellToast = (text) => { toast.textContent = text; toast.hidden = false; clearTimeout(fade); fade = setTimeout(() => { toast.hidden = true; }, 5000); };
const contact = () => el("a", { href: reach, textContent: d.contact });

function want() {
  did("want").catch(() => {});
  const pay = d.pay && el("a", { className: "btn", href: d.demo ? "#" : d.pay, rel: "noopener", textContent: `Pay ${d.deposit} to start`, onclick: (e) => { did("pay").catch(() => {}); if (d.demo) { e.preventDefault(); tellToast(`This is where ${d.by}'s own Stripe page opens. Nothing is charged in this demo.`); } } });
  show($("want"), `${d.price} for ${d.shop}'s website`,
    el("ul", {}, ...d.covers.map((t) => el("li", { textContent: t }))),
    d.pay ? el("p", {}, `You pay ${d.deposit} now on Stripe, straight to ${d.by}. Ask about dates, the rest of the price and refunds before you pay: `, contact(), ".") : el("p", {}, `${d.by} can see that you want it. To settle the start date and the payment, get in touch: `, contact(), "."),
    el("div", { className: "row" }, pay, el("button", { type: "button", className: "quiet", textContent: "Ask something first", onclick: () => change("Ask something first", `Your question for ${d.by}`) })));
}
function change(title = "What should change?", label = "One line is enough", value = "") {
  const box = el("textarea", { maxLength: 500, value, ariaLabel: label, placeholder: label }), go = el("button", { type: "button", className: "btn", textContent: `Send to ${d.by}` }), wrong = el("p", { className: "wrong", role: "alert" }), where = spot;
  go.onclick = async () => {
    if (!box.value.trim()) return box.focus();
    go.disabled = true; wrong.textContent = "";
    try { await post("did", { kind: "change", text: box.value, spot: where }); show($("change"), "Sent", el("p", {}, `${d.by} sees it the next time they look. If it is urgent: `, contact(), "."), el("div", { className: "row" }, el("button", { type: "button", className: "quiet", textContent: "Send another", onclick: () => change() }))); }
    catch (e) { wrong.textContent = e.message; go.disabled = false; }
  };
  show($("change"), title, box, where ? el("p", { className: "small", textContent: `Sent with it: you were looking at “${where}”.` }) : "", wrong, el("div", { className: "row" }, go)); box.focus({ preventScroll: true });
}
$("want").onclick = want; $("change").onclick = () => change();
$("sees").onclick = () => show($("sees"), `What ${d.by} sees`, p("That this page was opened, when and for how long. Which part you looked at longest. What you press here, and what you write under Change something."), p("Not who you are, where you are or what device you use. What you type in the page below the bar is not sent to them by us."));
$("down").onclick = () => {
  const go = el("button", { type: "button", className: "btn", textContent: "Take it down now" }), wrong = el("p", { className: "wrong", role: "alert" });
  go.onclick = async () => { if (d.demo) { post("down", {}); hide(); return tellToast("In a real one, the page is gone from that moment."); } go.disabled = true; try { await post("down", {}); location.reload(); } catch (e) { wrong.textContent = e.message; go.disabled = false; } };
  show($("down"), "Take this page down?", p(`It is deleted at once, for everyone, and ${d.by} is told not to write to you about it again. This cannot be undone.`), wrong, el("div", { className: "row" }, go, el("button", { type: "button", className: "quiet", textContent: "Keep it", onclick: hide })), el("p", { className: "small" }, "Is something false or stolen on it? Tell us too: ", el("a", { href: "mailto:chris@anvol.dev", textContent: "chris@anvol.dev" })));
};
addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) hide(); });
addEventListener("message", (e) => {
  if (e.source !== frame.contentWindow || !e.data || typeof e.data.text !== "string") return;
  if (e.data.pitch === "at") spot = e.data.text.slice(0, 80);
  if (e.data.pitch === "tap") { did("tap", e.data.text.slice(0, 80)).catch(() => {}); if (typeof e.data.note === "string") tellToast(e.data.note.slice(0, 140)); }
});
frame.src = d.page || "/index.html";
if (mine && !d.demo) tellToast("You are looking as the maker. This is not counted.");
