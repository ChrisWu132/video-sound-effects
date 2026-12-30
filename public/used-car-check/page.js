// The ad stays here. A VIN, or the year, make and model, goes from this browser to NHTSA's two public services, and nothing goes to us but one word for each step.
import { decoded, message, questions, readAd, view } from "./check.js";
const $ = (s) => document.querySelector(s), us = /[?&]us=1\b/.test(location.search) ? "?us=1" : "";
const tell = (what) => navigator.sendBeacon("/step" + us, `${location.pathname} ${what}`);
const EXAMPLE = $("#example").textContent.trim();
let text = "", asked = false, run = 0;

const get = async (url) => { const r = await fetch(url, { signal: AbortSignal.timeout(15000) }); if (!r.ok && r.status !== 400) throw new Error(r.status); return r.json(); }; // 400 is how the recall list says "no such model"
const decode = async (vin) => decoded((await get(`https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${vin}?format=json`)).Results?.[0]);
async function recallsOf(year, make, models) {
  for (const model of models.filter(Boolean)) {
    const found = (await get(`https://api.nhtsa.gov/recalls/recallsByVehicle?${new URLSearchParams({ make, model, modelYear: year })}`)).results;
    if (found?.length) return { model, recalls: found };
  }
  return { model: models.at(-1), recalls: null };
}

async function check(raw, example) {
  const ad = readAd(raw), mine = ++run, wrong = $("#wrong"), say = (t) => { wrong.textContent = t; $("#ad").setAttribute("aria-invalid", !!t); };
  say(ad.empty ? "Paste the ad first, or just the VIN." : ad.onlyLink ? "We cannot open ads from a link. Open the ad, select all of its text, copy it and paste it here." : "");
  if (ad.empty || ad.onlyLink) return $("#ad").focus();
  const go = $("#go"); go.disabled = true; go.textContent = "Checking"; if (!example) tell("check");
  let car = null, recalls = null, down = false;
  try { if (ad.vin) car = await decode(ad.vin); } catch { down = true; }
  if (!car && ad.year && ad.make && ad.models.length) car = { year: ad.year, make: ad.make, model: "", names: ad.models };
  if (car) try { const r = await recallsOf(car.year, car.make, car.names || [car.model, ...car.others]); recalls = r.recalls; if (car.names) car.model = r.model; } catch { down = true; car.model ||= car.names?.at(-1); }
  if (mine !== run) return;
  if (!example && (down || !recalls)) tell(down ? "down" : "nothing");
  text = message(questions(ad, recalls?.length), car ? { year: car.year, make: car.make, model: car.model } : {});
  go.disabled = false; go.textContent = "Check this car";
  $("#result").innerHTML = view(ad, car, recalls, { down }); $("#eg").hidden = !example; asked = false; offer(false);
  $("#for-car").textContent = car && ad.vin && !example ? `Title record for this ${car.year} ${car.make}` : "The title record of one car";
  $("#result").focus({ preventScroll: true }); $("#result").scrollIntoView({ block: "start" });
}

// The record we cannot sell yet: pressing the button shows the email box and counts once for each car.
function offer(open) { $("#want").hidden = open; $("#later").hidden = !open; }
$("#want").addEventListener("click", () => { if (!asked) tell("want"); asked = true; offer(true); $("#later").focus(); });
new IntersectionObserver((l, o) => { if (l.some((e) => e.isIntersecting)) { o.disconnect(); tell("offer"); } }).observe($("#want"));

$("#form").addEventListener("submit", (e) => { e.preventDefault(); check($("#ad").value); });
$("#try").addEventListener("click", () => { $("#ad").value = EXAMPLE; tell("sample"); check(EXAMPLE, true); });
$("#result").addEventListener("click", async (e) => {
  if (!e.target.closest("[data-copy]")) return;
  const said = $("#result [role=status]");
  try { await navigator.clipboard.writeText(text || $("#example-message").textContent.trim()); said.textContent = "Copied. Paste it into the chat with the seller."; } catch { said.textContent = "Your browser did not allow copying. Select the questions and copy them."; }
});
