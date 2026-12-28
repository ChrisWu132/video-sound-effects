// Store listing checks. Runs in the browser, nothing is sent anywhere.
// Limits read on December 27, 2026 from Apple's and Google's own help pages (links on check.html).
(() => {
  const len = s => Array.from(s).length
  const bytes = s => new TextEncoder().encode(s).length
  const words = s => s.toLowerCase().replace(/['’]/g, "").match(/[\p{L}\p{M}\p{N}]+/gu) || []
  const plural = w => /(s|x|z|ch|sh|o)$/.test(w) ? w + "es" : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + "ies" : w + "s"
  // The same word in the set, counting singular and plural as one.
  const find = (w, set) => set.has(w) ? w : w.length > 2 && [...set].find(f => f.length > 2 && (plural(f) === w || plural(w) === f || f + "s" === w || w + "s" === f))
  const list = a => [...new Set(a)].map(w => `"${w}"`).join(", ")
  const FILLER = new Set(["a", "an", "and", "the", "to", "of", "for", "with", "in", "on"])
  const NOCOMMA = /\s*[,，]\s*/

  function apple({ name = "", subtitle = "", keywords = "", category = "" }) {
    const issues = [], add = (field, level, text) => issues.push({ field, level, text })
    const count = { name: len(name), subtitle: len(subtitle), keywords: bytes(keywords), keywordChars: len(keywords) }
    if (count.name > 30) add("name", "over", `The name is ${count.name} characters. The limit is 30.`)
    if (count.name === 1) add("name", "over", "The name needs at least 2 characters.")
    if (count.subtitle > 30) add("subtitle", "over", `The subtitle is ${count.subtitle} characters. The limit is 30.`)
    if (count.keywords > 100) add("keywords", "over", `The keyword field is ${count.keywords} bytes. The limit is 100.` +
      (count.keywordChars <= 100 ? ` It is ${count.keywordChars} characters, but some of them take more than one byte.` : ""))

    const inName = new Set(words(name)), inSub = new Set(words(subtitle))
    const twice = [...inSub].filter(w => !FILLER.has(w) && find(w, inName))
    if (twice.length) add("subtitle", "waste", `The subtitle repeats the name: ${list(twice)}. Use that room for a new word.`)

    const terms = keywords.split(/[,，]/).map(t => t.trim()).filter(Boolean)
    const spaces = (keywords.match(/\s+(?=[,，])|(?<=[,，])\s+|^\s+|\s+$/g) || []).join("").length
    if (spaces) add("keywords", "waste", `${spaces} space${spaces > 1 ? "s" : ""} next to commas or at the ends. Apple says to leave them out.`)
    if (/，/.test(keywords)) add("keywords", "waste", "A full-width comma takes 3 bytes. Use the plain comma.")
    if (/(^|[,，])\s*(?=[,，])|[,，]\s*$/.test(keywords)) add("keywords", "waste", "There is an empty spot between commas or at the end.")
    const short = terms.filter(t => len(t) <= 2)
    if (short.length) add("keywords", "check", `Apple says each keyword must be longer than two characters: ${list(short)}.`)
    const marks = keywords.match(/[#@]/g)
    if (marks) add("keywords", "check", "Apple says # and @ add nothing in search unless they are part of your brand.")

    const categoryWords = new Set(words(category).filter(w => !FILLER.has(w)))
    const listed = new Set([...inName, ...inSub]), seen = new Set(), kept = []
    const repeated = [], covered = [], generic = [], filler = []
    for (const term of terms) {
      let fresh = 0
      const mine = words(term)
      for (const w of mine) {
        if (w === "app" || w === "apps" || find(w, categoryWords)) generic.push(w)
        else if (FILLER.has(w)) filler.push(w)
        else if (find(w, listed)) covered.push(w)
        else if (find(w, seen)) repeated.push(w)
        else { fresh++; seen.add(w) }
      }
      // A term with no word at all (symbols only) is left for the owner to judge.
      if (fresh || !mine.length) kept.push(term)
    }
    if (covered.length) add("keywords", "waste", `Already in your name or subtitle: ${list(covered)}. Apple says not to repeat them.`)
    if (repeated.length) add("keywords", "waste", `Used twice in the keyword field, counting singular and plural as one: ${list(repeated)}.`)
    if (generic.length) add("keywords", "waste", `Apple says to leave out "app" and category names: ${list(generic)}.`)
    if (filler.length) add("keywords", "waste", `Filler words add nothing: ${list(filler)}.`)

    const cleaned = kept.join(",")
    return { count, issues, cleaned, cleanedBytes: bytes(cleaned) }
  }

  const CLAIMS = /#\s?1(?!\d)|\bno\.\s?1\b|\b(best|top|free|new|sale|popular|discount|cashback)\b|\d+\s?% off|\beditor[’']?s choice\b|\bapp of the year\b/iu
  const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}️/u

  function play({ title = "", short = "", full = "" }) {
    const issues = [], add = (field, level, text) => issues.push({ field, level, text })
    const count = { title: len(title), short: len(short), full: len(full) }
    for (const [field, label, max] of [["title", "title", 30], ["short", "short description", 80], ["full", "full description", 4000]])
      if (count[field] > max) add(field, "over", `The ${label} is ${count[field]} characters. The limit is ${max}.`)
    if (EMOJI.test(title)) add("title", "check", "Google does not allow emoji in the title.")
    if (/([!?*$#~_=+★☆•|^<>.-])\1/u.test(title) || /[★☆✓✔♥]/u.test(title)) add("title", "check", "Google does not allow repeated or decorative symbols in the title.")
    const caps = title.match(/(?<![\p{L}])\p{Lu}{4,}(?![\p{L}])/gu)
    if (caps) add("title", "check", `ALL CAPS is only allowed if it is your brand name: ${list(caps)}.`)
    const claim = title.match(CLAIMS)
    if (claim) add("title", "check", `"${claim[0]}" can read as a ranking, price or promotion claim, which Google does not allow in the title.`)
    for (const [field, label, text] of [["title", "title", title], ["short", "short description", short]]) {
      const w = words(text).filter(x => !FILLER.has(x)), dup = w.filter((x, i) => w.indexOf(x) !== i)
      if (dup.length) add(field, "check", `The ${label} repeats ${list(dup)}.`)
    }
    const tally = {}
    for (const w of words(full)) if (len(w) > 2 && !/^(and|the|for|you|your|with|our|are|can|that|this|from|all)$/.test(w)) tally[w] = (tally[w] || 0) + 1
    const often = Object.entries(tally).filter(([, n]) => n >= 5).sort((a, b) => b[1] - a[1]).slice(0, 6)
    if (often.length) add("full", "check", `Most repeated in the full description: ${often.map(([w, n]) => `"${w}" ${n} times`).join(", ")}. Google warns against repeating keywords and gives no number.`)
    return { count, issues }
  }

  globalThis.StoreCheck = { apple, play }
})()
