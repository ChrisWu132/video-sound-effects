// The page itself: opens the video, plays the chosen music on it, saves it. Nothing about the video is sent anywhere.
import { RATE, lay, sum, wav } from "./sound.js";
const $ = (id) => document.getElementById(id), video = $("video"), q = new URLSearchParams(location.search), hash = new URLSearchParams(location.hash.slice(1));
const tell = (w) => navigator.sendBeacon("/step" + (/[?&]us=1\b/.test(location.search) ? "?us=1" : ""), "/sound-check " + w);
const say = (text, bad) => { $("say").textContent = text; $("say").classList.toggle("bad", !!bad); };
let ctx, opened = null, own = null, seconds = 0, track = null, music = null, plan = null, effects = null, moment, playing = null, busy = 0, heard = new Set(), ours = true, title = "demo";
const songs = new Map(), audio = () => (ctx ??= new AudioContext({ sampleRate: RATE }));

// ---- the list
const T = await fetch("/sound-check/tracks.json").then((r) => r.json()).catch(() => null);
if (!T) $("songs").innerHTML = '<p>The music did not load. <a href="">Try again</a></p>';
else {
  $("songs").innerHTML = [...new Set(T.map((t) => t.group))].map((g) => `<h2>${g}</h2><ul>${T.filter((t) => t.group === g).map((t) => `<li><button type="button" aria-pressed="false" data-slug="${t.slug}"><span>${t.title}</span><i>${t.words}</i></button></li>`).join("")}</ul>`).join("");
  $("songs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) choose(T.find((t) => t.slug === b.dataset.slug)); });
}
// ---- the video
const ready = load("/screen-after.mp4").catch(() => {});
async function load(from) {
  const mine = ++busy, file = from instanceof Blob ? from : await fetch(from).then((r) => r.blob()), V = await import("./video.js");
  let next; try { next = await V.open(file); } catch { throw new Error("We cannot read this file. MP4, MOV and WebM work"); }
  if (next.seconds > 605) throw new Error("This video is longer than 10 minutes. Open a shorter part of it");
  if (next.seconds < 2) throw new Error("This video is shorter than 2 seconds");
  const s = await V.sound(next); if (mine !== busy) return;
  opened = next; own = s; seconds = next.seconds; music = plan = null; moment = undefined; effects = null; liftText();
  $("strip").setAttribute("aria-valuemax", seconds.toFixed(1)); draw();
}
async function take(file) {
  if (!file) return;
  stop(); lock(true); say("Reading your video");
  try {
    await load(file); ours = false; title = file.name.replace(/\.[^.]+$/, ""); if (video.src.startsWith("blob:")) URL.revokeObjectURL(video.src); video.src = URL.createObjectURL(file); video.muted = false; $("name").textContent = `${file.name}, ${time(seconds)}${own ? "" : ", no sound of its own"}`; $("pick").classList.add("quiet"); $("pick").textContent = "Open another";
    tell("video"); await dress(); music = null; if (track) choose(track); else { say("Press a track to hear it here"); if (effects) refresh(); }
  } catch (e) { say(e.message, true); tell("failed"); }
}
$("file").addEventListener("change", (e) => { take(e.target.files[0]); e.target.value = ""; });
const desk = document.documentElement;
addEventListener("dragover", (e) => { e.preventDefault(); desk.classList.add("over"); }); addEventListener("dragleave", (e) => { if (!e.relatedTarget) desk.classList.remove("over"); });
addEventListener("drop", (e) => { e.preventDefault(); desk.classList.remove("over"); take(e.dataTransfer.files[0]); });
const time = (x, s = Math.round(x)) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

// ---- the sound effects an agent chose, for a video that is still silent. The link carries them: #c=pop@3.1@0.6,whoosh@2.5&s=clean
const cues = (hash.get("c") || "").split(",").map((c) => { const [sound, at, volume] = c.split("@"); return { sound, at: +at, volume: volume ? +volume : .6 }; }).filter((c) => /^[a-z_]{2,20}$/.test(c.sound) && c.at >= 0 && c.at < 7200 && c.volume > 0 && c.volume <= 2).slice(0, 30);
async function dress() {
  const on = cues.length && !own && !ours, lib = on && await import("./lib/library.js"); $("styles").hidden = !on; if (!on) return;
  if (!$("style").options.length) { for (const s of [...Object.keys(lib.styles), ""]) $("style").add(new Option(s ? s[0].toUpperCase() + s.slice(1) : "None", s)); $("style").value = lib.styles[hash.get("s")] ? hash.get("s") : "clean"; $("style").addEventListener("change", async () => { await dress(); refresh(true); }); }
  effects = null; if (!$("style").value) return;
  const n = Math.round(seconds * RATE), out = [new Float32Array(n), new Float32Array(n)], { timeline } = lib.plan(cues.filter((c) => c.at < seconds), $("style").value);
  await Promise.all(timeline.map(async (p) => { const [l, r] = await decoded(`/sounds/${p.file}`), at = Math.round(p.start * RATE), skip = Math.round(p.skip * RATE); for (const [c, x] of [[0, l], [1, r]]) for (let i = skip; i < x.length && at + i - skip < n; i++) out[c][at + i - skip] += x[i] * p.volume; }));
  effects = out;
}
async function decoded(url) {
  if (songs.has(url)) return songs.get(url);
  const r = await fetch(url); if (!r.ok) throw new Error("not there");
  const b = await audio().decodeAudioData(await r.arrayBuffer()), out = [b.getChannelData(0), b.getChannelData(Math.min(1, b.numberOfChannels - 1))];
  if (songs.size > 40) songs.delete(songs.keys().next().value);
  songs.set(url, out); return out;
}
// ---- choosing
async function choose(t) {
  audio().resume(); const again = t === track && music; track = t;
  for (const b of document.querySelectorAll("#songs button")) b.setAttribute("aria-pressed", String(b.dataset.slug === t.slug));
  $("now").textContent = t.title; if (again) { video.paused ? restart() : video.pause(); return; }
  stop(); video.pause(); music = null; lock(true); draw(); say("Cutting it to your video"); await ready;
  if (!opened) return say("The demo did not load. Open your own video", true);
  await refresh(); if (track !== t || !music) return;
  heard.add(t.slug); if (heard.size === 1) tell("heard"); if (heard.size === 3) tell("heard-3");
  restart();
}
const restart = () => { if (video.currentTime > seconds * .97 || ours && video.currentTime > 8.9 && heard.size < 2) video.currentTime = 0; video.play().catch(() => say("Press play on the video")); };
const lock = (on) => { unmake(); for (const b of ["save", "wav"]) $(b).disabled = on; };
async function refresh(keep) {
  lock(true);
  const t = track, was = !video.paused; if (!t && !effects) return play();
  try {
    if (t) {
      const song = await decoded(`/sound-check/music/${t.slug}.mp3`); if (track !== t) return;
      const made = lay(t, song, seconds, { moment, level: +$("level").value, own }); music = made.out; plan = made.plan;
      say(`${t.by}. Cut from ${time(t.end)} to ${time(seconds)}${moment > 1 ? plan.lift ? `, and it lifts at ${time(moment)}` : `. This piece has no lift that fits, so a beat lands at ${time(moment)}` : ""}`);
    }
    lock(!t && !effects); draw(); if (keep && was) play();
  } catch { if (track !== t) return; say("This track did not load. Press it again", true); music = null; }
}
$("level").addEventListener("change", () => refresh(true));
$("lift").addEventListener("click", () => { moment = moment === undefined ? video.currentTime : undefined; if (moment !== undefined && (moment < 1 || moment > seconds - 1.5)) { moment = undefined; return say("Move the video to the moment first, at least a second from both ends", true); } liftText(); refresh(true); if (!track) say("Now press a track"); });
const liftText = () => { $("lift").textContent = moment === undefined ? "At this moment" : `At ${time(moment)}. Undo`; };

// ---- playing: the video keeps its own sound, the music runs beside it and follows it
function stop() { playing?.stop(); playing = null; }
function play() {
  stop(); if (video.paused || video.seeking || !(music || effects)) return;
  const n = Math.round(seconds * RATE), all = sum(n, music, effects), b = audio().createBuffer(2, n, RATE); all.forEach((x, c) => b.copyToChannel(x, c));
  playing = ctx.createBufferSource(); playing.buffer = b; playing.connect(ctx.destination); if (video.currentTime < seconds) playing.start(0, video.currentTime);
}
for (const e of ["playing", "seeked"]) video.addEventListener(e, play);
for (const e of ["pause", "waiting", "seeking", "ended"]) video.addEventListener(e, stop);
video.addEventListener("play", () => audio().resume());

// ---- the strip: the video's sound above, the music below, and where the music was cut
const strip = $("strip");
function draw() {
  const w = strip.clientWidth, h = strip.clientHeight, k = devicePixelRatio || 1; if (!w) return; strip.width = w * k; strip.height = h * k;
  const g = strip.getContext("2d"); g.scale(k, k); const css = getComputedStyle(document.documentElement), ink = (v) => css.getPropertyValue(v);
  const bars = (x, color, mid, tall) => { if (!x) return; g.fillStyle = color; const step = x[0].length / (w / 3); for (let i = 0; i < w / 3; i++) { let m = 0; for (let j = Math.floor(i * step); j < (i + 1) * step; j += 40) m = Math.max(m, Math.abs(x[0][j] || 0)); const y = Math.max(1, Math.min(1, m * 1.6) * tall); g.fillRect(i * 3, mid - y / 2, 2, y); } };
  bars(own || effects, ink("--mute"), 18, 24); bars(music, ink("--key"), 50, 36);
  if (moment !== undefined) { g.fillStyle = ink("--sun"); g.fillRect(moment / seconds * w - 1, 0, 3, h); }
  g.fillStyle = ink("--ink"); g.fillRect(Math.min(1, video.currentTime / (seconds || 1)) * w, 0, 1.5, h);
}
video.addEventListener("timeupdate", () => { strip.setAttribute("aria-valuenow", video.currentTime.toFixed(1)); draw(); }); addEventListener("resize", draw);
strip.addEventListener("pointerdown", (e) => { video.currentTime = e.offsetX / strip.clientWidth * seconds; });
strip.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); video.currentTime = Math.max(0, Math.min(seconds, video.currentTime + d)); } });

