#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { basename, dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { filter, match, names, plan, scoreMoments, styles, takes } from "./src/library.js";
import { listen } from "./src/listen.js";
import { frames, moments } from "./src/watch.js";

const SOUNDS = join(dirname(fileURLToPath(import.meta.url)), "public/sounds");
const HELP = `Sound effects for videos, in one matching style. Free for commercial use (CC0).

  video-sound-effects score video.mp4 [--style clean] [--cue pop@3.2]...
      Finds cuts, slides, text popping in, typing and clicks, puts sounds on
      them and writes video-sound.mp4. Sounds step back under a voice.
      --cue name@seconds[@volume]  add a sound where you want it (repeatable)
                                   typing@0.4-1.6 stops it at 1.6
      --no-auto                    only use your own cues
      --volume 0.5                 one fixed level, instead of fitting the voice or music
      --track                      also write the sounds alone, as video-effects.wav
      --out file.mp4               where to write
      --dry-run                    show the timeline, write nothing
  video-sound-effects add whoosh pop ding [--style playful] [--out sounds]
      Copies the files into your project.
  video-sound-effects list [--style clean]
      Every sound with its length, and every style.

Styles: ${Object.keys(styles).join(", ")}`;
const stop = (m) => { console.error(m); process.exit(1); };
let o, words;
try {
  ({ values: o, positionals: words } = parseArgs({ allowPositionals: true, options: { style: { type: "string", default: "clean" }, cue: { type: "string", multiple: true, default: [] }, "no-auto": { type: "boolean" }, track: { type: "boolean" }, volume: { type: "string" }, out: { type: "string" }, "dry-run": { type: "boolean" }, help: { type: "boolean", short: "h" } } }));
} catch (e) { stop(e.message); }
const [command, ...rest] = words;
if (o.help || !command) { console.log(HELP); process.exit(0); }
if (!Object.hasOwn(styles, o.style)) stop(`Unknown style "${o.style}". Use one of: ${Object.keys(styles).join(", ")}`);
const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.error?.code === "ENOENT") stop(`${cmd} is not installed. Get ffmpeg from https://ffmpeg.org/download.html`);
  if (r.status) stop(`${cmd} failed:\n${(r.stderr || "").trim().slice(-800)}`);
  return r.stdout;
};

