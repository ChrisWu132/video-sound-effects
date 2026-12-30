// Writes the page with every sound, the guides, the sitemap and llms.txt into public/. Run with `npm run page`.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { names, styles, takes } from "./src/library.js";
import { MCP, MCP_DAY, checkBox } from "./guides-mcp.mjs";
import * as shop from "./shop.mjs";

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

// Reading pages on top of /site.css, which has the colours and fonts.
const CSS = `main{max-width:792px;margin:0 auto;padding:12px 16px 0}h1{font-size:clamp(32px,5vw,46px);line-height:1.1;margin:28px 0 20px}
h2{font-size:25px;line-height:1.25;margin:48px 0 10px}h3{margin:28px 0 8px}p{margin:0 0 14px;max-width:64ch}
pre{margin:14px 0 18px;padding:15px 18px;background:var(--desk);color:#f0eadd;border-radius:10px;white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.6 var(--mono)}code{font:.88em var(--mono)}
table{border-collapse:collapse;width:100%;font-size:16px;margin:14px 0 18px}th,td{text-align:left;padding:10px 16px 10px 0;border-top:1px solid var(--line);vertical-align:top}th{font-weight:500}.wide{overflow-x:auto}
.takes{display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:8px;margin:12px 0 0}.takes div{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;font-size:15px}.takes button{font:inherit;text-align:left;padding:8px 12px;min-height:44px;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:8px;cursor:pointer}.takes button:hover{border-color:var(--key)}.takes button.on{background:var(--key);color:#fff}.takes small{grid-column:1/3;color:var(--soft)}
.more{line-height:2}ul{margin:0 0 14px;padding-left:20px;max-width:64ch}li{margin-bottom:6px}`;
const ASK = `.ask{margin:56px 0 28px;padding:24px;background:var(--card);border-radius:16px;box-shadow:0 0 0 1px var(--line)}.ask label{display:block;font-weight:500;font-size:20px;margin-bottom:12px}.ask div{display:flex;gap:10px}.ask input{flex:1;min-width:0;min-height:48px;padding:0 14px;border:0;border-radius:10px;box-shadow:inset 0 0 0 1px rgba(37,34,28,.28);background:var(--bg);color:var(--ink);font:15px/1.4 var(--mono)}.ask p{margin:12px 0 0}@media(max-width:600px){.ask div{flex-direction:column}.ask input{flex:none}}`;
const NAV = readFileSync("public/agent-call-optimization.html", "utf8").match(/<header class="wrap">.*<\/header>/)[0];
const pages = [];
const FOOT = `<nav aria-label="More"><a href="${REPO}">GitHub</a><a href="https://glama.ai/mcp/connectors/io.github.ChrisWu132/video-sound-effects">Glama</a><a href="/products">All products</a><a href="/privacy">Privacy</a><a href="mailto:chris@anvol.dev">chris@anvol.dev</a></nav><p>Made by Anvol, Inc. All our sounds are CC0: free for commercial videos, no credit needed. No account.</p>`;
function page(path, title, description, body, css = CSS, foot = FOOT) {
  pages.push({ path, title, description });
  writeFileSync(`public${path}.html`, `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="/icon.png">
<link rel="canonical" href="${HOST}${path}">
<title>${esc(title)}</title>
<meta name="description" content="${description.replace(/"/g, "&quot;")}">
<link rel="stylesheet" href="/site.css">
<style>${css}</style>
${NAV}
<main>
${body}
</main>
<footer class="wrap"><div class="foot">${foot}</div></footer>
</html>
`);
}
mkdirSync("public/guides", { recursive: true });

