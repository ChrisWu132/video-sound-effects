// Everything Anvol Works offers: the home page, /products (All products) and llms.txt are written from this list by build-pages.mjs, so they cannot say different things.
// Something new for people who build with AI goes on the home page (groups, free or soon). Anything else goes only in others, which is /products and llms.txt.
// No price is typed here. pay names the payment link in prices.json (npm run page asks Stripe first), and a thing on sale here without one stops the build.
// fill: pages of kits/buy-pages where you fill the thing in and take it for free, [words, the name under /kits/for/].
// quiet: not on the home page, only on /products and in llms.txt.
// To add or change something: edit it here, `npm run page`, deploy. Pictures are in public/shop: <pic>.webp 1040x780 and <pic>-s.webp 224x168, both real screenshots.
import { readFileSync } from "node:fs";

const prices = JSON.parse(readFileSync("prices.json", "utf8")), HOST = "https://anvolworks.com";
/** Dollars, or null while it cannot be bought. */
export const price = (name) => { if (!(name in prices)) throw new Error(`prices.json does not ask for "${name}"`); return prices[name]; };
const $ = (name) => { const p = price(name); if (p === null) throw new Error(`"${name}" is not on sale in Stripe, but shop.mjs says it is`); return `$${p}`; };
// A product that moved to its own address: one line here and every link in llms.txt and on /products follows.
const MOVED = {
  "/film-shop-leads": "https://film.anvolworks.com", "/ttb-reports": "https://ttb.anvolworks.com", "/daily-spanish-email": "https://spanish.anvolworks.com",
  "/zip-boundaries": "https://zip.anvolworks.com", "/pausable": "https://pausable.anvolworks.com", "/letters": "https://letters.anvolworks.com", "/used-car-check": "https://cars.anvolworks.com",
  "/love-page": "https://love.anvolworks.com", "/photo-album": "https://album.anvolworks.com", "/party-quiz": "https://party.anvolworks.com",
};
/** The full address of a page of ours. */
export const at = (path) => { const from = Object.keys(MOVED).find((k) => path === k || path.startsWith(k + "/")); return from ? MOVED[from] + path.slice(from.length) : HOST + path; };
const link = (path, text) => `[${text}](${at(path)})`;

