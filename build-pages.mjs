// Writes the page with every sound, the guides, the sitemap and llms.txt into public/. Run with `npm run page`.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { names, styles, takes } from "./src/library.js";

const HOST = "https://anvolworks.com", REPO = "https://github.com/ChrisWu132/video-sound-effects";
const words = (s) => s.replace(/_/g, " "), cap = (s) => s[0].toUpperCase() + s.slice(1), esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const pre = (s) => `<pre>${esc(s.trim())}</pre>`;

// [title words, when to use it, where to put it]
const ABOUT = {
  whoosh: ["Whoosh", "Something large moves: a full-screen transition, a panel sliding in, a camera push.", "The loudest part sits in the middle of the file, not at the start. Put that peak on the cut."],
  swipe: ["Swipe", "Something small moves fast: a card, a phone screen, a carousel. Lighter than a whoosh, so it can repeat.", "Start it almost with the movement. The peak comes early."],
  zoom: ["Zoom", "The camera punches in on a detail or a face.", "The peak belongs on the frame where the zoom is fastest."],
  riser: ["Riser", "Tension before a reveal. It tells people something is about to happen.", "It has to finish on the reveal, so start it early: about two seconds for the first take, just over one for the second. Follow it with a boom or a logo sound."],
  reverse: ["Reverse", "A short pull into a cut, like a cymbal played backwards. Use it when a riser is too long.", "It ends on the cut. Start it 0.7 to 0.9 seconds before."],
  boom: ["Boom", "A big reveal, a title card, the end of a riser.", "It hits on its first frame. One or two in a video is enough."],
  hit: ["Hit", "A hard cut, a word slamming onto the screen, a beat in a montage.", "Put it exactly on the frame where the picture changes."],
  drop: ["Drop", "The energy falls: a fall, a pause, a joke that lands flat, a move into a dark scene.", "Start it on the cut and leave the next second quiet."],
  pop: ["Pop", "Something small appears: a bubble, an icon, a list item, a sticker.", "One pop per item, on the frame it appears. Use the second take for every other item so it does not sound copied."],
  click: ["Click", "A cursor presses a button in a product demo or a screen recording.", "Put it on the press, not on the result. Give the result its own sound."],
  tick: ["Tick", "A counter moves, a dial turns, a step is ticked off.", "Short enough to repeat. Keep it quieter than everything else."],
  typing: ["Typing", "Text is being typed on screen: a prompt, a search, a terminal.", "Stop it with the last letter. Typing that carries on after the text is finished is the mistake people notice most."],
  ding: ["Ding", "One idea lands: a tip, a correct answer, a highlight.", "On the frame where the highlight appears."],
  notification: ["Notification", "A message or an alert arrives on a phone or a screen.", "On the frame the banner appears, before anyone reads it."],
  success: ["Success", "Something finished well: a payment went through, a file was exported, a sign-up worked.", "A fraction of a second after the click that caused it."],
  fail: ["Fail", "Something went wrong: an error message, a wrong answer, the \"before\" half of a comparison.", "On the frame where the error appears."],
  sparkle: ["Sparkle", "Something becomes clean, new or magical: a before and after, an AI result, a filter.", "Start it with the change and let the tail run into the next shot."],
  logo: ["Logo sting", "The last second of a video, when the name or logo appears.", "It starts when the logo settles. Leave time for the tail before the video ends."],
  cash: ["Cash register", "A price, a sale, money saved or earned.", "On the frame where the number appears."],
  shutter: ["Camera shutter", "A photo is taken, a screenshot, a freeze frame.", "On the freeze frame. A white flash for two frames makes it read at once."],
  glitch: ["Glitch", "A digital break: a broken signal, a distorted title, a tech cut.", "Under the distortion only. Stop when the picture is clean again."],
  scratch: ["Record scratch", "Everything stops: \"wait, what?\" It interrupts the music.", "Cut the music on the same frame."],
  page_turn: ["Page turn", "A page, a chapter, a new section of a tutorial.", "The peak is in the middle of the turn."],
  countdown: ["Countdown", "Three, two, one, go.", "The last, higher tone is the \"go\". It comes three seconds into the first take. The second take is short, one beep and then \"go\" after half a second."],
  coins: ["Coins", "Coins being picked up or dropped.", "On the frame of contact."],
  punch: ["Punch", "A comic hit or an impact between people.", "On contact, never on the wind-up."],
  glass_hit: ["Glass hit", "Glass being tapped or knocked.", "On contact."],
  footsteps: ["Footstep", "Someone walks. Each file is one step.", "One per step, when the foot lands. Switch between the takes."],
  door_close: ["Door close", "A door shuts, or a scene ends for good.", "The latch is the loud part. Put that on the frame where the door meets the frame."],
};
for (const n of names) if (!ABOUT[n]) throw new Error(`No page text for ${n}`);