const link = (n) => `<a href="/sounds-list#${n.replace(/_/g, "-")}">${ABOUT[n][0]}</a>`;
const DAY = "2026-12-22", UPDATED = { "remotion-sound-effects": "2026-12-24", "ffmpeg-add-sound-effect-at-time": "2026-12-24" };
const shown = (day) => new Date(day).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
const article = (title, description, path, changed, made = DAY) => `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "Article", headline: title, description, datePublished: made, dateModified: changed, author: { "@type": "Organization", name: "Anvol, Inc." }, mainEntityOfPage: HOST + path })}</script>`;
const by = (changed = DAY) => `<p class="soft">By Anvol, Inc., who make this library. ${changed === DAY ? "" : "Updated "}${shown(changed)}.</p>`;
const five = Object.keys(styles).filter((s) => s !== "recorded");
const span = (n) => { const h = five.flatMap((s) => takes(n, s)).map((t) => t.hit); return [Math.min(...h), Math.max(...h)]; };
const sec = (x) => x.toFixed(2);
const late = names.filter((n) => span(n)[1] >= 0.05 && five.every((s) => takes(n, s)[0]?.style === s)), count = names.reduce((k, n) => k + Object.keys(styles).reduce((m, s) => m + takes(n, s).filter((t) => t.style === s).length, 0), 0);
const peaks = `<div class="wide"><table><tr><th>Sound</th><th>Start it this many seconds before the cut</th></tr>${late.map((n) => { const [a, b] = span(n); return `<tr><td>${link(n)}</td><td>${sec(a)} to ${sec(b)}</td></tr>`; }).join("")}</table></div>`;