export const groups = [
  { title: "For your app or website", items: [
    { want: "Add onboarding and a paywall to an Expo app", quiet: true, name: "App Screens", href: "/screens", pic: "app-screens", alt: "Four of the screens: a sleep tracker, a photo app, a running plan and city tickets", pay: "Onboarding and paywall screens for Expo", free: "2 screens are free",
      what: "Eight finished screens as source code, and the file that connects the paywalls to RevenueCat",
      more: `Buy at ${HOST}/kits/app-screens. The two free ones, guide and code in one text: ${link("/screens/free/PressedPlant.txt", "Pressed Plant onboarding")} and ${link("/screens/free/LimitReached.txt", "Limit Reached paywall")}. Guides: ${link("/screens/guides/trial-more-prominent-than-price", "Apple says the free trial is shown more clearly than the price")}, ${link("/screens/guides/terms-link-missing", "Apple says the Terms of Use link is missing")}` },
    { want: "Let visitors click through your product", name: "Click Demo", href: "/kits/click-demo/", pic: "click-demo", alt: "A demo of an invoice app, waiting for the visitor to press a field", pay: "Interactive product demo", free: "The player is free",
      what: "A demo on your own page that plays by itself until someone takes over. The paid part also turns it into an MP4 or GIF" },
    { want: "Turn a spreadsheet into a directory site", name: "Directory Site", href: "/kits/directory-site/", pic: "directory-site", alt: "A directory of bike shops with featured shops at the top", pay: "Directory website from a spreadsheet", free: "The site is free",
      what: "Search, categories and a page for every entry, as plain files. The paid part sells featured spots through your own Stripe link",
      fill: [["Google Sheet to website", "google-sheet-to-website"]] },
    { want: "Build a website for a local shop", name: "Local Shop Pages", href: "/kits/local-shop-pages/", pic: "local-shop-pages", alt: "The plumber's page: a large phone number and a line that says when the shop opens", pay: "Website templates for local shops", free: "The plumber is free",
      what: "Pages for a plumber, a dentist and a restaurant. Phone, hours and holidays sit in one file",
      fill: [["Handyman website", "handyman-website-template"], ["Garage door website", "garage-door-website-template"], ["Towing website", "towing-website-template"], ["Food truck website", "food-truck-website-template"]] },
    { want: "Collect and show testimonials", name: "Review Wall", href: "/kits/review-wall/", pic: "review-wall", alt: "A form where a customer writes, next to a wall of testimonials", pay: "Testimonial wall", free: "The wall is free",
      what: "Customers write on your page, it arrives in your own email, and nothing goes up until you put it there" },
    { want: "Add upload, booking or sorting to React", name: "Solid Parts", href: "/kits/solid-parts/", pic: "solid-parts", alt: "An upload that waits at 46% while the connection is cut", pay: "Resumable upload, date booking", free: "4 of 6 parts are free",
      what: "Six React parts, tested against cut connections and double clicks. The paid two come with their server code" },
    { want: "Add a form that keeps what people typed", name: "Multi-step Forms", href: "/kits/step-forms/", pic: "step-forms", alt: "The first step of a quote form", pay: "Multi-step forms", free: "2 of 4 forms are free",
      what: "Quote, booking, upload and contact forms in plain HTML and React. After a reload the answers are still there",
      fill: [["Multi-step form for Squarespace", "squarespace-multi-step-form"]] },
    { want: "Take all of these, and every kit to come", name: "Every kit", href: "/kits", pic: "kits", alt: "Six of the kits side by side", pay: "Every kit, now and later", free: "", pass: true,
      what: "One payment for every kit we have and each one we add later",
      more: `Any agent can search and install the kits. MCP: ${HOST}/kits/mcp` },
  ] },
  { title: "For your MCP server", items: [
    { want: "Find out why AI agents skip your tool", name: "Agent Check", href: "/agent-check", pic: "agent-check", alt: "A free first look: 7 problems found in a demo server", pay: "Full report: your MCP server", free: "The first look is free",
      what: `The report lists every problem with its fix, and new text for your tools. 18 real agent runs cost ${$("Agent check: does AI pick your tool?")}, and we fix it for you for ${$("Agent call optimization: fix and list")}`,
      more: `MCP for the free look: ${HOST}/agent-check/mcp. ${link("/agent-call-optimization", "Agent call optimization")} explains the four points where an agent loses your tool, with a free test for each` },
    { want: "Get your server into the directories", name: "Get Listed", href: "/get-listed", pic: "get-listed", alt: "A free check: listed in 2 of 7 places", pay: "Get listed: one MCP server", free: "The check is free",
      what: "See which of 7 places list your server. If three or more do not, we write the entries and submit them",
      more: "The Claude directory and mcpservers.org cannot be read from outside, so the check links to them" },
  ] },
  { title: "For your game or video", items: [
    { want: "Put your web game online with a top 10", name: "Game Link", href: "/game-link", pic: "game-link", alt: "Frog Hop, a web game opened from its link", pay: "Game Link: keep one game for a year", unit: "a year", free: "7 days are free",
      what: "Friends open the link and play, without an account. One payment keeps a game online for a year and does not renew",
      more: `One HTML file or a folder, up to 10 MB. MCP: ${HOST}/game-link/mcp` },
    { want: "Give your game its sounds", name: "Game Sounds", href: "/games/", pic: "games", alt: "A small jump game that plays each sound", pay: "Game Sounds Pack", free: "997 sounds are free",
      what: "Say what happens in the game and your agent fetches the sounds. Paid once, the full library adds real recordings",
      more: `The free ones are CC0. MCP: ${HOST}/games/mcp` },
    { want: "Hear music on your video, then pick it", name: "Sound Check", href: "/sound-check", pic: "sound-check", alt: "A product demo with music cut to its length, and the list of pieces to try", pay: "Sound Check", free: "Listening is free",
      what: "Open your finished video and 39 pieces of music play on it, each cut to its length. The video stays on your computer. One payment saves this one and every later one",
      more: "The music is CC0, also for ads, no credit needed" },
    { want: "Give your scene real 3D models", name: "3D Models", href: "/3d-models/", pic: "3d-models", alt: "An armchair, a leather sofa and a carved coffee table, all 3D models", free: "No account needed",
      what: "Your agent gets textured furniture, plants and props for a three.js, Godot or Blender scene",
      more: `CC0. MCP: ${HOST}/3d-models/mcp` },
    { want: "Put sound on a silent video", name: "Video Sounds", href: "#video-sounds", pic: "video", alt: "The last frame of a launch video: Hear it land", free: "No account needed",
      what: "One command finds the cuts, clicks and typing in a video and lands a sound on each. All of it is free" },
  ] },
];

