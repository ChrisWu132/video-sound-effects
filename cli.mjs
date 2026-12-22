#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { basename, dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { filter, match, names, plan, scoreCuts, styles, takes } from "./src/library.js";

const SOUNDS = join(dirname(fileURLToPath(import.meta.url)), "public/sounds");
const HELP = `Sound effects for videos, in one matching style. Free for commercial use (CC0).

  video-sound-effects score video.mp4 [--style clean] [--cue pop@3.2]...
      Finds the cuts, puts sounds on them and writes video-sound.mp4.
      --cue name@seconds[@volume]  add a sound where you want it (repeatable)
                                   typing@0.4-1.6 stops it at 1.6
      --no-auto                    only use your own cues
      --volume 0.5                 level of the sounds (default 0.9, or 0.3 if the video has audio)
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
  ({ values: o, positionals: words } = parseArgs({ allowPositionals: true, options: { style: { type: "string", default: "clean" }, cue: { type: "string", multiple: true, default: [] }, "no-auto": { type: "boolean" }, volume: { type: "string" }, out: { type: "string" }, "dry-run": { type: "boolean" }, help: { type: "boolean", short: "h" } } }));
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
  const info = JSON.parse(run("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=codec_type", "-of", "json", video]));
  const kinds = info.streams.map((s) => s.codec_type), duration = Number(info.format.duration);
  if (!kinds.includes("video")) stop("That file has no picture.");
  const hasAudio = kinds.includes("audio"), volume = o.volume === undefined ? (hasAudio ? 0.3 : 0.9) : Number(o.volume);
  if (!(volume > 0 && volume <= 2)) stop("--volume must be between 0 and 2.");
  const own = o.cue.map((c) => {
    const [name, when, v] = c.split("@"), [at, until] = (when || "").split("-");
    if (!match(name) || !at || !(Number(at) >= 0) || (until !== undefined && !(Number(until) > Number(at))) || (v !== undefined && !(Number(v) > 0 && Number(v) <= 2))) stop(`Cannot read --cue ${c}. Write it like pop@3.2, pop@3.2@0.4 or typing@0.4-1.6.`);
    if (Number(at) > duration - 0.05) stop(`--cue ${c} is at or after the end of the video (${duration.toFixed(1)} s).`);
    return { sound: name, at: Number(at), ...(until && { until: Number(until) }), ...(v && { volume: Number(v) }) };
  });
  let auto = [];
  if (!o["no-auto"]) {
    const text = run("ffmpeg", ["-v", "error", "-i", video, "-an", "-vf", "scale=320:-2,select='gt(scene,0.25)',metadata=print:file=-", "-f", "null", "-"]);
    const cuts = [...text.matchAll(/pts_time:([\d.]+)[\s\S]*?scene_score=([\d.]+)/g)].map((m) => ({ at: Number(m[1]), score: Number(m[2]) }));
    // Your own cue wins over a guess at the same moment.
    auto = scoreCuts(cuts, duration).filter((c) => !own.some((x) => Math.abs(x.at - c.at) < 0.25)).map((c) => ({ ...c, ...(c.volume && { volume: c.volume * volume }) }));
    if (!cuts.length && !own.length) stop("Found no cuts in this video. Say where the sounds go, for example: --cue whoosh@2 --cue pop@3.5");
  }
  const { timeline } = plan([...own, ...auto].sort((a, b) => a.at - b.at), o.style, volume);
  if (!timeline.length) stop("Nothing to add. Give at least one --cue.");
  for (const p of timeline) console.log(`${p.at.toFixed(2).padStart(7)} s  ${p.name.padEnd(12)} ${p.file}  (${p.seconds} s long${p.until ? `, stops at ${p.until}` : ""})`);
  if (o["dry-run"]) process.exit(0);
  const out = safe(o.out || join(dirname(video), `${basename(video, extname(video))}-sound.mp4`));
  if (existsSync(out)) stop(`${out} already exists. Choose another name with --out.`);
  run("ffmpeg", ["-v", "error", "-n", "-i", video, ...timeline.flatMap((p) => ["-i", join(SOUNDS, p.file)]), "-filter_complex", filter(timeline, hasAudio), "-map", "0:v:0", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", String(duration), out]);
  console.log(`\nWrote ${out}`);
} else stop(`Unknown command "${command}".\n\n${HELP}`);