const CSS = `:root{color-scheme:light;--bg:#f4f6f1;--ink:#2e3530;--soft:#5f6962;--line:#d5dcd2;--key:#2f6b4f}*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:760px;margin:0 auto;padding:36px 24px 80px}nav{font-size:15px}h1{font-size:clamp(28px,5vw,40px);line-height:1.14;letter-spacing:-.02em;margin:28px 0 14px;text-wrap:balance}
h2{font-size:21px;margin:42px 0 8px}p{margin:0 0 12px;max-width:64ch}.soft{color:var(--soft)}a{color:var(--key)}
pre{margin:12px 0 16px;padding:13px 16px;background:#e6ebe2;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.6 ui-monospace,Menlo,monospace}code{font:.9em ui-monospace,Menlo,monospace}
table{border-collapse:collapse;width:100%;font-size:15px;margin:12px 0}th,td{text-align:left;padding:8px 12px 8px 0;border-top:1px solid var(--line);vertical-align:top}.wide{overflow-x:auto}
.takes{display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:8px;margin:12px 0 0}.takes div{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;font-size:15px}.takes button{font:inherit;text-align:left;padding:8px 12px;min-height:44px;color:var(--ink);background:#fff;border:1px solid var(--line);border-radius:8px;cursor:pointer}.takes button:hover{border-color:var(--key)}.takes button.on{background:var(--key);color:#fff}.takes button:focus-visible{outline:2px solid var(--key);outline-offset:2px}.takes small{grid-column:1/3;color:var(--soft)}
.more{line-height:2}footer{margin-top:52px;color:var(--soft);font-size:15px}`;
const pages = [];
function page(path, title, description, body) {
  pages.push({ path, title, description });
  writeFileSync(`public${path}.html`, `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="/icon.png">
<link rel="canonical" href="${HOST}${path}">
<title>${esc(title)}</title>
<meta name="description" content="${description.replace(/"/g, "&quot;")}">
<style>${CSS}</style>
<main>
<nav><a href="/">Video sounds</a> · <a href="/games/">Game sounds</a> · <a href="/3d-models/">3D models</a> · <a href="${REPO}">GitHub</a></nav>
${body}
<footer>All sounds are CC0: free for commercial videos, no credit needed. No account. <a href="/privacy">Privacy</a> · <a href="https://glama.ai/mcp/connectors/io.github.ChrisWu132/video-sound-effects">On Glama</a></footer>
</main>
</html>
`);
}
mkdirSync("public/guides", { recursive: true });

const link = (n) => `<a href="/sounds-list#${n.replace(/_/g, "-")}">${ABOUT[n][0]}</a>`;
const DAY = "2026-12-22", SHOWN = "December 22, 2026";
const article = (title, description, path) => `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "Article", headline: title, description, datePublished: DAY, dateModified: DAY, author: { "@type": "Organization", name: "Anvol, Inc." }, mainEntityOfPage: HOST + path })}</script>`;
const by = `<p class="soft">By Anvol, Inc., who make this library. ${SHOWN}.</p>`;
const five = Object.keys(styles).filter((s) => s !== "recorded");
const span = (n) => { const h = five.flatMap((s) => takes(n, s)).map((t) => t.hit); return [Math.min(...h), Math.max(...h)]; };
const sec = (x) => x.toFixed(2);
const late = names.filter((n) => span(n)[1] >= 0.05 && five.every((s) => takes(n, s)[0]?.style === s)), count = names.reduce((k, n) => k + Object.keys(styles).reduce((m, s) => m + takes(n, s).filter((t) => t.style === s).length, 0), 0);
const peaks = `<div class="wide"><table><tr><th>Sound</th><th>Start it this many seconds before the cut</th></tr>${late.map((n) => { const [a, b] = span(n); return `<tr><td>${link(n)}</td><td>${sec(a)} to ${sec(b)}</td></tr>`; }).join("")}</table></div>`;

