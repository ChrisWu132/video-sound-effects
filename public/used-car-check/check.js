// Reads a car ad that somebody pasted and picks three questions for its seller. No network, no page: page.js does that part.
export const MAKES = ["Acura", "Alfa Romeo", "Aston Martin", "Audi", "Bentley", "BMW", "Buick", "Cadillac", "Chevrolet", "Chrysler", "Dodge", "Ferrari", "Fiat", "Ford", "Genesis", "GMC", "Harley-Davidson", "Honda", "Hummer", "Hyundai", "Infiniti", "Isuzu", "Jaguar", "Jeep", "Kawasaki", "Kia", "Land Rover", "Lexus", "Lincoln", "Maserati", "Mazda", "Mercedes-Benz", "Mercury", "Mini", "Mitsubishi", "Nissan", "Oldsmobile", "Pontiac", "Porsche", "Ram", "Saab", "Saturn", "Scion", "Smart", "Subaru", "Suzuki", "Tesla", "Toyota", "Volkswagen", "Volvo", "Yamaha"];
const SHORT = { chevy: "Chevrolet", vw: "Volkswagen", mercedes: "Mercedes-Benz", benz: "Mercedes-Benz", harley: "Harley-Davidson", "land rover": "Land Rover", "range rover": "Land Rover" };
const VALUE = Object.fromEntries([..."0123456789"].map((c) => [c, +c]).concat([..."ABCDEFGH"].map((c, i) => [c, i + 1]), [..."JKLMN"].map((c, i) => [c, i + 1]), [["P", 7], ["R", 9]], [..."STUVWXYZ"].map((c, i) => [c, i + 2])));
const WEIGHT = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
/** The ninth character of a North American VIN is worked out from the other sixteen. */
export const adds = (vin) => { const r = [...vin].reduce((n, c, i) => n + VALUE[c] * WEIGHT[i], 0) % 11; return vin[8] === (r === 10 ? "X" : String(r)); };

function findVin(text) {
  const words = text.toUpperCase().match(/[A-Z0-9]{11,}/g) || [], mixed = words.filter((w) => /\d/.test(w) && /[A-Z]/.test(w) && !/^\d+[A-Z]+$/.test(w));
  const vin = mixed.find((w) => /^[A-HJ-NPR-Z0-9]{17}$/.test(w));
  if (vin) return { vin, vinOdd: /^[1-5]/.test(vin) && !adds(vin) }; // cars made for other markets do not have to follow the sum
  const near = mixed.find((w) => w.length >= 15 && w.length <= 19);
  if (!near) return { vin: null };
  return { vin: null, vinWrong: near.length === 17 ? `"${near}" has the letter ${near.match(/[IOQ]/)[0]}. A VIN never uses I, O or Q, so it is probably a 1 or a 0.` : `"${near}" looks like a VIN but has ${near.length} characters. A VIN has 17.` };
}

function findCar(text) {
  const year = +(text.match(/\b(19[5-9]\d|20[0-4]\d)\b/) || [])[1] || null;
  const names = [...MAKES.map((m) => [m.toLowerCase(), m]), ...Object.entries(SHORT)].map(([word, make]) => ({ word, make, at: text.search(new RegExp(`\\b${word.replace(/[- ]/g, "[- ]?")}\\b`, "i")) })).filter((x) => x.at >= 0);
  const best = names.sort((a, b) => a.at - b.at || b.word.length - a.word.length)[0];
  if (!best) return { year, make: null, models: [] };
  const from = best.word === "range rover" ? best.at : best.at + text.slice(best.at).match(new RegExp(`^${best.word.replace(/[- ]/g, "[- ]?")}`, "i"))[0].length;
  const after = (text.slice(from).split(/[\n,.;:|()$*!]|\s[-–—]\s/)[0].match(/[A-Za-z0-9-]+/g) || []).filter((w) => w.toLowerCase() !== "benz").slice(0, 3);
  return { year, make: best.make, models: after.map((_, i) => after.slice(0, after.length - i).map((w) => /\d/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)).join(" ")) }; // longest first: "Grand Cherokee Laredo", "Grand Cherokee", "Grand"
}