const also = (name, what) => { const p = price(name); return p === null ? "" : `, $${p} once ${what}`; }; // the price shows up by itself once there is a payment link
// Not open yet, but it can be paid already. Each has a last day in its folder, kits/pages/<name>/product.json; after it, change the line here.
const PRE = { TTB: "Pre-order: three TTB reports", class: "Pre-order: class sign-up", Spanish: "Pre-order: 30 Spanish letters" }, pre = (name) => `Pre-order ${$(PRE[name])}`;
const quiz = ["Party Quiz: one wedding", "Party Quiz"].map(price).every((p) => p !== null) && ["Party Quiz: one wedding", "Party Quiz"].map(price); // two prices, both or neither
const or = (name) => { const p = price(name); return p === null ? "Free" : `Free, or $${p} once`; };
// The rest of the home page: also for people who build with AI, but free or not open yet.
export const free = [
  { name: "AI Picks", href: "/ai-picks/", cost: "Free", what: "Look up which product Claude Code, Codex or ChatGPT picked first for a job, how many times, and what it said. 40 kinds of jobs, tested by us", more: `Small tests from December 2026, not market share. MCP: ${HOST}/ai-picks/mcp` },
  { name: "Agent Board", href: "/kits/agent-board/", cost: "Free", what: "One screen on your computer that shows which Claude Code session is waiting for you" },
];
export const soon = [
  { name: "Exact Edits", href: "/edit-elementor-with-claude", cost: "Not open yet", what: "Claude changes one headline, photo or link on a WordPress page, and your client says yes on a phone", more: "Works with Elementor, for its classic pages (V3). Planned: the first website free, then $9 a month for each one after it (2 websites $9, 3 websites $18, 5 websites $36). No opening date yet." },
];
// Not on the home page, because who needs these is not building something with AI at that moment. They stand on /products and in llms.txt, by who they are for.
// short: the line on /products, where what is too long for one.
export const others = [
  { title: "For after it is built: publishing and finding customers", items: [
    { name: "Find Buyers", href: "/find/", cost: "Free", what: "See who is asking for a product like yours on Hacker News, Bluesky and Lemmy", more: `MCP: ${HOST}/find/mcp` },
    { name: "App name check", href: "/app-words/check", cost: "Free", what: "See if your app's name, subtitle and keywords fit the App Store and Google Play, and which words you repeat", more: `Runs in the browser. Guides: ${link("/app-words/guides/app-store-keyword-field", "the App Store keyword field")}, ${link("/app-words/guides/app-name-and-subtitle", "a name and subtitle within 30 characters")}` },
    { name: "Closed test tracker", href: "/closed-testing", cost: or("Paid testers for a closed test"), what: "Enter when each tester joined your Google Play closed test and see the first day you can apply for production. Short of 12? We order 14 paid testers for you", more: `Runs in the browser. Guides: ${link("/closed-testing/guides/testers-currently-opted-in", "0 testers currently opted in")}, ${link("/closed-testing/guides/more-testing-required", "more testing required")}, ${link("/closed-testing/guides/production-access-questions", "the production access questions")}` },
    { name: "Long video to shorts", href: "https://github.com/ChrisWu132/long-video-to-shorts", cost: "Free", what: "A skill that cuts captioned vertical clips from a webinar or podcast on your computer", more: "Install: npx skills add ChrisWu132/long-video-to-shorts" },
  ] },
  { title: "For running a business or a class", items: [
    { name: "ZIP code map", href: "/zip-boundaries", cost: or("ZIP code map"), short: "Paste a list of ZIP codes and see the boundary of each one", what: `Paste a list of ZIP codes, see the boundary of each one and take them into Google My Maps. Up to 100 ZIP codes${also("ZIP code map", "for any number, all file formats and saved maps")}` },
    { name: "Pages to fill in", href: "/kits", cost: "Free", what: "Type your own words, see the page or form change, and take it with you", fill: groups.flatMap((g) => g.items.flatMap((i) => i.fill || [])) },
    { name: "Pausable", href: "/pausable", cost: "Free", what: "A countdown on a Google Slides slide that you can pause while you present", more: "For Microsoft Edge. It is not in the Edge Add-ons store yet" },
    { name: "Film shop leads", href: "/film-shop-leads", cost: "$3,500 once", short: "For film and coating shops: each quote request comes to your phone with a reply drafted", what: "For paint protection film and ceramic coating shops: every quote request comes to your phone with a reply drafted, and nothing goes out without you. Built for one shop at a time" },
    { name: "TTB reports", href: "/ttb-reports", cost: pre("TTB"), what: "For small distilleries: your notes for January 2027 turned into the three monthly TTB reports, filled in by February 10", more: "Paid once; if the forms are not there by February 10, 2027, all of it is paid back without asking. You check, sign and file. Not done for a real distillery yet. Two months of a made-up one, filled in, are on the page to look at" },
    { name: "Class sign-up", href: "/kits/class-signup/square-class-waitlist", cost: pre("class"), what: "Class sign-up with a spot limit, payment and a waitlist, put on your own website and tested for you", more: `Paid once, for the first month. It is not made yet; if it is not ready by February 15, 2027, all of it is paid back without asking. The page also shows how to run a class waitlist next to Square today, and which booking tools have one, from $9 a month. Also: ${link("/kits/class-signup/html-class-registration", "class registration with a spot limit on an HTML site")}` },
  ] },
  { title: "For a party or someone you love", items: [
    { name: "Love Page", href: "/love-page", cost: or("Love Page"), short: "A letter that opens on a phone like a real one, or a card that asks a yes or no question", what: `A letter that opens on a phone like a real one, with music if you like, or a card that asks a yes or no question and shows you the answer. The link to a letter works for 30 days, the link to a card until February 28, 2027, or for 30 days if that is later${also("Love Page", "with no end date, up to 3 photos, an opening day and an address you choose")}`, more: `MCP: ${at("/love-page/mcp")}. On the page: ${link("/love-page/digital-love-letter-with-music", "a love letter with music")}, ${link("/love-page/will-you-be-my-valentine", "will you be my valentine, yes or no")}. One page for each occasion, with an example to open: ${link("/love-page/valentines-day-website", "Valentine's Day")}, ${link("/love-page/anniversary-website", "an anniversary")}, ${link("/love-page/birthday-website", "a birthday")}, ${link("/love-page/proposal-website", "a proposal")}, ${link("/love-page/will-you-be-my-girlfriend-website", "will you be my girlfriend")}, ${link("/love-page/long-distance-relationship-website", "long distance")}, ${link("/love-page/sorry-website", "an apology")}, ${link("/love-page/website-for-girlfriend", "for a girlfriend")}, ${link("/love-page/website-for-boyfriend", "for a boyfriend")}. Guides: ${link("/love-page/guides/anniversary-letter", "an anniversary letter")}, ${link("/love-page/guides/how-to-end-a-love-letter", "how to end a love letter")}` },
    { name: "Party photo album", href: "/photo-album", cost: "$29 pre-order", what: "One QR code for every guest's party photos: try the sample album, pre-order your own", more: "The album is not built yet and opens by March 1, 2027; if it does not, all $29 goes back without asking. Guests scan the code and add photos in the browser, without an app or an account, and the host downloads all of them at once. $29 for one event, paid once. The page also names four albums that are open today, two of them with a free part of 500 photos or more" },
    { name: "Party Quiz", href: "/party-quiz", cost: quiz ? `Free, or $${quiz[0]} once for a wedding or bridal shower, $${quiz[1]} once for any other party` : "Free", short: "A live quiz about the birthday person or the couple, played on phones", what: `A live quiz about the birthday person or the couple, played on phones. Up to 20 guests free${quiz ? ", up to 200 paid. The price of a wedding includes the couple's names and the day on the big screen and cards for the tables to print" : ""}`, more: `MCP: ${at("/party-quiz/mcp")}. Questions to use: ${link("/party-quiz/guides/how-well-do-you-know-the-bride", "about the bride")}, ${link("/party-quiz/guides/how-well-do-you-know-the-birthday-girl", "about the birthday girl or boy")}. One page for each occasion, with a sample to play: ${link("/party-quiz/retirement-party-quiz", "a retirement")}, ${link("/party-quiz/farewell-quiz-for-coworker", "a coworker who is leaving")}, ${link("/party-quiz/50th-birthday-quiz", "a 50th birthday")}, ${link("/party-quiz/50th-wedding-anniversary-quiz", "a wedding anniversary")}, ${link("/party-quiz/he-said-she-said", "he said, she said")}, ${link("/party-quiz/how-well-do-you-know-the-graduate", "a graduation")}, ${link("/party-quiz/family-reunion-quiz", "a family reunion")}` },
  ] },
  { title: "For everyday life", items: [
    { name: "Used car ad check", href: "/used-car-check", cost: "Free", what: "Paste a used car ad or a VIN and get three questions for the seller, what the car was built as, and the recalls for its model", more: `Runs in the browser with the US government's VIN and recall data. It has no title, accident or mileage records; it links to free places that do. Guides: ${link("/used-car-check/guides/what-to-ask-used-car-facebook-marketplace", "what to ask on Facebook Marketplace")}, ${link("/used-car-check/guides/total-loss-clean-title", "a total loss on Carfax with a clean title")}, ${link("/used-car-check/guides/exceeds-mechanical-limits-title", "exceeds mechanical limits and not actual mileage")}` },
    { name: "Anvol Letters", href: "/letters", cost: "Not open yet", what: "Pick a PDF and see every page and the price to print and mail it in the US", more: `Planned: from $3.50 for up to 12 pages, no account, also from Claude. The PDF is read in the browser and is not sent to us. Guides: ${link("/letters/guides/can-claude-mail-a-letter", "can Claude mail a letter, with prices of services that are open")}, ${link("/letters/guides/security-deposit-demand-letter", "security deposit demand letter")}, ${link("/letters/guides/capital-one-arbitration-opt-out-letter", "Capital One arbitration opt out letter to fill in and print, with the address and the last day")}, ${link("/letters/guides/pmi-removal-letter", "PMI removal letter to fill in, with an 80% check")}` },
    { name: "Daily Spanish letter", href: "/daily-spanish-email", cost: pre("Spanish"), what: "Read and hear a short Spanish letter now, and get the first 30 by email, one a day", more: "The first letter is free on the page, with sound and the meaning of each hard word, for about A2 to B1. The 30 by email are a pre-order, paid once; if they have not started by February 15, 2027, all of it is paid back without asking. Made with AI, not checked by a native speaker yet." },
  ] },
];

