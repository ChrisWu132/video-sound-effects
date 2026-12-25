// The check on /guides/mcp-free-limit-message: does a "free limit reached" answer say the four things an agent has to pass on?
// It runs in the browser, by rules. Nothing that is pasted here is sent or stored. English only. Tests: test/limit-check.test.mjs
(() => {
  const WORK = "rows?|items?|results?|records?|files?|pages?|contacts?|leads?|emails?|address(?:es)?|names?|images?|documents?|urls?|sites?|domains?|companies|jobs?|entries|lines?";
  const DONE = "done|run|processed|checked|looked up|searched|scanned|included|shown|returned|sent|exported|generated|created|converted|completed|finished|unlocked|enriched|analy[sz]ed|translated|fetched";
  const CLOCK = "\\d{1,2}:\\d{2}|\\d{1,2} ?[ap]\\.?m\\b|midnight|noon|tomorrow|(?:in|after|over|for) (?:the next )?(?:\\d[\\d.]*|an?|one|two|three) ?(?:s|m|h|d|sec(?:ond)?s?|min(?:ute)?s?|hours?|days?|weeks?|months?)\\b|\\d{4}-\\d{2}-\\d{2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.? \\d{1,2}\\b|\\d{1,2} (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|\\b(?:on|next|every|each) (?:mon|tues|wednes|thurs|fri|satur|sun)day|\\b(?:the )?(?:1st|first)(?: day)? of|next (?:month|week|billing)";
  const WAIT = "\\bwait (?:for )?(?:another )?\\d[\\d.]* ?(?:s|m|h|d|sec|min|hour|day|week)[a-z]*\\b";
  const RESET = "resets?|renews?|refresh(?:es)?|replenish(?:es)?|starts? (?:again|over)|comes? back|regain|wait|next [a-z]+(?: is)? available|(?:try|run|use|come|check) (?:it |this )?(?:again|back)|retry|available again|free again|more (?:free )?(?:calls|requests|credits|searches|rows)|quota (?:is )?back";
  const N = "(?<![$€£¥₹\\d,.])(?:\\d[\\d,]*|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)";
  const re = (s, f = "i") => new RegExp(s, f);

  // Is something named that was not done? "5 of 12 rows", "7 were not checked", a list called not_looked_up. Used quota ("100 of 100 requests") is not that.
  const LEFT = [
    re(`(?:${N}|\\bthe (?:rest|others?|remaining|last)(?: \\d+)?|\\bthese|\\bthose|\\bsome|\\bremaining)(?: (?:of the|of them|more|other|remaining|${WORK}))*(?: \\d+)?(?: [a-z]+)? (?:(?:was|were|is|are|have|has)(?: been)?(?: still)? (?:not|skipped|locked|left out|missing|waiting)|weren't|aren't|wasn't|haven't|could not be|couldn't be|remain(?:s)? (?:un|to be)|still need)`),
    re(`\\b\\d[\\d,]* (?:more |other |remaining )?(?:${WORK}) (?:left|remaining|skipped|missing|not (?:yet )?(?:${DONE}))\\b`),
    re(`\\b(?:did not|didn't|could not|couldn't|not|skipped|left out)(?: yet)? (?:${DONE.replace(/ed\b/g, "(?:ed)?")}|get to|skip)?(?: the)?(?: (?:other|remaining|last|rest of the))? ?\\d[\\d,]* (?:${WORK})\\b`),
    re(`\\b(?:this|your|the) (?:search|request|query|call|job|export|lookup|file|image|report|step|\\w+ step) (?:was|has|is)(?: been)? not(?: been)? (?:${DONE})`),
    /"(?:not_\w+|un(?:processed|finished|checked)\w*|remaining_(?:rows|items|results|records|files)|skipped\w*|still_locked|left_out)"\s*:\s*(?:\[\s*[^\]\s]|[1-9]|"[^"]+")/i,
  ];
  const PART = /\b(\d[\d,]*) ?(?:(?:out )?of (?:the |your )?|\/ ?)(\d[\d,]*)\b([^.!?\n]{0,30})/gi, num = (s) => +s.replace(/,/g, "");
  const left = (t) => {
    for (const r of LEFT) { const m = t.match(r); if (m) return m[0]; }
    for (const m of t.matchAll(PART)) {
      const some = num(m[1]) > 0 && num(m[1]) < num(m[2]), quota = /\b(?:used|using|consumed|spent|at)\s*:?\s*(?:up )?$/i.test(t.slice(0, m.index)) || /^\s*(?:free|daily|monthly|requests|calls|credits|queries|tokens|messages|units|quota)\b/i.test(m[3]);
      if (some && (!quota || re(`^ [a-z]+ (?:was|were) (?:${DONE})\\b`).test(m[3]))) return m[0].trim();
    }
  };

  // An amount of money that is a price: not a balance, not free credit, not zero.
  const MONEY = /(?<="price_(?:usd|eur|gbp)"\s*:\s*"?)\d+(?:\.\d+)?|\b(?:USD|EUR|GBP) ?\d[\d,]*(?:\.\d+)?|(?:US|CA|AU)?[$€£¥₹]\s?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)? ?(?:usd|eur|gbp|dollars?|euros?|pounds?|cents?|¢)/gi;
  const price = (t) => {
    for (const m of t.matchAll(MONEY)) {
      const before = t.slice(Math.max(0, m.index - 45), m.index), after = t.slice(m.index + m[0].length, m.index + m[0].length + 45);
      if (!/[1-9]/.test(m[0])) continue;
      if (/"price_\w+"\s*:\s*"?$/i.test(before)) return m[0];
      if (/^\s*(?:(?:in|of|worth of) )?(?:free |trial |monthly |your |promo )*(?:credits?|balance|usage|left|remaining|limit|cap|budget|spend)\b/i.test(after)) continue;
      if (/\b(?:balance|credits?|spent|used|usage|budget|spend(?:ing)?(?: limit)?|cap|limit)(?: (?:is|of|was|at))*\s*:?\s*$/i.test(before) || /^\s*of (?:your )?(?:US)?[$€£]/i.test(after) || /[$€£]\s?[\d.,]+ of (?:your )?$/i.test(before)) continue;
      if (/^\s*(?:\/|per\b|an?\b|each\b|every\b|weekly|monthly|yearly|annually|one[- ]time|once|flat)/i.test(after) || /\b(?:costs?|price[ds]?|pay(?:ing)?|plans?|pro|plus|premium|team|starter|upgrade|buy|from|only|just|for|at)\b[^.!?\n]{0,30}$/i.test(before) || /"[^"]*(?:price|cost)[^"]*"\s*:\s*"?$/i.test(before)) return m[0] + (after.match(/^\s*(?:\/|per |an? |each |every )\s?\w+/i)?.[0] || "");
    }
  };

  // Every address in the text, and whether its name says that plans or payment are there.
  const LINK = /\bhttps?:\/\/[^\s"'<>)\]}]+|\b(?:[a-z0-9-]+\.)+(?:com|io|ai|dev|app|co|net|org|sh|so|tools|cloud|xyz)(?:\/[^\s"'<>)\]}]*)?/gi;
  const PLAN = /^(?:pricing|prices?|plans?|billing|upgrade|checkout|subscribe|subscriptions?|buy|purchase|pay|payments?|topup|credits)$/;
  const links = (t) => [...t.matchAll(LINK)].filter((m) => t[m.index - 1] !== "@").map((m) => m[0].replace(/[.,;:!?]+$/, ""));
  const plans = (u) => { const [host, ...path] = u.replace(/^https?:\/\//i, "").toLowerCase().split(/[/?#]/); return !/^(?:docs?|help|support|status)\./.test(host) && [...host.split("."), ...path.flatMap((p) => p.split(/[^a-z]+/))].some((w) => PLAN.test(w)); };

  const reset = (t) => (t.match(re(WAIT)) || t.match(re(`(?:${RESET})\\b[^!?\\n]{0,60}?(?:${CLOCK})`)) || t.match(re(`(?:${CLOCK})[^.!?\\n]{0,50}(?:${RESET})\\b`)) || t.match(/"?(?:retry[-_ ]?after\w*|resets?(?:_?(?:at|in|on)\w*)?|next_reset)"?\s*[:=]\s*"?\d[^",}\s]*/i) || t.match(/\b(?:one[- ]time (?:trial|limit|allowance|free)|(?:does not|doesn't|do not|don't|never|will not|won't) (?:reset|renew|start again|come back))\b/i))?.[0];

  function check(text) {
    const t = String(text).replace(/[’‘]/g, "'").replace(/\\n/g, " ").replace(/\\\//g, "/").replace(/[ \t]+/g, " ").trim();
    if (!t) return { empty: true };
    if (!/[a-z]{3}/i.test(t)) return { unread: true };
    const all = links(t), link = all.find(plans), when = reset(t), cost = price(t), rest = left(t);
    const items = [
      { key: "left", name: "What is not done", ok: !!rest, found: rest, tell: "We did not see it. Give the number, and name the items." },
      { key: "price", name: "The price", ok: !!cost, found: cost, tell: /[$€£¥₹]\s?\d/.test(t) ? "There is an amount, but it does not read like a price. Say what the paid plan costs, and for how long." : "We did not see one. Say what the paid plan costs, and for how long." },
      { key: "link", name: "A link to the plans", ok: !!link, found: link, tell: all.length ? `There is a link, but its address does not look like a page with plans: ${all[0].slice(0, 80)}. If it is one, ignore this.` : "We did not see one. Give the full address of the page with your plans." },
      { key: "reset", name: "When free use starts again", ok: !!when, found: when, tell: re(`(?:${RESET})\\b`).test(t) ? "It hints that free use comes back, but not when. Give a time and a time zone." : "We did not see it. Say when free use starts again, or that it does not." },
    ];
    return { items, missing: items.filter((i) => !i.ok).length, draft: draft(t, items) };
  }

  // The pasted words stay as they are. What is missing is added with blanks: we do not know the numbers and do not guess them.
  const ADD = {
    left: "[HOW MANY] of [HOW MANY] [ITEMS] were done. These were not: [LIST THEM].",
    reset: "The free plan covers [HOW MUCH] and starts again at [DATE, TIME AND TIME ZONE], so the rest can be done for free [BY WHEN].",
    price: "The paid plan covers [HOW MUCH]. It costs [PRICE] [PER MONTH, OR ONCE].",
    link: "Plans: [FULL LINK TO YOUR PLANS PAGE].",
  };
  function draft(t, items) {
    const gone = ["left", "reset", "price", "link"].filter((k) => !items.find((i) => i.key === k).ok);
    if (!gone.length) return;
    const own = /\b(?:owner|up to you|your choice|you decide)\b/i.test(t) ? [] : ["Paying is the account owner's choice."], add = [...gone.map((k) => ADD[k]), ...own].join(" ");
    return /^[[{]/.test(t) ? { json: true, text: add } : { text: `${t}${/[.!?]$/.test(t) ? "" : "."} ${add}` };
  }

  globalThis.limitCheck = check;
})();