function findMiles(text) {
  const m = text.match(/\b(\d{1,3}(?:,\d{3})+|\d{1,6})(\s?k)?\s*(?:original |actual |highway )?(?:miles|mi)\b/i) || text.match(/\b(?:mileage|miles|odometer)\s*(?:is|:)?\s*(\d{1,3}(?:,\d{3})+|\d{1,6})(\s?k)?\b/i);
  const n = m && +m[1].replace(/,/g, "") * (m[2] ? 1000 : 1);
  return n >= 1000 && n < 1e6 ? n : null;
}

const FLAGS = {
  pay: /\b(deposit|cash ?app|gift cards?|western union|wire (transfer|the)|we (can )?ship|i (can )?ship|will ship|shipping (is )?(available|included)|ebay motors)\b/i,
  noTitle: /\b(no title|lost (the )?title|missing title|without (a )?title|title (is |was |got )?(lost|missing)|(don'?t|do not|doesn'?t) have (the |a )?title|bill of sale only|only (a )?bill of sale)\b/i,
  friend: /\b((selling|posting|listing|post|sale) (this |it |the car )?for (a |my |his |her )(friend|dad|father|mom|mother|brother|sister|uncle|aunt|cousin|neighbou?r|boss|grand\w+|son|daughter|wife|husband|roommate|coworker|buddy)|title is (in|under) (my |a )?(friend|dad|father|mom|mother|brother|sister|uncle|previous owner|someone))/i,
  brand: /\b((rebuilt|reconstructed|restored|branded|r)([ /-]+(or )?salvage)?[ -]?titled?|title( status)?( is|:| -)? ?(a )?(rebuilt|reconstructed|restored|branded|salvage)|salvaged?|total(l)?ed|total loss)\b/i, // "rebuilt transmission" is a repair, not a title
  water: /\b(flood(ed)?|water damaged?|hurricane)\b/i,
  miles: /\b(tmu|true mileage unknown|not actual|exceeds mechanical|(mileage|miles) (is |are )?(unknown|wrong|not (right|correct|accurate))|(odometer|speedometer|cluster) (is |was |has been |does ?n[o']t |not )?(replaced|swapped|broken?|stopped|changed|work(ing)?))\b/i,
  airbag: /\bair ?bags?\b/i,
  repair: /\b(check engine|engine light|cel|mechanic'?s special|runs rough|overheat\w*|won'?t (start|run)|does ?n'?t (start|run)|not running|misfir\w+|slip(s|ping)|leak(s|ing)?|knock(s|ing)?|(just )?needs? (a |an |some |new |minor )*(work|tlc|transmission|engine|motor|head gasket|brakes?|alternator|battery|catalytic|repairs?|love))\b/i,
};
const NOT = /\b(no|never|not|without|zero|isn'?t|wasn'?t|hasn'?t|0)\b(?: \w+){0,2}? (accidents?|flood\w*|water damaged?|salvage\w*|rebuilt|leaks?|issues|problems|check engine( light)?|engine lights?|deposits?|shipping|air ?bags?( lights?)?)( (or|and) \w+)?/gi; // "never flooded", "no check engine light"

export function readAd(raw) {
  const text = String(raw).slice(0, 8000).replace(/[\u2018\u2019]/g, "'").replace(/[^\S\n]+/g, " ").trim(), rest = text.replace(NOT, " ");
  const said = Object.fromEntries(Object.entries(FLAGS).map(([k, re]) => [k, (k === "noTitle" || k === "miles" ? text : rest).match(re)?.[0] || null]));
  const v = findVin(text), bare = text.replace(/https?:\/\/\S+/g, "").trim();
  return { ...v, ...findCar(bare), miles: findMiles(bare), said, clean: /\bclean title\b/i.test(text), onlyLink: !v.vin && /https?:\/\//.test(text) && bare.length < 12, onlyVin: !!v.vin && bare.length < 40, empty: !text };
}

const n = (x) => x.toLocaleString("en-US");
/** Three questions, the ones this ad gives a reason for first. recalls: how many the government list has for this model, if we know. */
export function questions(ad, recalls = 0) {
  const s = ad.said, all = [
    s.pay && { ask: "Can I see the car and the title in person before I pay anything?", why: `The ad says "${s.pay}". If the seller wants money before you have seen the car, stop there.` },
    !ad.vin && { ask: "Could you send me the VIN, or a photo of the small plate behind the windshield on the driver's side?", why: "Every record about a car is kept under this number. Without it you cannot look anything up. If the seller will not send it, look at another car." },
    s.noTitle && { ask: "Can you order a duplicate title from your state before I pay?", why: `The ad says "${s.noTitle}". The owner on record can order one. If this seller cannot, you may not be able to put the car in your name.` },
    s.friend && { ask: "Whose name is on the title, and can that person be there when I buy it?", why: `The ad says "${s.friend}". The person on the title is the one who has to sign it.` },
    s.brand && { ask: "What happened to the car? Please send photos from before the repair, and the receipts.", why: `The ad says "${s.brand}". Once it is repaired you can no longer see how bad it was. Only the old photos show that.` },
    s.water && { ask: "How high did the water get, and which parts were replaced?", why: `The ad says "${s.water}". Water inside the car reaches the wiring and the airbag sensors, and that can fail long after it looks dry.` },
    s.miles && { ask: "What does the title say about the mileage: actual, not actual, or exceeds mechanical limits? Please send a photo of that line.", why: `The ad says "${s.miles}". The next buyer will read the same line on your title.` },
    s.airbag && { ask: "Did the airbags ever go off, and who put in the new ones?", why: "The ad brings up airbags. Ask for the receipt with the shop's name on it." },
    s.repair && { ask: "Has a shop looked at it? Please send me what they wrote down.", why: `The ad says "${s.repair}". A written estimate tells you what the fix costs. A guess from the seller does not.` },
    !s.brand && { ask: "Is there any word on the title, such as salvage, rebuilt, flood or not actual mileage? Please send a photo of it.", why: `${ad.clean ? 'The ad says "clean title". ' : ""}A car that an insurer once wrote off can still have a title with nothing on it, so ask about both: the title, and any total loss.` },
    !s.noTitle && !s.friend && { ask: "Is the title in your name, do you have it with you, and is the car paid off?", why: "If another name is on it, you may not be able to register the car. If there is a loan, the lender has to be paid before the car is yours." },
    recalls > 0 && { ask: `Have the recalls been fixed? The government lists ${n(recalls)} for this model.`, why: "A dealer of that brand can tell from the VIN which ones are still open on this car." },
    { ask: "Can my own mechanic look at it before I pay?", why: "No is an answer too." },
  ];
  return all.filter(Boolean).slice(0, 3);
}

/** The questions as one message to send. */
export const message = (qs, ad) => `Hi, I'm interested in the ${[ad.year, ad.make, ad.model].filter(Boolean).join(" ") || "car"}. Before I come to see it:\n\n${qs.map((q, i) => `${i + 1}. ${q.ask}`).join("\n")}\n\nThank you.`;

const same = (a, b) => a.toLowerCase().replace(/[^a-z0-9]/g, "") === b.toLowerCase().replace(/[^a-z0-9]/g, "");
/** Where the ad and the VIN say different things. car: what the government's decoder answered. */
export function differ(ad, car) {
  const out = [];
  if (ad.year && car.year && ad.year !== car.year) out.push(`The ad says ${ad.year}. The VIN says ${car.year}.`);
  if (ad.make && car.make && !same(ad.make, car.make)) out.push(`The ad says ${ad.make}. The VIN belongs to a ${car.make}.`);
  return out;
}

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const list = (items) => items.map((x) => `<li>${esc(x)}</li>`).join("");
const part = (c) => c.split(":").slice(0, 2).join(", ").toLowerCase().replace(/^./, (x) => x.toUpperCase());
const day = (d) => { const [, dd, mm, yy] = /^(\d\d)\/(\d\d)\/(\d{4})/.exec(d || "") || []; return yy ? new Date(Date.UTC(yy, mm - 1, dd)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }) : ""; };
const LOOKUP = '<a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noopener">nhtsa.gov/recalls</a>';
const recall = (r) => `<li><b>${esc(part(r.Component))}</b>${r.parkIt ? ' <mark>The maker says: do not drive it until this is fixed</mark>' : r.parkOutSide ? ' <mark>The maker says: park it outside</mark>' : ""}<span class="small">${esc([day(r.ReportReceivedDate), r.NHTSACampaignNumber && `campaign ${r.NHTSACampaignNumber}`].filter(Boolean).join(", "))}</span><details><summary>What is wrong</summary><p>${esc(r.Consequence || r.Summary)}</p><p>${esc(r.Remedy)}</p></details></li>`;
const urgent = (r) => (r.parkIt ? 2 : 0) + (r.parkOutSide ? 1 : 0), when = (r) => (r.ReportReceivedDate || "").split("/").reverse().join("");

/** What the page shows. car: { year, make, model, facts: [] } or null. recalls: a list, or null when the government's list has no such model name or did not answer. */
export function view(ad, car, recalls, { down } = {}) {
  const qs = questions(ad, recalls?.length), notes = [...(car ? differ(ad, car) : []), ...(ad.vinWrong ? [ad.vinWrong] : []), ...(ad.vinOdd ? ["One character in this VIN is probably wrong: the number carries its own check, and it does not add up. Compare it with a photo of the plate."] : [])];
  const sorted = [...(recalls || [])].sort((a, b) => urgent(b) - urgent(a) || when(b).localeCompare(when(a))), name = car && [car.year, car.make, car.model].filter(Boolean).join(" ");
  const r = !car ? "" : recalls?.length
    ? `<h3>${recalls.length === 1 ? "1 recall" : `${recalls.length} recalls`} for this model</h3><p class="soft">Some may not cover this car, and some may be fixed already. Put the VIN into ${LOOKUP} to see what is still open.</p><ul class="recalls">${sorted.slice(0, 3).map(recall).join("")}</ul>${sorted.length > 3 ? `<details class="rest"><summary>Show the other ${sorted.length - 3}</summary><ul class="recalls">${sorted.slice(3).map(recall).join("")}</ul></details>` : ""}`
    : `<h3>Recalls: not found by model name</h3><p class="soft">${down ? "The government's recall list did not answer just now." : "The recall list has nothing under this name. It may use another name for the model, so this does not mean there are none."} Put the VIN into ${LOOKUP}.</p>`;
  return `<div class="found"><div class="asks"><h2>Ask the seller</h2><ol>${qs.map((q) => `<li><b>${esc(q.ask)}</b><span>${esc(q.why)}</span></li>`).join("")}</ol><div class="bar"><button class="btn quiet" type="button" data-copy>Copy as a message</button><span class="small" role="status"></span></div><p class="soft">Whatever the answers are, have your own mechanic look at the car before you pay.</p></div>
<div class="car">${notes.length ? `<ul class="notes">${list(notes)}</ul>` : ""}${car ? `<p class="small">${car.byVin ? "What this VIN was built as" : "From the words in the ad"}</p><h2>${esc(name)}</h2>${car.facts?.length ? `<ul class="facts">${list(car.facts)}</ul>` : `<p class="soft">${car.byVin ? "" : "The VIN would confirm it."}</p>`}${r}` : `<h2>Which car is it?</h2><p class="soft">${down && ad.vin ? "The government's VIN decoder did not answer just now. Try again in a minute." : ad.vin ? "The government's decoder does not know this VIN. Compare it with a photo of the plate." : "There is no VIN in this text, and no year, make and model we could read. Ask for the VIN, then paste it here."}</p>`}</div></div>`;
}

/** The decoder's answer in the words we show. */
export function decoded(r) {
  if (!r?.Make || !r.ModelYear) return null;
  const make = MAKES.find((m) => same(m, r.Make)) || r.Make.toLowerCase().replace(/(^|[ -])[a-z]/g, (x) => x.toUpperCase());
  const litres = r.DisplacementL && `${(+r.DisplacementL).toFixed(1)} L`, engine = [litres, r.EngineCylinders && `${r.EngineCylinders} cylinders`].filter(Boolean).join(", ");
  return { byVin: true, year: +r.ModelYear, make, model: r.Model || "", others: [r.Trim, r.Series].filter((x) => /\d/.test(x || "")),
    facts: [r.Trim && `Version: ${r.Trim}`, r.BodyClass && `Body: ${r.BodyClass.split(/[/[]/)[0].trim()}`, engine && `Engine: ${engine}`, r.FuelTypePrimary && `Fuel: ${r.FuelTypePrimary}`, r.DriveType && `Drive: ${r.DriveType.split("/")[0]}`, r.PlantCountry && `Built in: ${r.PlantCountry.replace(/\s*\(.*/, "").toLowerCase().replace(/(^| )[a-z]/g, (x) => x.toUpperCase())}`].filter(Boolean) };
}