page("/sounds-list", `${count} free sound effects for video, with the peak of each file`, `Play and download ${count} CC0 sound effects for video: whoosh, pop, riser, boom, click, typing, logo and more, in matching styles. Every file lists its length and the moment it is loudest.`,
  `<h1>Free sound effects for video, with the peak of each one</h1>
<p>${count} MP3 files, ${names.length} kinds of sound. All CC0: use them in commercial videos without credit. Each file lists its length and its peak, the moment inside the file that should meet the cut.</p>
${by}
<p class="more">${names.map((n) => `<a href="#${n.replace(/_/g, "-")}">${ABOUT[n][0]}</a>`).join(" · ")}</p>
<h2>Sounds you have to start early</h2>
<p>Most sounds hit on their first frame. These land later, so start them before the cut. The range covers all five synthesized styles; the exact number is next to each file below.</p>
${peaks}
${names.map((n) => { const [title, use, place] = ABOUT[n]; return `<h2 id="${n.replace(/_/g, "-")}">${title}</h2>
<p>${use} ${place}</p>
<div class="takes">${Object.keys(styles).flatMap((s) => takes(n, s).filter((t) => t.style === s).map((t, i) => `<div><button data-src="/sounds/${t.file}">${cap(s)} ${i + 1}</button><a href="/sounds/${t.file}" download="${s}-${n}-${i + 1}.mp3" aria-label="Download ${s} ${title.toLowerCase()} ${i + 1}">MP3</a><small>${t.seconds} s, ${t.hit ? `peak at ${t.hit} s` : "hits at the start"}</small></div>`)).join("")}</div>`; }).join("\n")}
<h2>How they were made</h2>
<p>The clean, cinematic, playful, retro and warm styles are synthesized by <a href="${REPO}/blob/main/synth.py">a script in the repository</a>, with no samples and no AI model. The recorded style comes from <a href="https://kenney.nl">Kenney</a>, who is not affiliated with this project.</p>
<script>
const player = new Audio(); let on;
player.onended = () => on?.classList.remove("on");
document.addEventListener("click", (e) => { const b = e.target.closest("[data-src]"); if (!b) return; on?.classList.remove("on"); on = b; b.classList.add("on"); player.src = b.dataset.src; player.play(); });
</script>`);

// The same file twice: "Before" is the video muted, "After" is the finished one.
let styled = "";
const compare = (after, poster, label) => `<div class="ba">${styled}<div role="group" aria-label="Compare: ${label}"><button aria-pressed="false" value="1">Before</button><button aria-pressed="true" value="">After</button></div>
<video controls playsinline preload="metadata" poster="${poster}" src="${after}"></video>
<script>{const box = document.currentScript.parentElement, v = box.querySelector("video"), all = [...box.querySelectorAll("button")];
const show = (b) => all.forEach((x) => x.setAttribute("aria-pressed", !!x.value === b));
all.forEach((b) => b.onclick = () => { v.muted = !!b.value; v.currentTime = 0; v.play(); });
v.onvolumechange = () => show(v.muted || !v.volume);
document.addEventListener("click", (e) => { if (e.target.closest("button") && !box.contains(e.target)) v.pause(); });
v.onplay = () => { document.querySelectorAll("video").forEach((o) => o !== v && o.pause()); try { player.pause(); } catch {} try { turn++; halt(); one.pause(); } catch {} };}</script></div>`;
styled = `<style>.ba{margin-top:16px}.ba video{display:block;width:100%;aspect-ratio:16/9;border-radius:12px;background:#22302a}.ba div{display:flex;gap:8px;margin-bottom:10px}.ba button{flex:1;max-width:170px;min-height:44px;padding:9px 16px;font:inherit;color:#2e3530;background:#fff;border:1px solid #d5dcd2;border-radius:8px;cursor:pointer}.ba [aria-pressed=true]{background:#2f6b4f;border-color:#2f6b4f;color:#fff}</style>`;
const first = compare("/before-after.mp4", "/before-after.jpg", "silent animation");
styled = "";
const more = `<h3>A screen recording (demo)</h3>
<p><b>This is a demo, not a finished product.</b> A script clicks through <a href="https://github.com/FreakStudioCN/blockless-pcb-studio">our open source PCB prototype</a>. The board comes from a preset example, the progress bar is a timed animation, and the result is not ready to manufacture.</p>
<p>The sound command found four moments. We named the two clicks and the two changes of view it missed, with <code>--cue</code>.</p>
${compare("/screen-after.mp4", "/screen.jpg", "screen recording")}`;