page("/sounds-list", `${count} free sound effects for video, with the peak of each file`, `${count} CC0 sound effects for video: whoosh, pop, riser, click, typing, logo and more, in matching styles. Play, download, and see the peak of each file.`,
  `<h1>Free sound effects for video, with the peak of each one</h1>
<p>${count} MP3 files, ${names.length} kinds of sound. All CC0: use them in commercial videos without credit. Each file lists its length and its peak, the moment inside the file that should meet the cut.</p>
${by()}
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
<h2>Add music by ear</h2>
<p>It cannot hear which music fits either. Open the finished video on <a href="/sound-check?from=guide">Sound Check</a> and press a track: it plays on your video, cut to its length. The video stays on your computer. Listening is free, saving costs $9 once.</p>
<p>Working in a specific tool? See <a href="/guides/remotion-sound-effects">Remotion</a> or <a href="/guides/hyperframes-sound-effects">HyperFrames</a>.</p>`],
["remotion-sound-effects", "Remotion sound effects: which are free for commercial use", "7 of the 32 sounds in @remotion/sfx are CC0. The other 25, ding included, have no free license. The list, what to use instead, and how to land them on the frame.", `
<p>Remotion has its own sounds in <code>@remotion/sfx</code>. We read the page of every one: 7 of 32 are CC0, free to use in a client video or a paid ad, with no credit. For the other 25, <code>ding</code> included, Remotion says there is no explicit free license.</p>
<h2>The 7 that are CC0</h2>
<div class="wide"><table><tr><th>Import</th><th>Made by</th><th>Loudest at</th></tr>
<tr><td><code>whoosh</code></td><td>1bob, Freesound</td><td>0.08 s</td></tr>
<tr><td><code>whip</code></td><td>JW_Audio, Freesound</td><td>0.03 s</td></tr>
<tr><td><code>pageTurn</code></td><td>Kenney</td><td>0.17 s</td></tr>
<tr><td><code>uiSwitch</code></td><td>Kenney</td><td>0.12 s</td></tr>
<tr><td><code>mouseClick</code></td><td>Pixeliota, Freesound</td><td>0.22 s</td></tr>
<tr><td><code>shutterModern</code></td><td>ristooooo1, Freesound</td><td>0.24 s</td></tr>
<tr><td><code>shutterOld</code></td><td>hmilleo, Freesound</td><td>0.12 s</td></tr></table></div>
<p>We measured the last column on the files. Start a sound that much before the moment you want it heard.</p>
<h2>The 25 without a free license</h2>
<p><code>animeWow</code>, <code>boneCrack</code>, <code>bruh</code>, <code>ding</code>, <code>dramaticBoomer</code>, <code>fah</code>, <code>illuminatiConfirmed</code>, <code>loadingLag</code>, <code>macQuack</code>, <code>minecraftHurt</code>, <code>nellyAhh</code>, <code>ohMyGodVine</code>, <code>omgHellNah</code>, <code>priceIsRightFail</code>, <code>recordScratch</code>, <code>romanceMeme</code>, <code>sanctuaryGuardianWhat</code>, <code>skedaddle</code>, <code>snapchatNotification</code>, <code>spongebobFail</code>, <code>triggered</code>, <code>vineBoom</code>, <code>wilhelmScream</code>, <code>windowsXpError</code>, <code>yippee</code>.</p>
<p>Remotion's note on each says it is <a href="https://www.remotion.dev/docs/sfx/ding">"probably fine to use given its widespread use"</a> and that it takes no responsibility. That may do for a meme. We would not put one in an ad. The package is MIT, but that covers its code, not these recordings.</p>
<p>We read the pages on December 24, 2026, at version 4.0.551. This is what they say, not legal advice.</p>
<h2>What to use instead</h2>
<p>We make one of the options here, a free CC0 library. The others are worth knowing:</p>
<div class="wide"><table><tr><th>Source</th><th>Good for</th><th>License</th></tr>
<tr><td><a href="https://www.remotion.dev/docs/sfx/">@remotion/sfx</a>, the 7 above</td><td>One whoosh, a click, a page turn. Nothing else to install.</td><td>CC0</td></tr>
<tr><td><a href="https://kenney.nl/assets">Kenney</a></td><td>Interface clicks and impacts, as whole packs</td><td>CC0</td></tr>
<tr><td><a href="https://freesound.org">Freesound</a></td><td>One exact real-world sound. Needs an account to download.</td><td>Set per file: filter by Creative Commons 0</td></tr>
<tr><td><a href="/sounds-list">Ours</a></td><td>Ding, price, riser, boom, logo and ${names.length - 5} more that match each other, placed by their peak</td><td>CC0</td></tr></table></div>
<p>From ours, use <code>ding</code> for ding, <code>notification</code> for a phone alert, <code>fail</code> for an error, <code>scratch</code> for a record scratch, <code>boom</code> for a vine boom and <code>cash</code> when a price appears. They fill the same role. They are not copies.</p>
<h2>Use a built-in sound</h2>
${pre(`npx remotion add @remotion/sfx @remotion/media`)}
${pre(`import { Audio } from "@remotion/media";
import { whoosh } from "@remotion/sfx";

<Audio src={whoosh} from={58} />`)}
<p>The cut is on frame 60. The whoosh is loudest 0.08 seconds in, about 2 frames at 30 fps, so it starts on 58.</p>
<h2>Use ours, without the arithmetic</h2>
${pre(`npx shadcn@latest add ${HOST}/r/sfx.json`)}
${pre(`import { Sfx } from "./components/video-sound/sfx";

<Sfx name="ding" at={2} style="warm" />`)}
<p><code>at</code> is in seconds and counts from the parent <code>&lt;Sequence&gt;</code>. The component knows the peak of each file and starts it early by that much. Longer sounds need it most: our ten whooshes peak ${sec(span("whoosh")[0])} to ${sec(span("whoosh")[1])} seconds in, up to ${Math.round(span("whoosh")[1] * 30)} frames late if you start them on the cut.</p>
<p>We rendered both examples with Remotion 4.0.551. The loudest point came out at 2.01 seconds for the built-in whoosh and 2.03 for our ding. The target was 2.</p>
<h2>One style for the whole video</h2>
${pre(`<SoundStyleContext.Provider value="warm">
  <MyVideo />
</SoundStyleContext.Provider>`)}
<p>Change <code>warm</code> to <code>clean</code>, <code>cinematic</code>, <code>playful</code> or <code>retro</code> and every sound changes with it.</p>
<h2>Shots with the sound already in them</h2>
${pre(`npx shadcn@latest add ${HOST}/r/shots.json`)}
<p>Typed title, pop list, button press, count up, logo sting and a slide between shots. <a href="/launch.mp4">Watch them in a 12-second video</a>. Remotion itself has <a href="https://www.remotion.dev/license">its own license</a> for larger companies.</p>`],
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
["ffmpeg-add-sound-effect-at-time", "ffmpeg: add audio to a video at a specific time", "Tested ffmpeg commands to start a sound, music or voice at an exact second of a video, with or without existing audio. Plus why -itsoffset with amix fails.", `
<p>Use the <code>adelay</code> filter. It takes milliseconds, so this starts a sound 3.66 seconds into a video that has no audio. The picture is copied, not re-encoded:</p>
${pre(`ffmpeg -i video.mp4 -i whoosh.mp3 -filter_complex "[1:a]adelay=3660:all=1[a]" -map 0:v -map "[a]" -c:v copy out.mp4`)}
<h2>If the video already has audio</h2>
<p>Mix the two. <code>normalize=0</code> matters: in our test, leaving it out turned the original audio down by 6 dB.</p>
${pre(`ffmpeg -i video.mp4 -i whoosh.mp3 -filter_complex "[1:a]adelay=3660:all=1,volume=0.4[s];[0:a][s]amix=inputs=2:duration=first:normalize=0[a]" -map 0:v -map "[a]" -c:v copy out.mp4`)}
<h2>Music or a voice-over that starts later</h2>
<p>This starts the track at 2 seconds and stops it when the video ends. Without <code>-shortest</code>, our 6-second video came out with 22 seconds of audio.</p>
${pre(`ffmpeg -i video.mp4 -i music.mp3 -filter_complex "[1:a]adelay=2000:all=1[a]" -map 0:v -map "[a]" -c:v copy -shortest out.mp4`)}
<p>To use only part of the track, cut it before <code>-i</code>. This takes 2 seconds, from 0:10, and plays them at 3 seconds:</p>
${pre(`ffmpeg -i video.mp4 -ss 10 -t 2 -i music.mp3 -filter_complex "[1:a]adelay=3000:all=1[a]" -map 0:v -map "[a]" -c:v copy out.mp4`)}
<h2>Several sounds</h2>
<p>Delay each one, then mix them:</p>
${pre(`ffmpeg -i video.mp4 -i whoosh.mp3 -i pop.mp3 -filter_complex "[1:a]adelay=1660:all=1[a1];[2:a]adelay=3200:all=1[a2];[a1][a2]amix=inputs=2:normalize=0[a]" -map 0:v -map "[a]" -c:v copy out.mp4`)}
<h2>Why not -itsoffset</h2>
<p>Many answers suggest <code>-itsoffset 3.66</code> before the second input. We tried it both ways:</p>
<ul><li>Mixed with <code>amix</code>, the offset was ignored. The sound played at the very start of the video.</li><li>Mapped on its own, it worked, but the audio track itself then begins at 3.64 seconds instead of 0. <a href="https://ffmpeg.org/pipermail/ffmpeg-user/2014-January/019643.html">One user reported</a> that Android played such a file from the beginning.</li></ul>
<p><code>adelay</code> writes real silence before the sound, so neither can happen.</p>
<h2>Why it still sounds late</h2>
<p>Because the loudest part of many sounds is not at the start. In the ten whooshes we made it comes ${sec(span("whoosh")[0])} to ${sec(span("whoosh")[1])} seconds in. Start one of those on the cut and it lands up to ${Math.round(span("whoosh")[1] * 30)} frames late at 30 fps. Start it early by its peak instead. That is why the first command says 3660: the whoosh peaks at 0.34 seconds and the cut is at 4.</p>
<p>We ran every command here with ffmpeg 9.0.2 on a six-second test video and measured the output. The loudest point of the first two came out at 4.0 seconds.</p>
<h2>How early to start each sound</h2>
${peaks}
<h2>Or skip the filter graph</h2>
${pre("npx video-sound-effects score video.mp4 --cue whoosh@2 --cue pop@3.2")}
<p>It runs ffmpeg for you, lines up the peaks and also finds the cuts, slides, text popping in, typing and clicks. Add <code>--no-auto</code> to place only your own sounds.</p>`],
];
for (const [slug, title, d, body] of G) page(`/guides/${slug}`, title, d, `<h1>${title}</h1>${body.trim()}
<h2>The sounds</h2>
<p><a href="/sounds-list">Play and download all ${count}</a>, with the length and peak of each file.</p>
${by(UPDATED[slug])}
${article(title, d, `/guides/${slug}`, UPDATED[slug] || DAY)}`);

