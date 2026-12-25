import { test } from "node:test";
import assert from "node:assert/strict";
import "../public/limit-check.js";

const ORDER = ["left", "price", "link", "reset"], says = (t, state = "yes") => limitCheck(t).items.filter((i) => i.state === state).map((i) => i.key).join(" ");
// [the answer, what the check finds]. Of the rest, a price or link is "no" and the other two are "look". Written by us in the style of real tools.
const CASES = [
  ["Free quota used up.", ""],
  ["5 of 12 rows were looked up. 7 were not: they are listed in not_looked_up. The free plan covers 5 rows a day and starts again at 00:00 UTC, so these 7 can be looked up for free over the next 2 days. The paid plan covers 2,000 rows a day, so all 7 could be looked up today. It costs $12 a month. Plans: https://getrowlight.com/pricing. Paying is the account owner's choice.", "left price link reset"],
  // a word that points to paying, and nothing else
  ["You've reached your limit. Please upgrade.", ""],
  ["Upgrade to Pro to continue.", ""],
  // money that is a balance or already spent is not a price; other numbers are not either
  ["You have used 100 of 100 free requests this month.", ""],
  ["Error 429: rate limit exceeded (60 requests per minute).", ""],
  ["You have used 95 of 100 credits.", ""],
  ["Insufficient credits. Your balance is $0.00.", ""],
  ["Your $5 free credit is used up.", ""],
  ["You have spent $20.00 of your $20.00 budget.", ""],
  ["The Pro plan covers 10,000 rows. This call needs 340 credits and you have 12.", ""],
  // any link is shown, and the page asks whether it is the right one
  ["Quota exceeded. See https://docs.example.com/rate-limits for details.", "link"],
  ["Daily limit reached. Questions? support@example.com or https://status.example.com", "link"],
  ["Limit reached. Read https://example.com/explanations/planets", "link"],
  // one or two of the four
  ["Limit reached. Upgrade at https://example.com/pricing", "link"],
  ["Free tier exhausted. Upgrade to Pro ($29/mo) at app.example.com/billing for unlimited searches.", "price link"],
  ["You've hit today's limit of 25 searches. Your quota resets at midnight UTC.", "reset"],
  ["Too many requests. Try again in 45 minutes.", "reset"],
  ["Too many requests. Please try again later.", ""],
  ["Your free quota resets monthly.", ""],
  ["This is a one-time trial of 50 lookups. It does not reset. Paid use costs 2 cents per lookup.", "price reset"],
  ["Only the first 10 results are shown. 32 more results were not returned.", "left"],
  ["Processed 40 of 65 images. Plans start from €9 per month: https://example.com/plans", "price link"],
  ["This export was not run because the monthly limit is used up. It renews on January 1.", "left reset"],
  ["The other 9 need a paid plan (EUR 6 each).", "price"],
  ["Partial result: 200/350 records.", ""],
  ["Free limit reached (5/5). Wait 24 hours or upgrade: https://example.com/upgrade", "link reset"],
  ["Invoice total of $1,250 could not be exported: free limit reached.", "price"],
  ["Your card was charged $12. Free limit reached.", ""],
  // JSON
  ['{"error":"quota_exceeded","message":"Monthly quota exceeded","upgrade_url":"https://example.com/upgrade"}', "link"],
  ['{"error":{"code":429,"retry_after":3600}}', "reset"],
  ['{"results":[],"skipped_rows":["a","b"],"limit":{"price":"$12","resets_at":"2027-01-01T00:00:00Z","plans_url":"https://example.com/pricing"}}', "left price link reset"],
  ['{"results":[1],"not_processed":[],"message":"ok"}', ""],
];
test("each of the four things is found, not found or left to the reader", () => {
  for (const [text, want] of CASES) {
    const rest = (keys) => keys.filter((k) => !want.split(" ").includes(k)).join(" ");
    assert.deepEqual([says(text), says(text, "no"), says(text, "look")], [want, rest(["price", "link"]), rest(["left", "reset"])], text);
  }
  assert.equal(limitCheck("Your quota of 5 rows resets monthly. Pro is $9.").title, "1 found, 1 not found, 2 to check yourself");
  for (const [t, want] of [["A pack is ten dollars.", "price"], ["1 credit = $0.05", "price"], ["The $9 plan does not reset daily limits.", "price"], ["Next free run: Friday.", "reset"], ["New reports on the 1st of each month.", "reset"]]) assert.equal(says(t), want, t);
});

test("the draft keeps the words, fills no blank by itself and passes once a person has filled it", () => {
  const d = limitCheck("You've reached your limit. Please upgrade").draft.text;
  assert.ok(d.startsWith("You've reached your limit. Please upgrade. [HOW MANY] of")); assert.doesNotMatch(d, /\d|https?:/);
  const filled = d.replace("[HOW MANY] of [HOW MANY] [ITEMS]", "3 of 9 files").replace("[LIST THEM]", "a, b").replace("[DATE, TIME AND TIME ZONE]", "2027-01-01 00:00 UTC").replace("[PRICE] [PER MONTH, OR ONCE]", "$8 a month").replace("[FULL LINK TO YOUR PLANS PAGE]", "https://example.com/plans").replace("[HOW MUCH]", "3 files a month");
  assert.equal(says(filled), ORDER.join(" "));
  assert.doesNotMatch(limitCheck("Limit reached. Pro is $9 a month: https://example.com/pricing").draft.text, /\[PRICE\]|\[FULL LINK/);
  assert.equal(limitCheck(CASES[1][0]).draft, undefined);
  assert.equal(limitCheck('{"error":"quota"}').draft.json, true);
  assert.deepEqual([limitCheck("  "), limitCheck("额度用完了")], [{ empty: true }, { unread: true }]);
});
