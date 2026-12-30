import test from "node:test";
import assert from "node:assert/strict";
import { adds, differ, message, questions, readAd } from "../public/used-car-check/check.js";
const asks = (text, recalls) => questions(readAd(text), recalls).map((q) => q.ask);

test("a VIN is found, and one that is mistyped is named", () => {
  assert.ok(adds("1HGCM82633A004352")); assert.ok(!adds("1HGCM82633A004353"));
  assert.deepEqual([readAd("vin: 1hgcm82633a004352 call me").vin, readAd("1HGCM82633A004353").vinOdd, readAd("1HGCM82633A004352").vinOdd], ["1HGCM82633A004352", true, false]);
  assert.match(readAd("VIN 1HGCM82633AO04352").vinWrong, /letter O/);
  assert.match(readAd("VIN 1HGCM82633A00435").vinWrong, /16 characters/);
  assert.equal(readAd("WBA3A5C58CF256651").vinOdd, false, "other markets");
  for (const t of ["call 5551234567890123", "https://www.facebook.com/marketplace/item/1234567890123456/", ""]) assert.equal(readAd(t).vin, null);
});
test("the car, the miles and a bare link", () => {
  const a = readAd("2013 Ford F-150 XLT SuperCrew\n$14,500 - 128,400 miles\nRuns great");
  assert.deepEqual([a.year, a.make, a.models[0], a.models.at(-1), a.miles], [2013, "Ford", "F-150 XLT SuperCrew", "F-150", 128400]);
  assert.deepEqual([readAd("chevy silverado 2015 98k miles").make, readAd("chevy silverado 2015 98k miles").miles], ["Chevrolet", 98000]);
  assert.deepEqual(readAd("2016 Mercedes-Benz C300").models, ["C300"]);
  assert.deepEqual(readAd("2016 Range Rover Sport HSE").models[1], "Range Rover");
  assert.ok(readAd("https://www.facebook.com/marketplace/item/123456/").onlyLink);
  assert.equal(readAd("Selling my car, moved to Ohio in 2024").make, null);
});
test("three questions, and what the ad gives a reason for comes first", () => {
  assert.equal(asks("").length, 3);
  assert.match(asks("2015 Honda Civic, clean title")[0], /VIN/);
  assert.match(asks("1HGCM82633A004352 clean title", 24)[2], /lists 24/);
  assert.match(asks("1HGCM82633A004352 rebuilt title, selling for my uncle")[0], /Whose name/);
  assert.match(asks("1HGCM82633A004352 rebuilt title, selling for my uncle")[1], /What happened/);
  assert.match(asks("1HGCM82633A004352 lost title, bill of sale only")[0], /duplicate title/);
  assert.match(asks("1HGCM82633A004352 $200 deposit holds it")[0], /before I pay anything/);
  assert.match(asks("1HGCM82633A004352 odometer is broken, TMU")[0], /about the mileage/);
});
test("a seller who says there is nothing wrong is not read as the opposite", () => {
  for (const t of ["never flooded", "no accidents, no leaks", "no check engine light", "not salvage or rebuilt", "no airbag lights"]) assert.deepEqual(Object.values(readAd(t).said).filter(Boolean), [], t);
  assert.equal(readAd("rebuilt transmission, clean title").said.brand, null);
  for (const t of ["rebuilt title", "Title: rebuilt", "title is salvage", "rebuilt/salvage title", "R-title", "salvage"]) assert.ok(readAd(t).said.brand, t);
  assert.equal(readAd("check engine light is on").said.repair, "check engine");
  assert.equal(readAd("title is not in hand, title is missing").said.noTitle, "title is missing");
});
test("the message, and an ad that does not match its VIN", () => {
  const ad = readAd("2005 Honda Accord 1HGCM82633A004352");
  assert.match(message(questions(ad), { ...ad, model: "Accord" }), /^Hi, I'm interested in the 2005 Honda Accord\. [\s\S]*1\. [\s\S]*2\. [\s\S]*3\. /);
  assert.deepEqual(differ(ad, { year: 2003, make: "HONDA" }), ["The ad says 2005. The VIN says 2003."]);
  assert.deepEqual(differ(readAd("Mercedes C300 2016"), { year: 2016, make: "MERCEDES-BENZ" }), []);
});
