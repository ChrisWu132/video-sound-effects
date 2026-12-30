import test from "node:test";
import assert from "node:assert/strict";
import { count, days, plan, answers } from "../public/closed-testing/count.js";
const on = (joined, n, more) => Array.from({ length: n }, (_, i) => ({ name: joined + i, joined, ...more }));

test("the 12th longest tester sets the date, and a leaver moves it to the next one", () => {
  const start = [...on("2027-01-04", 5), ...on("2027-01-06", 4), ...on("2027-01-09", 3), ...on("2027-01-11", 4)];
  const c = count(start, "2027-01-12");
  assert.deepEqual([c.now, c.short, c.spare, c.apply, c.ifOneLeaves], [16, 0, 4, "2027-01-23", "2027-01-25"]);
  start[0].left = "2027-01-15";
  assert.equal(count(start, "2027-01-15").apply, "2027-01-25");
  assert.equal(count(start, "2027-01-14").apply, "2027-01-23", "not gone yet");
  assert.equal(count(start, "2027-02-10").apply, "2027-02-10", "never a day in the past");
  assert.equal(count(start, "2027-01-25").ready, 15);
});
test("no date while fewer than 12 are in, and one who comes back starts again", () => {
  const c = count(on("2027-01-01", 11), "2027-01-20");
  assert.deepEqual([c.now, c.short, c.apply, c.ifJoinToday], [11, 1, null, "2027-02-03"]);
  assert.equal(count([...on("2027-01-01", 11), { joined: "2027-01-01", left: "2027-01-05" }, { joined: "2027-01-08" }], "2027-01-20").apply, "2027-01-22");
  assert.equal(count([{ joined: "" }, { joined: "nonsense" }, { joined: "2027-03-01" }], "2027-01-20").now, 0);
});
test("the count of each day", () => {
  assert.deepEqual(days([{ joined: "2027-02-27" }, { joined: "2027-02-28", left: "2027-03-01" }], "2027-03-01").map((d) => d.n), [1, 2, 1]);
  assert.deepEqual(days([], "2027-03-01"), []);
});
test("fourteen tasks, with the visitor's own features", () => {
  for (const features of [[], ["add a shift"], ["a", "b", "c", "d", "e", "f", "g", "h"]]) { const p = plan({ app: "Rota", features }); assert.equal(p.length, 14); assert.ok(p.every((d) => d.ask && d.you && !/undefined/.test(d.ask))); }
  assert.match(plan({ app: "Rota", features: ["add a shift."] })[2].ask, /for real: add a shift\. Where/);
  assert.match(plan({ app: "Rota", features: ["add a shift"] })[3].ask, /different example: add a shift/);
});
test("answers hold only what is in the record, the rest is a gap", () => {
  const empty = answers({ app: "", does: "", who: "", how: "", features: [], testers: [], notes: [] }, "2027-01-20");
  assert.ok(empty.every((x) => /^\[Not in your notes: [^\]]+\]$/.test(x.a)));
  const a = answers({ app: "Rota", does: "plans shifts", who: "", how: "WhatsApp", features: ["add a shift", "send it"], testers: [...on("2027-01-01", 12, { found: "friend" }), { joined: "2027-01-02" }],
    notes: [{ name: "Ana", tried: "add a shift", said: "The button is hidden", changed: "Moved the button up", version: "1.2", checked: true }, { name: "Ben", said: "Too slow" }] }, "2027-01-20").map((x) => x.a);
  assert.match(a[0], /^13 testers joined.*friends or family \(12\).*\[Not in your notes: where 1 tester came from\]/);
  assert.match(a[1], /2 testers reported back to me, 2 reports in all\. They reported on these parts: add a shift\. I have no report on: send it\./);
  assert.match(a[2], /Ana: The button is hidden\. Ben: Too slow\. How I collected this: WhatsApp\./);
  assert.match(a[5], /^Version 1\.2: Moved the button up\. This came from Ana, who said: The button is hidden\. They looked again and it was fixed\.$/);
  assert.match(a[6], /2 things\. Changed because of them: 1\. Checked again by the tester: 1\. No change yet for: Too slow\. \[Not/);
});