const G = [
["add-sound-effects-to-silent-video", "Add sound effects to a silent video automatically", "A free command that finds the cuts, clicks, typing and text in a silent video and puts matching sound effects on them. Open source, runs on your computer.", `
<p>One command finds the cuts, slides, text popping in, typing and clicks, puts sounds on them and writes a new file. It runs on your own computer, the video is never uploaded, and it is free.</p>
${pre("npx video-sound-effects score demo.mp4 --style clean")}
<p>You get <code>demo-sound.mp4</code>. The picture is copied, not re-encoded. You need Node 20 and ffmpeg.</p>
<h2>Before and after</h2>
<p>This 12-second video had no sound. The command placed 12 sounds on it. Nothing was adjusted by hand.</p>
${first}
${more}
<h2>See the plan first</h2>
${pre("npx video-sound-effects score demo.mp4 --style clean --dry-run")}
<p>This prints which sound goes where and writes nothing.</p>
<p>Up to five moments are listed to listen to first, because the command cannot hear the result and you can.</p>
<h2>Add what it cannot know</h2>
<p>It sees movement, not meaning. It does not know that a number is your price or that a shape is your logo, and it can miss soft fades. Add those with a name and a time:</p>
${pre("npx video-sound-effects score demo.mp4 --cue pop@3.2 --cue click@5.1 --cue typing@0.4-1.6 --cue logo@8.5@0.4")}
<p>The number after the second <code>@</code> is the volume. <code>typing@0.4-1.6</code> stops at 1.6 seconds.</p>
<h2>If someone is talking</h2>
<p>Sounds get quieter where the video already has a voice or music. To mix them yourself, add <code>--track</code>: you also get the sounds alone as a WAV that starts at 0:00.</p>
${pre("npx video-sound-effects score talk.mp4 --track")}
<h2>Pick one style and stay in it</h2>
<p>Mixed styles are what makes added sound feel cheap. ${Object.entries(styles).map(([s, t]) => `<strong>${cap(s)}</strong>: ${t}`).join(" ")}</p>
<h2>What it does not do</h2>
<p>It does not watch the video and work out that a dog is barking. For sound that copies what is on screen, use a video-to-audio model. This is for edits: demos, launches, ads and social clips. Five or six sounds in ten seconds is plenty.</p>`],
["claude-code-video-sound", "Claude made a video but it has no sound: how to add it", "Give Claude Code, Codex or Cursor a free skill that adds sound effects to the videos they make, on the right frame and in one style.", `
<p>Claude Code, Codex and Cursor can make a video from code. The result is usually silent. Install this skill and ask again:</p>
${pre("npx skills add ChrisWu132/video-sound-effects")}
<p>Then say: <em>"This demo is silent. Make it sound finished."</em></p>
<h2>What the agent does with it</h2>
<p>It picks one style for the whole video, finds the cuts, slides, text popping in, typing and clicks, then adds what only it knows: a finished task, a price, the logo. If the video is made from code, the sounds go into the code, so they stay right when the timing changes.</p>
<h2>Without installing a skill</h2>
<p>Connect it as an MCP server:</p>
${pre(`claude mcp add --transport http video-sound-effects ${HOST}/mcp\ncodex mcp add video-sound-effects --url ${HOST}/mcp`)}
<h2>Check the result yourself</h2>
<p>An agent places sounds by time. It cannot hear whether they are right. Play the file once and tell it what is too loud or too much.</p>
<p>Working in a specific tool? See <a href="/guides/remotion-sound-effects">Remotion</a> or <a href="/guides/hyperframes-sound-effects">HyperFrames</a>.</p>`],
["remotion-sound-effects", "Remotion sound effects that land on the right frame", "Free CC0 sound effects for Remotion, with a component that lines up the peak of a whoosh with your cut, and six shots with sound built in.", `
<p>Add one component, then say when the sound should be heard. It starts each file early enough for its loudest part to land there.</p>
${pre(`npx shadcn@latest add ${HOST}/r/sfx.json`)}
${pre(`import { Sfx } from "./components/video-sound/sfx";

<Sfx name="whoosh" at={2} style="warm" />`)}
<p><code>at</code> is in seconds and counts from the parent <code>&lt;Sequence&gt;</code>.</p>
<h2>Why a whoosh sounds late</h2>
<p>Because its loudest part is in the middle. In the ten whooshes we made it comes ${sec(span("whoosh")[0])} to ${sec(span("whoosh")[1])} seconds in, which is up to ${Math.round(span("whoosh")[1] * 30)} frames late at 30 fps if you start the file on the cut. <code>&lt;Sfx&gt;</code> knows the peak of each file and starts it early by that much.</p>
<h2>One style for the whole video</h2>
${pre(`<SoundStyleContext.Provider value="warm">
  <MyVideo />
</SoundStyleContext.Provider>`)}
<p>Change <code>warm</code> to <code>clean</code>, <code>cinematic</code>, <code>playful</code> or <code>retro</code> and every sound changes with it.</p>
<h2>Shots with the sound already in them</h2>
${pre(`npx shadcn@latest add ${HOST}/r/shots.json`)}
<p>Typed title, pop list, button press, count up, logo sting and a slide between shots. <a href="/launch.mp4">Watch them in a 12-second video</a>. Remotion has <a href="https://www.remotion.dev/license">its own license</a> for larger companies.</p>`],
["hyperframes-sound-effects", "HyperFrames sound effects: free files and the exact timing", "How to add a whoosh, pop or logo sound to a HyperFrames video, with the data-start value that makes it land on the cut.", `
<p>Copy the sounds you need into the project. The command prints how long each file is and where its peak sits:</p>
${pre("npx video-sound-effects add whoosh pop --style warm --out sfx")}
<p>Then set <code>data-start</code> to the moment minus the peak. The warm whoosh peaks at 0.34 seconds, so for a cut at 4 seconds it starts at 3.66:</p>
${pre(`<audio src="sfx/warm-whoosh-1.mp3" data-start="3.66" data-duration="0.76" data-track-index="9" data-volume="0.7"></audio>`)}
<p>We rendered this example and measured it: the loudest point is at 4.0 seconds, on the cut.</p>
<h2>Overlapping sounds</h2>
<p>Give sounds that play at the same time different <code>data-track-index</code> values.</p>
<h2>Let your agent do the sums</h2>
${pre("npx skills add ChrisWu132/video-sound-effects")}`],
["ffmpeg-add-sound-effect-at-time", "ffmpeg: add a sound effect at a specific time", "Copy-paste ffmpeg commands to place one or several sound effects at exact times in a video, with or without existing audio, without re-encoding the picture.", `
<p>Use the <code>adelay</code> filter, which takes milliseconds. This puts a sound at 3.66 seconds in a video that has no audio:</p>
${pre(`ffmpeg -i video.mp4 -i whoosh.mp3 -filter_complex "[1:a]adelay=3660:all=1[a]" -map 0:v -map "[a]" -c:v copy out.mp4`)}
<h2>If the video already has audio</h2>
<p>Mix the two. <code>normalize=0</code> matters: without it, ffmpeg turns the original audio down.</p>
${pre(`ffmpeg -i video.mp4 -i whoosh.mp3 -filter_complex "[1:a]adelay=3660:all=1,volume=0.4[s];[0:a][s]amix=inputs=2:duration=first:normalize=0[a]" -map 0:v -map "[a]" -c:v copy out.mp4`)}
<h2>Several sounds</h2>
<p>Delay each one, then mix them:</p>
${pre(`ffmpeg -i video.mp4 -i whoosh.mp3 -i pop.mp3 -filter_complex "[1:a]adelay=1660:all=1[a1];[2:a]adelay=3200:all=1[a2];[a1][a2]amix=inputs=2:normalize=0[a]" -map 0:v -map "[a]" -c:v copy out.mp4`)}
<h2>Why it still sounds late</h2>
<p>Because the loudest part of many sounds is not at the start. In the ten whooshes we made it comes ${sec(span("whoosh")[0])} to ${sec(span("whoosh")[1])} seconds in. Start one of those on the cut and it lands up to ${Math.round(span("whoosh")[1] * 30)} frames late at 30 fps. Start it early by its peak instead. That is why the first command says 3660: the whoosh peaks at 0.34 seconds and the cut is at 4.</p>
<p>We ran all three commands on a six-second test video and measured the output. The loudest point of the first two came out at 4.0 seconds.</p>
<h2>How early to start each sound</h2>
${peaks}
<h2>Or skip the filter graph</h2>
${pre("npx video-sound-effects score video.mp4 --cue whoosh@2 --cue pop@3.2")}
<p>It runs ffmpeg for you, lines up the peaks and also finds the cuts, slides, text popping in, typing and clicks. Add <code>--no-auto</code> to place only your own sounds.</p>`],
];
for (const [slug, title, d, body] of G) page(`/guides/${slug}`, title, d, `<h1>${title}</h1>${body.trim()}
<h2>The sounds</h2>
<p><a href="/sounds-list">Play and download all ${count}</a>, with the length and peak of each file.</p>
${by}
${article(title, d, `/guides/${slug}`)}`);

