// The check on /guides/mcp-free-limit-message: does a "free limit reached" answer say the four things an agent can pass on?
// It shows what it found and leaves the judging to the reader. Each point is "yes", "no" or "unsure".
// It runs in the browser, by rules. Nothing that is pasted here is sent or stored. English only. Tests: test/limit-check.test.mjs
(() => {
  const WORDS = "one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|hundred|thousand";
  const re = (s, f = "i") => new RegExp(s, f), all = (t, r) => [...t.matchAll(r)];

  const LINK = /\bhttps?:\/\/[^\s"'<>)\]}]+|\b(?:[a-z0-9-]+\.)+(?:com|io|ai|dev|app|co|net|org|sh|so|tools|cloud|xyz)\b(?:\/[^\s"'<>)\]}]*)?/gi;
  const links = (t) => all(t, LINK).filter((m) => t[m.index - 1] !== "@").map((m) => m[0].replace(/[.,;:!?]+$/, ""));

  // Any amount of money, unless the words next to it say that it is a balance or already spent, or it is zero.
  const MONEY = re(`(?:US|CA|AU)?[$€£¥₹] ?\\d[\\d,.]*\\d|(?:US|CA|AU)?[$€£¥₹] ?\\d|\\b(?:USD|EUR|GBP) ?\\d[\\d,.]*|(?:\\b\\d[\\d,.]*|\\b(?:${WORDS})(?:[- ](?:${WORDS}))*) ?(?:usd|eur|gbp|dollars?|euros?|pounds?|bucks|cents?|[€£¢])|"[^"]*(?:price|cost)[^"]*"\\s*:\\s*"?\\d[\\d.]*`, "gi");
  const prices = (t) => all(t, MONEY).filter((m) => {
    const before = t.slice(0, m.index), after = t.slice(m.index + m[0].length);
    return !/^[^1-9a-z]*$/i.test(m[0].replace(/usd|eur|gbp/i, "")) && !/\b(?:balance|spent|used|charged|you paid)\b[^.!?$€£]{0,20}(?:[$€£][\d.,]+ of [^.!?$€£]{0,10})?$/i.test(before) && !/^ (?:(?!and\b)\w+ ){0,3}(?:balance|left|remaining|spent|used)\b/i.test(after);
  }).map((m) => m[0]);

  // A sentence that says free use comes back, and a time in the same sentence.
  const MONTH = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*", UNIT = "(?:s|m|h|d|sec(?:ond)?s?|min(?:ute)?s?|hours?|hrs?|days?|weeks?|months?)";
  const TIME = re(`\\d{1,2}:\\d{2}|\\b\\d{1,2} ?[ap]\\.?m\\b|\\b(?:midnight|noon|tomorrow|tonight)\\b|\\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\\b|\\b(?:in|after|for|within|wait|another) (?:about |another |the next )?(?:\\d[\\d.]* ?|(?:an?|a few|${WORDS}) )${UNIT}\\b|\\d{4}-\\d{2}-\\d{2}|\\b${MONTH}\\.? \\d{1,2}\\b|\\b\\d{1,2} ${MONTH}\\b|\\b(?:\\d{1,2}(?:st|nd|rd|th)|first) (?:day )?(?:of|every|each)\\b|\\b(?:next|new|coming) (?:hour|day|week|month|billing)|\\b(?:start|end) of (?:the|each|every) `);
  // Any other time, date or length of time: it may be the answer, so we say that we are not sure.
  const WHEN = re(`${TIME.source}|(?:\\d ?|\\b(?:an?|few|${WORDS}) )${UNIT}\\b|\\b(?:next|new|each|every) (?:${UNIT}|cycle|period)\\b|\\b${MONTH}\\.? \\d|\\b\\d{1,2}(?:st|nd|rd|th)\\b|\\btoday\\b|\\b1[6-9]\\d{8}(?:\\d{3})?\\b`);
  const BACK = /\b(?:resets?|renews?|refresh(?:es)?|refills?|replenish(?:es|ed)?|restored?|returns?|again|back|regain|retry|wait|next|new|available|more|until|starts?)\b/i;
  const NEVER = /\bone[- ](?:time|off)\b|\b(?:not|n't|never) (?:reset|renew|refresh|refill|start again|come back)(?= *(?:[.!,;")]|$))/i;
  const reset = (t) => {
    const key = t.match(/"(?:retry_?-?after|resets?|next_reset|renews?)[^"]*"\s*:\s*"?\d[^",}\s]*/i); if (key) return { state: "yes", found: key[0] };
    const says = t.split(/(?<=[.!?;])\s+|\n|","/), yes = says.find((s) => NEVER.test(s) || (BACK.test(s) && TIME.test(s) && !/(?:not|n't|never) (?:reset|renew|refresh)/i.test(s)));
    if (yes) return { state: "yes", found: yes.trim() };
    return { state: WHEN.test(t) || says.some((s) => /(?<!not |n't |never )\b(?:resets?|renews?|refresh(?:es)?|refills?)\b/i.test(s)) ? "unsure" : "no" };
  };

  // "7 were not checked", "the rest was skipped", "5 of 12 rows were done", a list called not_looked_up. Anything else with a number or an item in it: we cannot tell.
  const ITEM = /\b(?:rows?|items?|results?|records?|files?|pages?|contacts?|leads?|emails?|names?|images?|documents?|urls?|domains?|compan(?:y|ies)|jobs?|entr(?:y|ies)|lines?|rest|remaining|others?|some|part(?:ly|ial)?|nothing|only|first|last|not)\b/i;
  const LEFT = [
    re(`(?:(?<![$€£\\d,.])\\b(?:\\d[\\d,]*|${WORDS})|\\b(?:rest|others?|remaining|these|those))(?: (?!not\\b)[a-z]+){0,3} (?:(?:was|were|is|are|have|has)(?: been| still)? (?:not(?! enough)|skipped|locked|left out|missing|waiting)|(?:was|were|are|have)n't|could(?: not|n't) be)\\b`),
    re(`\\b\\d[\\d,]* ?(?:(?:out )?of|/) ?(?:the |your )?\\d[\\d,]* [a-z]+ (?:was|were) (?:only )?[a-z]+(?:ed|un|ne|nt)\\b`),
    /\b(?:this|your) (?:search|request|query|call|job|export|lookup|file|report) (?:was|has|is)(?: been)? not(?: been)? \w+/i,
    /"(?:not_|un(?:processed|finished|checked)|remaining_(?:rows|items|results)|skipped|still_locked)\w*"\s*:\s*(?:\[\s*[^\]\s]|[1-9]|"[^"]+")/i,
  ];
  const left = (t) => {
    const m = LEFT.map((r) => t.match(r)).find(Boolean); if (m) return { state: "yes", found: m[0] };
    const rest = t.replace(LINK, " ").replace(MONEY, " ").replace(re(TIME.source, "gi"), " ").replace(/\b[45]\d\d\b/g, " ");
    return { state: ITEM.test(rest) || re(`\\d|\\b(?:${WORDS})\\b`).test(rest) ? "unsure" : "no" };
  };
  const list = (found) => (found.length ? { state: "yes", found: [...new Set(found)].slice(0, 5).join(", ") } : { state: "no" });

  function check(text) {
    const t = String(text).replace(/[’‘]/g, "'").replace(/\\n/g, " ").replace(/\\\//g, "/").replace(/[ \t]+/g, " ").trim();
    if (!t) return { empty: true };
    if (!/[a-z]{3}/i.test(t)) return { unread: true };
    const items = [
      { key: "left", name: "What is not done", ...left(t), ask: "Does your message name what is missing?", no: "We did not see it. Give the number, and name the items.", unsure: "Not sure. Look for yourself: does it say what was not done?" },
      { key: "price", name: "The price", ...list(prices(t)), ask: "Is this what the paid plan costs?", no: "We did not see one. Say what the paid plan costs, and for how long." },
      { key: "link", name: "A link to the plans", ...list(links(t)), ask: "Is this the page with your plans?", no: "We did not see one. Give the full address of the page with your plans." },
      { key: "reset", name: "When free use starts again", ...reset(t), ask: "Is the day, the time and the time zone clear?", no: "We did not see it. Say when free use starts again, or that it does not.", unsure: "Not sure. Look for yourself: does it say when free use starts again?" },
    ];
    const count = (s) => items.filter((i) => i.state === s).length, title = [["yes", "found"], ["no", "not found"], ["unsure", "not sure"]].filter(([s]) => count(s)).map(([s, w]) => `${count(s)} ${w}`).join(", ");
    return { items, title, draft: draft(t, items) };
  }

  // The pasted words stay as they are. What we did not see is added with blanks: we do not know the numbers and do not guess them.
  const ADD = {
    left: "[HOW MANY] of [HOW MANY] [ITEMS] were done. These were not: [LIST THEM].",
    reset: "The free plan covers [HOW MUCH] and starts again at [DATE, TIME AND TIME ZONE], so the rest can be done for free [BY WHEN].",
    price: "The paid plan covers [HOW MUCH]. It costs [PRICE] [PER MONTH, OR ONCE].",
    link: "Plans: [FULL LINK TO YOUR PLANS PAGE].",
  };
  function draft(t, items) {
    const gone = Object.keys(ADD).filter((k) => items.find((i) => i.key === k).state === "no");
    if (!gone.length) return;
    const own = /\b(?:owner|up to you|your choice|you decide)\b/i.test(t) ? [] : ["Paying is the account owner's choice."], add = [...gone.map((k) => ADD[k]), ...own].join(" ");
    return /^[[{]/.test(t) ? { json: true, text: add } : { text: `${t}${/[.!?]$/.test(t) ? "" : "."} ${add}` };
  }

  globalThis.limitCheck = check;
})();
