// The free listing check, shared by /get-listed and /agent-check. The server side is /agent-check/places.
(() => {
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const query = new URLSearchParams(location.search), us = query.get("us") === "1", from = (query.get("from") || "").replace(/[^a-z-]/g, "").slice(0, 20);
  const PAY = "https://buy.stripe.com/00w00b45ZegqfYO1qkbZe08", word = { live: "There", missing: "Not there", unknown: "We cannot tell" };
  const ask = async (url, site) => {
    let r; try { r = await fetch("/agent-check/places" + (us ? "?us=1" : ""), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url, ...(site && { site }) }) }); } catch { throw new Error("No connection. Try again."); }
    const j = await r.json().catch(() => ({ error: "The check did not answer. Try again in a minute." })); if (j.error) throw new Error(j.error); return j;
  };
  // One word about how far the visitor got, never the address. Counted in src/usage.js.
  const step = (word) => navigator.sendBeacon("/step" + (us ? "?us=1" : ""), `${location.pathname} ${word}`);
  const count = (r) => `In ${r.live} of 7, not in ${r.missing}` + (r.unknown ? `, ${r.unknown} we cannot tell` : "");
  // Every place with its link, and one next step that fits the result.
  const full = (box, url, r) => {
    const list = el("ul", "places");
    for (const p of [...r.places].sort((a, b) => ["live", "missing", "unknown"].indexOf(a.state) - ["live", "missing", "unknown"].indexOf(b.state))) {
      const li = el("li"), a = el("a", "", p.place); a.href = p.link; a.target = "_blank"; a.rel = "noopener noreferrer"; li.append(a, el("b", p.state, word[p.state])); if (p.note) li.append(el("span", "", p.note)); list.append(li);
    }
    box.replaceChildren(el("p", "small", r.checked), el("h2", "", count(r)), list);
    if (r.need_link) {
      const form = el("form", "ask"), label = el("label", "", "Add your GitHub repository or website for a closer look"), row = el("div"), input = el("input"), b = el("button", "btn quiet", "Look again");
      input.placeholder = "https://github.com/you/your-tool"; input.maxLength = 300; input.required = true; input.id = "site"; label.htmlFor = "site"; row.append(input, b); form.append(label, row); box.append(form);
      form.onsubmit = async (e) => { e.preventDefault(); b.disabled = true; try { full(box, url, await ask(url, input.value.trim())); } catch (x) { label.textContent = x.message; b.disabled = false; } };
    }
    const end = el("div", "lock"), say = (t) => end.append(el("p", "", t));
    const pay = (where, small) => { const a = el("a", "btn", "Get listed for $99"); a.href = `${PAY}?client_reference_id=get-listed-${where}${from && "-" + from}${us ? "-us" : ""}`; end.append(a, el("p", "small", small)); step("offer"); };
    // Without a GitHub link some places stay unknown, so a server that is in none of them would never reach three. We look at those by hand.
    const open = r.places.filter((p) => p.state === "unknown" && !/sign-in|blocks automated/.test(p.note)).length;
    if (r.answers === "no") { say("We could not connect to this address. The lists test it too, so fix that first. Most servers end in /mcp."); step("down"); }
    else if (r.missing >= 3) {
      say(`We can take care of the ${r.missing} it is not in, and prepare the Claude directory for you.`);
      pay("result", "One payment. Already sent an entry that is still waiting? We cannot see that, so leave it out of the count");
    } else if (r.places.some((p) => /did not answer/.test(p.note || ""))) { say("Some places did not answer, so this is not the whole picture. Try again in a few minutes."); step("unsure"); }
    else if (r.need_link && r.missing + open >= 3) {
      say(`It is not in ${r.missing}, and for ${open} more we need your GitHub repository, above. No public repository? We look at those ${open} by hand after you order.`);
      pay("unsure", "One payment. All of it back if fewer than 3 places are left that we can add you to");
    } else { say(r.need_link ? "Add your GitHub repository above for the full picture. From what we can see, there is too little missing for our $99 service." : r.missing ? `It is missing from ${r.missing === 1 ? "only 1 place" : `only ${r.missing} places`} that we can see. That is too little for our $99 service. The links above lead to the rules, and an entry takes you a few minutes.` : "Nothing is missing that we can see, so there is nothing to buy."); step("nothing"); }
    box.append(end);
  };
  window.listed = { ask, full, count, us, step };
})();
