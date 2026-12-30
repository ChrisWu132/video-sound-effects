// Dates are "YYYY-MM-DD". Everything here runs in the browser; nothing is sent.
export const NEED = 12, DAYS = 14;
export const plus = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
export const between = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const real = (d) => /^\d{4}-\d\d-\d\d$/.test(d || "") && !Number.isNaN(Date.parse(d));
const inOn = (t, day) => real(t.joined) && t.joined <= day && !(real(t.left) && t.left <= day);

/** Google asks for 12 people who are each opted in for the 14 days before you apply. So every tester has a count of their own, and the 12th longest sets the date. */
export function count(testers, today) {
  const now = testers.filter((t) => inOn(t, today)).sort((a, b) => (a.joined < b.joined ? -1 : 1));
  const ready = now.filter((t) => between(t.joined, today) >= DAYS).length, date = (i) => { const d = now[i] && plus(now[i].joined, DAYS); return d && (d < today ? today : d); };
  return { now: now.length, ready, short: Math.max(0, NEED - now.length), spare: Math.max(0, now.length - NEED), apply: date(NEED - 1) || null, // null: not enough people for a date
    ifOneLeaves: date(NEED) || null, ifJoinToday: plus(today, DAYS), left: testers.filter((t) => real(t.left) && t.left <= today).length };
}
/** How many were opted in on each day, from the first person who joined until today, the last 28 days at most. */
export function days(testers, today) {
  const first = testers.map((t) => t.joined).filter((d) => real(d) && d <= today).sort()[0];
  if (!first) return [];
  const n = Math.min(28, between(first, today) + 1);
  return Array.from({ length: n }, (_, i) => plus(today, i - n + 1)).map((day) => ({ day, n: testers.filter((t) => inOn(t, day)).length }));
}

const low = (s) => s.trim().replace(/[.\s]+$/, "");
/** One small task a day. The feature days take the visitor's own list in turn; a second round asks for a different case. */
export function plan({ app, features }) {
  const it = app.trim() || "the app", list = features.map(low).filter(Boolean); let turn = 0;
  const feature = () => { const i = turn++; if (!list.length) return "Do the main thing the app is for, once, as you would for real. Where did you stop or hesitate?"; const f = list[i % list.length]; return i < list.length ? `Do this once, as you would for real: ${f}. Where did you stop or hesitate?` : `Do this again with a different example: ${f}. Did anything go wrong this time?`; };
  return [
    [`Open the link with the Google account I invited, accept the test, then install ${it}. Send me a screenshot of the first screen.`, "Compare the number in Play Console with your list. Help whoever is stuck."],
    [`Open ${it} without asking me anything. What was the first thing you did not understand?`, "Write each answer down with the name and the phone."],
    [feature(), "Note where people stop."],
    [feature(), "Fix the worst problem so far."],
    [feature(), "Upload an update and say in the release notes what changed."],
    ["Nothing to do today. Please stay in the test.", "Write to anyone who has not answered yet."],
    ["Three short answers: what was confusing, what is missing, what annoyed you?", "Sort the answers by topic."],
    [feature(), "Ask one person to show you on their phone."],
    [feature(), "Fix the next problem."],
    [`Use ${it} with a weak signal or in airplane mode for a minute. What happened?`, "Upload the second update."],
    [`Update ${it} and look at the thing you told me about. Is it fixed, yes or no?`, "Write down each yes and no."],
    [feature(), "Read your notes for something nobody has tried yet."],
    [`Use ${it} the way you would on a normal day. Would you keep it? Why, or why not?`, "Draft your answers for Google from your notes."],
    ["Any last comment? Please stay in the test until I tell you that Google has answered.", "Check the count again before you apply."],
  ].map(([ask, you], i) => ({ day: i + 1, ask, you }));
}

const names = (list) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);
const many = (n, one, more = one + "s") => `${n} ${n === 1 ? one : more}`;
export const FOUND = { friend: "friends or family", work: "colleagues or classmates", group: "an online group", users: "people the app is made for", swap: "developers I tested for in return", paid: "a paid testing service" };
/** Drafts from the record only. What the record does not hold comes back as a gap in [square brackets], never as a sentence that sounds true. */
export function answers({ app, does, who, how, features, testers, notes }, today) {
  const c = count(testers, today), all = testers.filter((t) => real(t.joined)), said = notes.filter((n) => n.said?.trim()), it = app.trim() || "The app";
  const by = Object.entries(FOUND).map(([k, w]) => [all.filter((t) => t.found === k).length, w]).filter(([n]) => n), unknown = all.length - by.reduce((s, [n]) => s + n, 0);
  const people = new Set(notes.map((n) => n.name?.trim()).filter(Boolean)), list = features.map(low).filter(Boolean), tried = list.filter((f) => notes.some((n) => n.tried === f)), not = list.filter((f) => !tried.includes(f));
  const fixed = notes.filter((n) => n.changed?.trim()), open = said.filter((n) => !n.changed?.trim());
  const gap = (s) => `[Not in your notes: ${s}]`, line = (s) => low(s) + ".";
  return [
    { q: "How did you recruit users for your closed test?", a: all.length ? `${many(all.length, "tester")} joined the closed test.${by.length ? ` They came from: ${names(by.map(([n, w]) => `${w} (${n})`))}.` : ""}${unknown ? ` ${gap(`where ${unknown === all.length ? "they" : many(unknown, "tester")} came from`)}` : ""}` : gap("who joined, and where you found them") },
    { q: "Describe the engagement you received from testers during your closed test", a: all.length || notes.length ? [
      `Opted in today: ${many(c.now, "tester")}, ${c.ready} of them for ${DAYS} days or more.`,
      people.size ? `${many(people.size, "tester")} reported back to me, ${many(notes.length, "report")} in all.` : gap("any report from a tester"),
      list.length ? (tried.length ? `They reported on these parts: ${tried.join("; ")}.${not.length ? ` I have no report on: ${not.join("; ")}.` : ""}` : gap("which parts of the app they tried")) : gap("the parts of your app"),
      gap("did they use it as you expect real users to, and what was different?")].join(" ") : gap("anything your testers did") },
    { q: "Provide a summary of the feedback that you received from testers. Include how you collected the feedback", a: said.length ? `${said.map((n) => `${n.name?.trim() || "One tester"}: ${line(n.said)}`).join(" ")} ${how?.trim() ? `How I collected this: ${low(how)}.` : gap("how you collected it")}` : gap("anything a tester said") },
    { q: "Who is the intended audience of your app or game?", a: who?.trim() ? line(who) : gap("who it is for, as exactly as you can") },
    { q: "Describe how your app provides value to users", a: does?.trim() ? `${it}: ${line(does)}` : gap("what it does for them") },
    { q: "What changes did you make to your app based on what you learned during your closed test?", a: fixed.length ? fixed.map((n) => `${n.version?.trim() ? `Version ${n.version.trim()}: ` : ""}${line(n.changed)}${n.said?.trim() ? ` This came from ${n.name?.trim() || "a tester"}, who said: ${line(n.said)}` : ""}${n.checked ? " They looked again and it was fixed." : ""}`).join(" ") : gap("any change you made because of a tester") },
    { q: "How did you decide that your app is ready for production?", a: said.length ? `Testers reported ${many(said.length, "thing")}. Changed because of them: ${said.length - open.length}. Checked again by the tester: ${said.filter((n) => n.changed?.trim() && n.checked).length}.${open.length ? ` No change yet for: ${open.map((n) => low(n.said)).join("; ")}.` : ""} ${gap("what made you decide")}` : gap("what made you decide") },
  ];
}
