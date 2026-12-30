// Asks Stripe what can be bought right now and for how much → prices.json, which the home page and llms.txt take every price from.
// It uses the stripe command line that is logged in on this Mac and changes nothing there. Only the names already in prices.json are kept:
// the account also holds payments that are nobody's business. A name matches the start of what the payment page calls it, and the longest one wins: "Party Quiz: one wedding" is a thing of its own next to "Party Quiz". null: not on sale.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const names = Object.keys(JSON.parse(readFileSync("prices.json", "utf8")));
const t = execFileSync("stripe", ["payment_links", "list", "--limit", "100", "--live", "-d", "expand[]=data.line_items"], { encoding: "utf8", maxBuffer: 1e8 }), { data, has_more } = JSON.parse(t.slice(t.indexOf("{")));
if (has_more) throw new Error("More than 100 payment links. Read the next page too, or a price could be missing");
const sold = data.filter((l) => l.active).flatMap((l) => l.line_items.data.map((i) => [i.description, i.amount_total / 100]));
const nameOf = (n) => names.filter((name) => n.startsWith(name)).sort((a, b) => b.length - a.length)[0];
const prices = Object.fromEntries(names.map((name) => {
  const all = [...new Set(sold.filter(([n]) => nameOf(n) === name).map(([, price]) => price))];
  if (all.length > 1) throw new Error(`${name} is on sale at ${all.map((p) => "$" + p).join(" and ")}. Stop the old link first`);
  return [name, all[0] ?? null];
}));
writeFileSync("prices.json", JSON.stringify(prices, null, 1) + "\n");
console.log(names.map((n) => `${prices[n] === null ? "not on sale" : "$" + prices[n]}  ${n}`).join("\n"));