// The guides for people who build MCP servers: other reader, other footer, and the check instead of the sounds.
for (const [slug, title, d, body] of MCP) page(`/guides/${slug}`, title, d, `<h1>${title}</h1>${body.trim()}
${checkBox}
<h2>More for MCP servers</h2>
<ul>${MCP.filter((g) => g[0] !== slug).map(([s, t]) => `<li><a href="/guides/${s}">${t}</a></li>`).join("")}<li><a href="/agent-call-optimization">Agent call optimization: the four places where a tool call is lost</a></li></ul>
<p class="soft">By Anvol, Inc. We make four small MCP servers and sell the check above. ${shown(MCP_DAY)}.</p>
${article(title, d, `/guides/${slug}`, MCP_DAY, MCP_DAY)}`, CSS + ASK, `<nav aria-label="More"><a href="/agent-check">Agent check</a><a href="/agent-check-sample">Sample</a><a href="https://github.com/ChrisWu132/get-mcp-found">GitHub</a><a href="/terms">Terms</a><a href="/products">All products</a><a href="/privacy">Privacy</a><a href="mailto:chris@anvol.dev">chris@anvol.dev</a></nav><p>Made by Anvol, Inc. Not affiliated with Anthropic or OpenAI.</p>`);

// The page /sound-check places the effects itself, so it gets the same library.
mkdirSync("public/sound-check/lib", { recursive: true });
for (const f of ["library.js", "sounds.js", "styles.js"]) writeFileSync(`public/sound-check/lib/${f}`, readFileSync(`src/${f}`));

