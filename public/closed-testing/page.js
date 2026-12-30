import { NEED, count, days, plan, answers, plus, between, FOUND } from "./count.js";
const $ = (s, e = document) => e.querySelector(s), KEY = "closed-testing", now = new Date(), today = new Date(now - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const nice = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const told = new Set(), tell = (w) => { if (!told.has(w)) { told.add(w); navigator.sendBeacon("/step" + (/[?&]us=1\b/.test(location.search) ? "?us=1" : ""), location.pathname + " " + w); } };
const blank = () => ({ app: "", link: "", does: "", who: "", how: "", features: "", testers: [{ name: "", joined: "" }], notes: [] });
// Made up, and the page says so. 14 people, one gone, so the count shows what a leaver does.
const example = () => { const j = [11, 11, 11, 11, 10, 10, 10, 9, 9, 8, 7, 7, 5, 2], who = ["Ana", "Ben", "Carla", "Dev", "Emil", "Farah", "Goran", "Hana", "Ivo", "June", "Kofi", "Lena", "Milo", "Nora"], from = ["friend", "friend", "work", "users", "friend", "work", "users", "users", "swap", "swap", "friend", "users", "swap", "group"];
  return { app: "Pocket Rota", link: "", does: "plans shifts for small cafes and tells each person when they work", who: "People who run a cafe or shop with 3 to 10 staff", how: "a WhatsApp group and one call each week", features: "add a shift\nsend the week to the team\nswap a shift with someone", testers: who.map((name, i) => ({ name, joined: plus(today, -j[i]), left: i === 1 ? plus(today, -3) : "", found: from[i] })),
    notes: [{ name: "Carla", tried: "add a shift", said: "I could not find where to change the end time", changed: "The end time now has its own line", version: "1.0.3", checked: true }, { name: "Goran", tried: "send the week to the team", said: "Two people got the message twice", changed: "", version: "" }] }; };
let saved; try { saved = JSON.parse(localStorage.getItem(KEY)); } catch {}
let s = saved?.testers ? { ...blank(), ...saved } : example(), mine = !!saved?.testers;
const keep = () => { if (!mine) return; try { localStorage.setItem(KEY, JSON.stringify(s)); $("#kept").textContent = "Saved in this browser only. Download a copy now and then: clearing the browser deletes it."; } catch { $("#kept").textContent = "This browser does not let us save. Download a copy before you close the page."; } };
const lines = () => s.features.split("\n").map((l) => l.trim()).filter(Boolean), record = () => ({ ...s, features: lines() });
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const field = (label, input, cls = "") => el("label", { className: "f " + cls }, el("span", { textContent: label }), input);
const pick = (value, all) => { const e = el("select"); e.append(...all.map(([v, t]) => el("option", { value: v, textContent: t }))); e.value = value || ""; return e; };
const bind = (input, o, key) => { if (input.type === "checkbox") input.checked = !!o[key]; else input.value = o[key] || ""; input.addEventListener("input", () => { o[key] = input.type === "checkbox" ? input.checked : input.value; changed(); }); return input; };

function people() {
  $("#people").replaceChildren(...(mine ? s.testers : s.testers.slice(0, 3)).map((t, i) => {
    const got = el("span", { className: "got" }), row = el("div", { className: "row" }, field("Name", bind(el("input", { maxLength: 60, autocomplete: "off" }), t, "name")), field("Joined on", bind(el("input", { type: "date", max: today }), t, "joined")), field("Left on", bind(el("input", { type: "date", max: today }), t, "left")),
      field("How you found them", bind(pick("", [["", "Choose"], ...Object.entries(FOUND).map(([v, w]) => [v, w[0].toUpperCase() + w.slice(1)])]), t, "found"), "how"), got, el("button", { type: "button", className: "x", textContent: "×", ariaLabel: `Remove ${t.name || "this tester"}`, onclick: () => { s.testers.splice(i, 1); people(); changed(); } }));
    row.got = got; return row;
  }));
}
function notes() {
  const parts = () => [["", "Choose"], ...lines().map((f) => [f, f])];
  $("#notes").replaceChildren(...s.notes.map((n, i) => el("div", { className: "row" },
    field("Who", bind(el("input", { maxLength: 60, autocomplete: "off" }), n, "name"), "w2"), field("What they tried", bind(pick(n.tried, parts()), n, "tried"), "w2"), field("Version with the change", bind(el("input", { maxLength: 30, autocomplete: "off" }), n, "version"), "w2"),
    field("What they said", bind(el("textarea", { rows: 2, maxLength: 600 }), n, "said"), "w3"), field("What you changed because of it", bind(el("textarea", { rows: 2, maxLength: 600 }), n, "changed"), "w3"),
    el("div", { className: "last" }, el("label", { className: "tick" }, bind(el("input", { type: "checkbox" }), n, "checked"), "They looked again and it is fixed"), el("button", { type: "button", className: "x", textContent: "×", ariaLabel: "Remove this note", onclick: () => { s.notes.splice(i, 1); notes(); changed(); } })))));
}
function show() {
  const c = count(s.testers, today), d = days(s.testers, today), top = Math.max(NEED + 2, ...d.map((x) => x.n));
  $("#when").textContent = c.apply === today ? "Today" : c.apply ? nice(c.apply) : "No date yet";
  $("#why").textContent = c.apply === today ? `${c.ready} testers have 14 days or more. Check that Play Console says the same.` : c.apply ? (c.ifOneLeaves === c.apply ? "If one of the first 12 leaves today, the date stays the same." : c.ifOneLeaves ? `If one of the first 12 leaves today, it becomes ${nice(c.ifOneLeaves)}.` : "You have no spare. If one person leaves, there is no date.") : `You are ${c.short} short. If ${c.short === 1 ? "that person joins" : "they all join"} today, it is ${nice(c.ifJoinToday)}.`;
  $("#in").textContent = c.now; $("#ready").textContent = c.ready; $("#spare").textContent = c.short ? `−${c.short}` : c.spare;
  const strip = $("#strip"); strip.style.setProperty("--need", (NEED / top) * 100 + "%"); strip.replaceChildren(...d.map((x) => { const i = el("i", { title: `${nice(x.day)}: ${x.n}`, className: x.n < NEED ? "low" : "" }); i.style.height = (x.n / top) * 100 + "%"; return i; }));
  $("#strip-says").textContent = d.length ? `Testers opted in each day since ${nice(d[0].day)}. The dashed line is 12.` : "Add the first tester and the days appear here.";
  [...$("#people").children].forEach((row, i) => { const t = s.testers[i], gone = t.left && t.left <= today, n = t.joined && t.joined <= today && !gone ? between(t.joined, today) : -1; row.got.textContent = gone ? "Left" : n < 0 ? "" : `${n} ${n === 1 ? "day" : "days"}`; row.got.classList.toggle("ok", n >= 14); });
  $("#gap").textContent = c.short ? `You are ${c.short} short of 12` : c.spare < 3 ? `You have 12, and ${c.spare || "no"} spare` : `You have ${c.spare} spare`;
  if (mine && c.short && c.now) tell("offer");
  $("#tasks").replaceChildren(...plan(record()).map((p) => el("li", {}, el("b", { textContent: `Day ${p.day}` }), el("span", { textContent: p.ask }), el("span", { className: "soft", textContent: `You: ${p.you}` }))));
  $("#drafts").replaceChildren(...answers(record(), today).map(({ q, a }) => { const p = el("p"); a.split(/(\[[^\]]+\])/).filter(Boolean).forEach((x) => p.append(x.startsWith("[Not in your notes") ? el("mark", { textContent: x }) : x)); return el("div", {}, el("h3", { textContent: q }), p, el("p", { className: "small", textContent: `${a.length} characters` })); }));
}
function changed() { if (!mine) return; show(); keep(); tell("check"); }
function all() { for (const k of ["app", "link", "does", "who", "how", "features"]) $("#" + k).value = s[k]; people(); notes(); show(); $("#eg").hidden = mine; $("#tool").classList.toggle("is-example", !mine); for (const f of document.querySelectorAll("#tool .fields :is(input,textarea),#people :is(input,select,button),#notes :is(input,select,textarea,button),#add,#note")) f.disabled = !mine; $("#more").hidden = mine; $("#start").textContent = mine ? "Go to my testers" : "Start with my app"; $("#label").textContent = mine ? "You can apply for production from" : "Example. This app could apply from"; }
function own(next) { s = next; mine = true; all(); keep(); }