// ---- saving. The file is made first and money is asked for after: whoever pays has a finished video waiting.
const KEY = "sound-check-code"; let code = ""; try { code = localStorage.getItem(KEY) || ""; } catch {}
const paid = async () => code ? fetch("/sound-check/code", { method: "POST", body: code }).then((r) => r.json()).catch(() => ({ error: true })) : { paid: false };
let done = null, saving = false; // done: { blob, name, free }, made from what is chosen right now
const unmake = () => { done = null; $("pay").hidden = true; $("cost").hidden = false; };
async function save(kind) {
  if (saving) return; if (ours) return say("This is our demo. Open your own video first", true);
  saving = true; const free = !track, was = [track, music, effects, opened];
  try {
    if (done?.kind !== kind) {
      unmake(); video.pause(); say("Making your file"); if (!free) tell("want");
      const n = Math.round(seconds * RATE), mix = sum(n, own, music, effects); let blob, ext = "wav";
      if (kind === "wav") blob = new Blob([wav(mix)], { type: "audio/wav" });
      else ({ blob, ext } = await (await import("./video.js")).write(opened, mix, (x) => say(`Making your file, ${Math.round(x * 100)}%`)));
      if ([track, music, effects, opened].some((x, i) => x !== was[i])) { saving = false; return say("You changed something. Press save again"); }
      done = { kind, free, blob, name: `${title}-${track ? track.slug : "sound"}.${ext}` };
    }
  } catch (e) { console.error(e); saving = false; tell("failed"); return say(kind === "wav" ? "Saving did not work in this browser. Try Chrome" : "This browser cannot save this video. Try Chrome, or save only the sound", true); }
  saving = false; await hand();
}
async function hand() {
  if (!done) return; const it = done;
  if (!it.free) {
    const p = await paid(); if (done !== it) return;
    if (p.error) return say("We could not check your payment. Look at your connection and press save again", true);
    if (!p.paid) { $("pay").hidden = false; $("cost").hidden = true; return say(`${it.name} is made, ${(it.blob.size / 1e6).toFixed(1)} MB, and waits here`); }
  }
  $("pay").hidden = true; const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(it.blob), download: it.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
  say(`Saved as ${it.name}. It is in your downloads`); tell(it.free ? "saved-sounds" : "saved");
}
$("save").addEventListener("click", () => save("video")); $("wav").addEventListener("click", () => save("wav"));
// The page after the payment calls out the code; this tab, with the video still in it, hears it and hands over the file. When storage is blocked, the code can be typed in.
let told = ""; // both ways may bring the same code
const got = (c) => { if (c === told) return; told = code = c; if (!$("pay").hidden) hand(); };
if (self.BroadcastChannel) new BroadcastChannel(KEY).onmessage = (e) => got(String(e.data));
addEventListener("storage", (e) => { if (e.key === KEY && e.newValue) got(e.newValue); });
document.addEventListener("visibilitychange", () => { if (document.hidden) return; try { const c = localStorage.getItem(KEY); if (c && c !== code) got(c); } catch {} }); // a phone may put this tab to sleep and drop both
$("have").addEventListener("submit", async (e) => { e.preventDefault(); const c = /cs_(live|test)_[A-Za-z0-9]+/.exec($("code").value)?.[0]; if (!c) return say("The code starts with cs_live", true); code = c; const p = await paid(); if (!p.paid) return say(p.refunded ? "This payment was paid back, so the code has ended" : "We do not know this code. It starts with cs_live", true); try { localStorage.setItem(KEY, c); } catch {} hand(); });