// The home page: what there is to buy and to use comes from shop.mjs, and links let people and crawlers reach every guide.
const home = readFileSync("public/index.html", "utf8");
const part = (html, name, text) => { const at = new RegExp(`<!-- ${name} -->[\\s\\S]*?<!-- /${name} -->`); if (!at.test(html)) throw new Error(`index.html has no place for ${name}`); return html.replace(at, () => `<!-- ${name} -->\n${text}\n<!-- /${name} -->`); };
const about = `For people who build with Claude Code, Codex or Cursor: app screens, forms and sites as code, sounds, 3D models, and MCP server checks. ${shop.lowest} to ${shop.highest}, paid once.`;
page("/products", "All products from Anvol Works, by who they are for", "Everything Anvol Works makes on one page, with prices: code, sounds and checks for people who build with AI, and small tools for shops, parties and everyday life.",
  `<h1>All products</h1>
<p>Most of what we make is for people who build with Claude Code, Codex or Cursor, and the <a href="/">home page</a> shows that part. The rest is further down, by who it is for. Prices are in US dollars.</p>
${shop.list()}
<p class="small end">A pre-order is one payment. If it is not open by ${shop.OPENS}, you get all of it back without asking. By Anvol, Inc., ${shown("2026-12-30")}.</p>
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "CollectionPage", name: "All products", url: `${HOST}/products`, publisher: { "@type": "Organization", name: "Anvol, Inc." } })}</script>`,
  `${CSS}.all{list-style:none;margin:0;padding:0;max-width:none}.all li{display:grid;grid-template-columns:168px minmax(0,1fr) 136px;gap:4px 20px;margin:0;padding:12px 0;border-top:1px solid var(--line);font-size:16px;line-height:1.5}.all li>a{font-weight:500;color:var(--ink)}.all span{color:var(--soft)}.all b{font-weight:500;text-align:right;font-variant-numeric:tabular-nums}.all small{display:block;font-weight:400;font-size:14px;color:var(--mute)}.end{margin-top:32px}@media(max-width:600px){.all li{grid-template-columns:minmax(0,1fr) auto}.all span{grid-column:1/3;grid-row:2}}`,
  `<nav aria-label="More"><a href="/">Home</a><a href="/kits">Kits</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="mailto:chris@anvol.dev">chris@anvol.dev</a></nav><p>Made by Anvol, Inc.</p>`);