for (const k of ["app", "link", "does", "who", "how"]) $("#" + k).addEventListener("input", (e) => { s[k] = e.target.value; changed(); });
$("#features").addEventListener("input", (e) => { s.features = e.target.value; changed(); }); $("#features").addEventListener("change", notes);
const begin = () => { if (!mine) own(blank()); $("#your-app").scrollIntoView(); $("#app").focus({ preventScroll: true }); };
$("#start").onclick = () => (mine ? $("#testers").scrollIntoView() : begin()); $("#start2").onclick = begin;
$("#add").onclick = () => { s.testers.push({ name: "", joined: s.testers.at(-1)?.joined || today }); people(); changed(); $("#people").lastElementChild.querySelector("input").focus(); };
$("#note").onclick = () => { s.notes.push({ name: "", said: "" }); notes(); changed(); $("#notes").lastElementChild.querySelector("input").focus(); };
const copy = (id, text, word) => { const b = $(id), was = b.textContent; b.onclick = async () => { try { await navigator.clipboard.writeText(text()); b.textContent = "Copied"; if (mine) tell(word); } catch { b.textContent = "Your browser blocked copying"; } setTimeout(() => (b.textContent = was), 1800); }; };
const invite = () => `Hi! I need 12 people to test my Android app${s.app ? `, ${s.app},` : ""} for 14 days before Google lets me publish it. It takes a few minutes a day at most.\n\n1. Open this link with the Google account I have for you: ${s.link || "[your opt-in link]"}\n2. Accept the test on that page. Opening the page is not enough.\n3. Install the app from the link it shows you.\n4. Stay in the test for at least 14 days. Please do not leave it, even on a day you do not use the app.\n\nI will send you one small thing to try on most days. Thank you!`;
copy("#copy-invite", invite, "saved"); copy("#copy-tasks", () => plan(record()).map((p) => `Day ${p.day}: ${p.ask}`).join("\n\n"), "saved");
copy("#copy-drafts", () => answers(record(), today).map((x) => `${x.q}\n${x.a}`).join("\n\n"), "saved");
copy("#copy-ai", () => `Help me finish my answers for the Google Play production access form. Use only the record below. Where it says [Not in your notes: ...], ask me; do not fill the gap yourself, and do not make a number or a quote. Keep each answer short and plain.\n\n${answers(record(), today).map((x) => `${x.q}\n${x.a}`).join("\n\n")}`, "saved");
$("#download").onclick = () => { const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(s, null, 1)], { type: "application/json" })), download: "closed-test.json" }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); };
$("#restore").onchange = async (e) => { try { const v = JSON.parse(await e.target.files[0].text()); if (!Array.isArray(v.testers) || !Array.isArray(v.notes)) throw 0; const text = (o, keys) => Object.fromEntries(keys.map((k) => [k, typeof o[k] === "string" ? o[k] : ""])); own({ ...text(v, ["app", "link", "does", "who", "how", "features"]), testers: v.testers.map((t) => text(t, ["name", "joined", "left", "found"])), notes: v.notes.map((n) => ({ ...text(n, ["name", "tried", "said", "changed", "version"]), checked: n.checked === true })) }); } catch { $("#kept").textContent = "That file is not a copy from this page."; } e.target.value = ""; };
let sure; $("#clear").onclick = (e) => { if (!sure) { e.target.textContent = "Press again to delete everything"; sure = setTimeout(() => { sure = 0; e.target.textContent = "Delete my data"; }, 4000); return; } clearTimeout(sure); sure = 0; e.target.textContent = "Delete my data"; localStorage.removeItem(KEY); mine = false; s = example(); all(); $("#kept").textContent = "Deleted from this browser."; };
all();