if (command === "list") {
  console.log(`Sounds, with the length of each take in the ${o.style} style`);
  for (const n of names) console.log(`  ${n.padEnd(13)} ${takes(n, o.style).map((s) => `${s.seconds} s`).join(", ")}`);
  console.log("\nStyles");
  for (const [k, v] of Object.entries(styles)) console.log(`  ${k.padEnd(10)} ${v}`);
} else if (command === "add") {
  if (!rest.length) stop("Which sounds? Example: video-sound-effects add whoosh pop ding");
  const out = o.out || "sounds", bad = rest.filter((w) => !match(w));
  if (bad.length) stop(`Not in the library: ${bad.join(", ")}\nThere is: ${names.join(", ")}`);
  mkdirSync(out, { recursive: true });
  for (const name of new Set(rest.map(match))) for (const s of takes(name, o.style)) {
    const from = join(SOUNDS, s.file), to = join(out, `${s.style}-${basename(s.file)}`);
    if (existsSync(to) && !readFileSync(to).equals(readFileSync(from))) stop(`${to} exists and is different. Move it, or choose another folder with --out.`);
    copyFileSync(from, to); console.log(`${to}  ${s.seconds} s, peak at ${s.hit} s${s.style !== o.style ? `  (${s.style}: no ${o.style} version)` : ""}`);
  }
} else if (command === "score") {
  const safe = (f) => (f?.startsWith("-") ? `./${f}` : f); // ffmpeg reads a leading dash as an option
  const video = safe(rest[0]);
  if (!video || !existsSync(video)) stop(video ? `No such file: ${video}` : "Which video? Example: video-sound-effects score demo.mp4");
  const info = JSON.parse(run("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=index,codec_type,width,height:stream_disposition=attached_pic:stream_side_data=rotation", "-of", "json", video]));
  const picture = info.streams.find((s) => s.codec_type === "video" && !s.disposition?.attached_pic), duration = Number(info.format.duration);
  if (!picture) stop("That file has no picture.");
  // A phone stores a tall video lying down and says how far to turn it.
  if (picture.side_data_list?.some((d) => Math.abs(d.rotation) % 180 === 90)) [picture.width, picture.height] = [picture.height, picture.width];
  const hasAudio = info.streams.some((s) => s.codec_type === "audio"), fixed = o.volume !== undefined, volume = fixed ? Number(o.volume) : 0.9;
  if (!(volume > 0 && volume <= 2)) stop("--volume must be between 0 and 2.");
  const own = o.cue.map((c) => {
    const [name, when, v] = c.split("@"), [at, until] = (when || "").split("-");
    if (!match(name) || !at || !(Number(at) >= 0) || (until !== undefined && !(Number(until) > Number(at))) || (v !== undefined && !(Number(v) > 0 && Number(v) <= 2))) stop(`Cannot read --cue ${c}. Write it like pop@3.2, pop@3.2@0.4 or typing@0.4-1.6.`);
    if (Number(at) > duration - 0.05) stop(`--cue ${c} is at or after the end of the video (${duration.toFixed(1)} s).`);
    return { sound: name, at: Number(at), ...(until && { until: Number(until) }), ...(v && { volume: Number(v) }) };
  });
  let auto = [];
  if (!o["no-auto"]) {
    const seen = moments(await frames(video, picture).catch((e) => stop(e.code === "ENOENT" ? "ffmpeg is not installed. Get it from https://ffmpeg.org/download.html" : `ffmpeg failed:\n${e.message}`)));
    // Your own cue wins over a guess at the same moment.
    auto = scoreMoments(seen.filter((m) => m.at < duration - 0.05), duration).filter((c) => !own.some((x) => Math.abs(x.at - c.at) < 0.25)).map((c) => ({ ...c, auto: true, volume: (c.volume ?? 1) * volume }));
    if (!auto.length && !own.length) stop("Found no moments in this video that clearly want a sound. Say where they go, for example: --cue whoosh@2 --cue pop@3.5");
  }
  const cues = [...own, ...auto].sort((a, b) => a.at - b.at), { timeline } = plan(cues, o.style, volume);
  if (!timeline.length) stop("Nothing to add. Give at least one --cue.");
  const heard = hasAudio && !fixed ? listen(video) : null, time = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
  timeline.forEach((p, i) => {
    if (!heard || (!cues[i].auto && cues[i].volume)) return; // a level you gave stays as it is
    const end = p.until ?? p.start + p.seconds - p.skip, share = heard.busy(p.start, end);
    p.under = share >= 0.3 || share * (end - p.start) >= 0.2;
    p.volume = Math.round(p.volume * heard.level * (p.under ? 0.35 : 0.8) * 1000) / 1000;
  });
  for (const p of timeline) console.log(`${p.at.toFixed(2).padStart(7)} s  ${p.name.padEnd(12)} ${p.file}  (${p.seconds} s long${p.until ? `, stops at ${p.until}` : ""}${p.under ? ", quieter: a voice or music is there" : ""})`);
  // What is worth a person's ear first: the loudest moment, sounds under a voice, and the least certain guesses.
  const why = [
    [(p) => p.name === "boom", "the biggest sound in the video; too much?"],
    [(p, i) => cues[i].kind === "click", "placed as a click, because a pointer stopped there; is it one?"],
    [(p) => p.under, "under a voice or music; can you still follow the words?"],
    [(p, i) => cues[i].kind === "typing", "placed as typing; does it stop with the last letter?"],
    [(p, i) => cues[i].kind === "appear", "something appears here; does it need a sound?"],
    [() => true, "does it land with the picture?"],
  ], check = new Map();
  for (const [is, text] of why) timeline.filter(is).slice(0, 2).forEach((p) => { if (check.size < 5 && !check.has(p.at)) check.set(p.at, `${time(p.at)}  ${p.name}: ${text}`); });
  if (check.size) console.log(`\nListen to these first:\n${[...check].sort(([a], [b]) => a - b).map(([, text]) => `  ${text}`).join("\n")}`);
  if (o["dry-run"]) process.exit(0);
  const out = safe(o.out ? (extname(o.out) ? o.out : `${o.out}.mp4`) : join(dirname(video), `${basename(video, extname(video))}-sound.mp4`));
  const track = o.track && safe(join(dirname(out), `${basename(out, extname(out)).replace(/-sound$/, "")}-effects.wav`));
  for (const f of [out, track]) if (f && existsSync(f)) stop(`${f} already exists. Choose another name with --out.`);
  const inputs = ["-v", "error", "-n", "-i", video, ...timeline.flatMap((p) => ["-i", join(SOUNDS, p.file)]), "-filter_complex"];
  run("ffmpeg", [...inputs, filter(timeline, hasAudio), "-map", `0:${picture.index}`, "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", String(duration), out]);
  if (track) run("ffmpeg", [...inputs, filter(timeline, false), "-map", "[a]", "-c:a", "pcm_s24le", "-t", String(duration), track]);
  console.log(`\nWrote ${out}${track ? `\nWrote ${track}  (the sounds alone, starts at 0:00 like the video)` : ""}\n\nHear it with music: https://anvolworks.com/sound-check?from=cli  (the video stays on your computer; listening is free, saving with music is $9 once)`);
} else stop(`Unknown command "${command}".\n\n${HELP}`);