writeFileSync("public/index.html", [["about", `<meta name="description" content="${about}">\n<script type="application/ld+json">${JSON.stringify(shop.data()).replace(/</g, "\\u003c")}</script>`], ["board", shop.board()], ["rest", shop.rest()]].reduce((html, [name, text]) => part(html, name, text), home).replace(/<!-- compare -->[\s\S]*?<!-- \/compare -->/, () => `<!-- compare -->\n${first}\n<!-- /compare -->`).replace(/<!-- links -->[\s\S]*?<!-- \/links -->/, `<!-- links -->
<h2>Guides</h2>
${G.map(([s, t]) => `<p><a href="/guides/${s}">${t}</a></p>`).join("\n")}
<p><a href="/sounds-list">All ${count} sounds, with the peak of each file</a></p>
<h2>For people who build MCP servers</h2>
${MCP.map(([s, t]) => `<p><a href="/guides/${s}">${t}</a></p>`).join("\n")}
<!-- /links -->`));
// The kits keep their own sitemap. Its pages are listed here too, because this is the one the search engines were given by hand.
const kits = [...(await (await fetch(`${HOST}/kits/sitemap.xml`)).text()).matchAll(/<loc>https:\/\/anvolworks\.com([^<]+)/g)].map((m) => m[1]);
if (!kits.length) throw new Error("no pages in the sitemap of the kits");
const picks = [...(await (await fetch(`${HOST}/ai-picks/sitemap.xml`)).text()).matchAll(/<loc>https:\/\/anvolworks\.com([^<]+)/g)].map((m) => m[1]); // AI Picks keeps its own too
if (!picks.length) throw new Error("no pages in the sitemap of AI Picks");
const zips = [...(await (await fetch(`${HOST}/zip-boundaries/sitemap.xml`)).text()).matchAll(/<loc>https:\/\/anvolworks\.com([^<]+)/g)].map((m) => m[1]); // so does the ZIP code map
if (!zips.length) throw new Error("no pages in the sitemap of the ZIP code map");
const pausable = [...(await (await fetch(`${HOST}/pausable/sitemap.xml`)).text()).matchAll(/<loc>https:\/\/anvolworks\.com([^<]+)/g)].map((m) => m[1]); // and Pausable, the timers for slides
if (!pausable.length) throw new Error("no pages in the sitemap of Pausable");
writeFileSync("public/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${["/", "/sound-check", "/agent-check", "/agent-call-optimization", "/agent-check-sample", "/get-listed", "/get-listed-sample", ...pages.map((p) => p.path), "/guides/mcp-free-limit-message", "/guides/aeo-vs-geo-vs-seo-vs-aco", "/game-link", "/game-link/privacy", "/love-page", "/love-page/digital-love-letter-with-music", "/love-page/will-you-be-my-valentine", "/love-page/anniversary-website", "/love-page/birthday-website", "/love-page/proposal-website", "/love-page/will-you-be-my-girlfriend-website", "/love-page/long-distance-relationship-website", "/love-page/sorry-website", "/love-page/website-for-girlfriend", "/love-page/website-for-boyfriend", "/love-page/guides/anniversary-letter", "/love-page/guides/how-to-end-a-love-letter", "/love-page/privacy", "/party-quiz", "/party-quiz/retirement-party-quiz", "/party-quiz/farewell-quiz-for-coworker", "/party-quiz/50th-birthday-quiz", "/party-quiz/50th-wedding-anniversary-quiz", "/party-quiz/he-said-she-said", "/party-quiz/how-well-do-you-know-the-graduate", "/party-quiz/family-reunion-quiz", "/party-quiz/guides/how-well-do-you-know-the-bride", "/party-quiz/guides/how-well-do-you-know-the-birthday-girl", "/party-quiz/guides/kahoot-alternative-for-wedding", "/party-quiz/guides/kahoot-free-player-limit", "/party-quiz/privacy", "/privacy", "/terms", "/sample-report", "/what-agents-pick/paper-search", "/what-agents-pick/same-question-twice", "/letters", "/letters/sample-order", "/letters/rules", "/letters/guides/security-deposit-demand-letter", "/letters/guides/does-a-demand-letter-have-to-be-certified", "/letters/guides/who-to-send-deposit-letter-to", "/letters/guides/landlord-ignores-certified-letter", "/letters/guides/can-claude-mail-a-letter", "/letters/guides/capital-one-arbitration-opt-out-letter", "/letters/guides/pmi-removal-letter", "/screens", "/screens/guides/trial-more-prominent-than-price", "/screens/guides/terms-link-missing", "/app-words", "/app-words/check", "/app-words/guides/how-many-people-search-a-word", "/app-words/guides/keyword-too-hard-to-rank", "/app-words/guides/app-store-keyword-field", "/app-words/guides/app-name-and-subtitle", "/app-words/guides/competitor-app-keywords", "/pitch-page", "/pitch-page/guides/sell-a-website-to-a-local-business", "/used-car-check", "/used-car-check/guides/what-to-ask-used-car-facebook-marketplace", "/used-car-check/guides/total-loss-clean-title", "/used-car-check/guides/exceeds-mechanical-limits-title", "/closed-testing", "/closed-testing/guides/testers-currently-opted-in", "/closed-testing/guides/more-testing-required", "/closed-testing/guides/production-access-questions", ...kits, ...picks, ...zips, ...pausable].map((p) => `<url><loc>${HOST}${p}</loc></url>`).join("\n")}\n</urlset>\n`);
writeFileSync("public/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${HOST}/sitemap.xml\nSitemap: ${HOST}/games/sitemap.xml\nSitemap: ${HOST}/3d-models/sitemap.xml\nSitemap: ${HOST}/find/sitemap.xml\nSitemap: ${HOST}/kits/sitemap.xml\nSitemap: ${HOST}/ai-picks/sitemap.xml\nSitemap: ${HOST}/zip-boundaries/sitemap.xml\nSitemap: ${HOST}/pausable/sitemap.xml\n`);
writeFileSync("public/llms.txt", `# Anvol Works

> ${about} Most have a free part. Made by Anvol, Inc., who also make a few small tools for other people, listed under "For other people".

Every page can be read without a script. Prices are in US dollars. An agent can use the free parts without an account or key; paying is done by a person on the web page.

${shop.text()}

## Video Sounds in detail
Free CC0 sound effects for videos: ${names.filter((n) => five.every((s) => takes(n, s)[0]?.style === s)).length} kinds of sound in five matching styles and ${names.filter((n) => !five.every((s) => takes(n, s)[0]?.style === s)).length} more as recordings, and one command that finds the cuts, slides, text popping in, typing and clicks in a video and puts the sounds on them. Runs locally, no model download, no account.

Command: npx video-sound-effects score video.mp4 --style clean
Skill: npx skills add ChrisWu132/video-sound-effects
MCP server (streamable HTTP, no key): ${HOST}/mcp
Every file with its length and peak: ${HOST}/library.json (files are under ${HOST}/sounds/)

Guides:
${pages.filter((p) => p.path.startsWith("/guides") && !MCP.some(([s]) => p.path === `/guides/${s}`)).map((p) => `- [${p.title}](${HOST}${p.path}): ${p.description}`).join("\n")}
- [All ${count} sounds](${HOST}/sounds-list): play, download, length and peak of each file

## Guides for people who build MCP servers
${MCP.map(([s, t, d]) => `- [${t}](${HOST}/guides/${s}): ${d}`).join("\n")}
- [MCP free limit reached: what your tool should tell the agent](${HOST}/guides/mcp-free-limit-message): A message to copy for when the free plan of your MCP server or API runs out, a free check of the one you have, and what Claude Code did with it in 20 test runs.
- [AEO vs GEO vs SEO vs ACO: what is the difference?](${HOST}/guides/aeo-vs-geo-vs-seo-vs-aco): AEO and GEO get you named in an AI answer. ACO is about an AI agent using your tool and finishing the job. A comparison table, test results, and which to do first.
`);
console.log(`${pages.length} pages`);