const home = groups.map((g) => ({ ...g, items: g.items.filter((i) => !i.quiet) })), all = home.flatMap((g) => g.items);
export const cost = (i) => i.pay ? $(i.pay) + (i.unit ? ` for ${i.unit}` : "") : "Free";
export const lowest = `$${Math.min(...all.filter((i) => i.pay).map((i) => price(i.pay)))}`, highest = $("Agent call optimization: fix and list");
export const separately = `$${groups[0].items.filter((i) => !i.pass).reduce((n, i) => n + price(i.pay), 0)}`;

const url = (i) => i.href.startsWith("http") ? i.href : i.href.startsWith("#") ? `${HOST}/${i.href}` : at(i.href), end = (s) => s && (/[.?!]$/.test(s) ? s : s + ".");
const row = (i) => `- [${i.name}](${url(i)}): ${end(i.what)} ${end(i.cost)}${i.more ? ` ${end(i.more)}` : ""}`;
const part = (g) => `## ${g.title}\n${g.items.map(row).join("\n")}`;
/** The part of llms.txt that says what there is and what it costs. */
export const text = () => `${groups.map((g) => `## ${g.title}\n${g.items.map((i) => `- [${i.name}](${url(i)}): ${i.want}. ${i.pay ? `${cost(i)}, once` : "Free"}${i.free ? ` (${i.free[0].toLowerCase() + i.free.slice(1)})` : i.pass ? ` (one by one they cost ${separately})` : ""}. ${end(i.what)}${i.fill ? ` Fill in on the page and take it, free: ${i.fill.map(([words, to]) => link("/kits/for/" + to, words)).join(", ")}.` : ""}${i.more ? ` ${end(i.more)}` : ""}`).join("\n")}`).join("\n\n")}