// Home page links, so people and crawlers can reach every page.
const home = readFileSync("public/index.html", "utf8");
writeFileSync("public/index.html", home.replace(/<!-- compare -->[\s\S]*?<!-- \/compare -->/, () => `<!-- compare -->\n${first}\n<!-- /compare -->`).replace(/<!-- links -->[\s\S]*?<!-- \/links -->/, `<!-- links -->
<h2>Guides</h2>
${G.map(([s, t]) => `<p><a href="/guides/${s}">${t}</a></p>`).join("\n")}
<p><a href="/sounds-list">All ${count} sounds, with the peak of each file</a></p>
<!-- /links -->`));
writeFileSync("public/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${["/", "/agent-check", "/agent-call-optimization", "/agent-check-sample", ...pages.map((p) => p.path), "/privacy", "/terms"].map((p) => `<url><loc>${HOST}${p}</loc></url>`).join("\n")}\n</urlset>\n`);
writeFileSync("public/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${HOST}/sitemap.xml\nSitemap: ${HOST}/games/sitemap.xml\nSitemap: ${HOST}/3d-models/sitemap.xml\n`);
writeFileSync("public/llms.txt", `# Video Sound Effects

> Free CC0 sound effects for videos in five matching styles, and one command that finds the cuts, slides, text popping in, typing and clicks in a video and puts the sounds on them. Runs locally, no model download, no account.

Command: npx video-sound-effects score video.mp4 --style clean
Skill: npx skills add ChrisWu132/video-sound-effects
MCP server (streamable HTTP, no key): ${HOST}/mcp
Every file with its length and peak: ${HOST}/library.json (files are under ${HOST}/sounds/)

## Guides
${pages.filter((p) => p.path.startsWith("/guides")).map((p) => `- [${p.title}](${HOST}${p.path}): ${p.description}`).join("\n")}

## Sounds
- [All ${count} sounds](${HOST}/sounds-list): play, download, length and peak of each file
`);
console.log(`${pages.length} pages`);