## More for people who build with AI
${free.map(row).join("\n")}

## For websites you make for clients, not open yet
${soon.map(row).join("\n")}

${part(others[0])}

# For other people
These have nothing to do with building software. All products on one page: ${HOST}/products

${others.slice(1).map(part).join("\n\n")}`;
/** What the home page says about itself to search engines. */
export const data = () => [{ "@context": "https://schema.org", "@type": "WebSite", name: "Anvol Works", url: `${HOST}/`, publisher: { "@type": "Organization", name: "Anvol, Inc.", url: "https://anvol.dev", email: "chris@anvol.dev" } },
  { "@context": "https://schema.org", "@type": "ItemList", name: "What Anvol Works offers", itemListElement: all.map((i, n) => ({ "@type": "ListItem", position: n + 1, item: { "@type": "Product", name: i.name, description: i.what, url: url(i), image: `${HOST}/shop/${i.pic}.webp`, brand: { "@type": "Brand", name: "Anvol Works" }, offers: { "@type": "Offer", price: i.pay ? price(i.pay) : 0, priceCurrency: "USD", availability: "https://schema.org/InStock", url: url(i) } } })) }];

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
/** The first screen: what do you want to do, what does it cost, what does it look like. */
export const board = () => { let n = 0, m = 0; return `<div class="shop"><div class="wants">
${home.map((g) => `<h2>${g.title}</h2>\n<ul>${g.items.map((i) => `<li><a href="${i.href}" data-n="${n++}"><img src="/shop/${i.pic}-s.webp" width="224" height="168" alt="" loading="lazy"><span class="want">${esc(i.want)}</span><span class="part">${i.free || (i.pass ? `${separately} one by one` : "")}</span><b>${i.pay ? `$${price(i.pay)}` : "Free"}</b></a></li>`).join("\n")}</ul>`).join("\n")}
</div>
<div class="peek">${all.map((i) => `<figure${m++ ? "" : ' class="on"'}><a href="${i.href}" tabindex="-1"><img src="/shop/${i.pic}.webp" width="1040" height="780" alt="${esc(i.alt)}"${m > 1 ? ' loading="lazy"' : ' fetchpriority="high"'}><span class="tag">${i.pay ? `$${price(i.pay)}` : "Free"}</span></a><figcaption><b>${i.name}</b> ${esc(i.what)}</figcaption></figure>`).join("\n")}</div></div>`; };
export const rest = () => `<section class="rest"><div><h2>Free to use</h2><dl>${free.map((i) => `<div><dt><a href="${i.href}">${i.name}</a></dt><dd>${esc(i.what)}</dd></div>`).join("")}</dl></div>
<div><h2>Not open yet</h2><dl>${soon.map((i) => `<div><dt><a href="${i.href}">${i.name}</a></dt><dd>${esc(i.what)}</dd></div>`).join("")}</dl></div></section>`;
/** The body of /products: one line for each thing, by who it is for. */
export const list = () => [...groups.map((g) => ({ title: g.title, items: g.items.map((i) => ({ ...i, fill: null, cost: i.pay ? `${cost(i)}${i.unit ? "" : " once"}` : "Free", short: i.want, note: i.free })) })),
  { title: "More for people who build with AI", items: free }, { title: "For websites you make for clients", items: soon }, ...others].map((g) => `<h2>${g.title}</h2>
<ul class="all">${g.items.map((i) => `<li><a href="${url(i).replace(HOST + "/", "/")}">${i.name}</a><span>${esc(i.short || i.what)}${i.fill ? `: ${i.fill.map(([words, to]) => `<a href="/kits/for/${to}">${words}</a>`).join(", ")}` : ""}</span><b>${i.cost}${i.note && i.cost !== "Free" ? `<small>${i.note}</small>` : ""}</b></li>`).join("\n")}</ul>`).join("\n");
