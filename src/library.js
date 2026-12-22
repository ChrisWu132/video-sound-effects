// The library without any server or file access: used by the MCP server, the command line and npm users.
import recorded from "./sounds.js";
import { sets, styles as made } from "./styles.js";

export const HOST = "https://anvolworks.com";
export const LICENSE = "CC0 1.0 (public domain). Free for commercial videos and ads, no credit required.";
export const styles = { ...made, recorded: "Real recordings from Kenney where they exist: paper, coins, bells, doors, footsteps. The rest comes from the clean set." };
const WORDS = {
  whoosh: "whoosh woosh swoosh transition cut fly 转场 呼啸", swipe: "swipe slide scroll 滑动", zoom: "zoom push punch-in magnify 放大 推近",
  riser: "riser rise build buildup suspense tension uplifter 上升 铺垫", reverse: "reverse reversed suck rewind backwards 倒放 吸入",
  boom: "boom bass impact cinematic explosion 低音 重击", hit: "hit thud thump bump knock slam 撞 砸", drop: "drop sub fall falling down 下坠 掉落",
  pop: "pop bubble appear text sticker 弹出 冒泡", click: "click mouse tap button press 点击", tick: "tick clock timer ticking 滴答", typing: "typing keyboard type keys 打字 键盘",
  ding: "ding bell chime 叮 铃", notification: "notification notify alert message ping 提示 通知 消息", success: "success win correct yes tada done complete 成功 正确 完成",
  fail: "fail wrong error no incorrect sad 失败 错误", sparkle: "sparkle magic shine glitter twinkle shimmer 闪光 魔法", logo: "logo sting stinger intro outro brand reveal 片头 片尾 标志",
  cash: "cash register money sale kaching chaching price 收银 赚钱", shutter: "shutter camera photo snapshot screenshot 快门 拍照", glitch: "glitch digital static distortion 故障",
  scratch: "scratch record stop 刮", page_turn: "page turn paper book flip 翻页", countdown: "countdown count 3-2-1 beep 倒计时 倒数",
  coins: "coins coin change 硬币 金币", punch: "punch slap smack fight 拳 打", glass_hit: "glass clink 玻璃", footsteps: "footsteps footstep walk 脚步", door_close: "door close 关门",
};
export const names = Object.keys(WORDS);

const norm = (s) => String(s).toLowerCase().replace(/[^a-z\u4e00-\u9fff]+/g, " ").trim();
const stem = (w) => w.replace(/(ing|es|s)$/, "");
/** "camera shutter" -> "shutter". Null when nothing fits. */
export function match(text) {
  const t = norm(text), ws = t.split(" ").map(stem);
  let best = null, top = 0;
  for (const [name, words] of Object.entries(WORDS)) {
    const own = norm(name).split(" ").map(stem), syn = words.split(" ");
    let n = 0;
    for (const w of ws) n += own.includes(w) ? 3 : syn.some((s) => stem(s) === w) ? 1 : 0;
    if (syn.some((s) => /[\u4e00-\u9fff]/.test(s) && t.includes(s))) n += 2;
    if (n > top) [best, top] = [name, n];
  }
  return best;
}
/** All takes of a sound: [{ file, seconds, hit, style, made }]. `hit` is the second that should land on the cut. */
export function takes(name, style = "clean") {
  const own = style !== "recorded" && sets[style]?.[name];
  if (own) return own.map((s) => ({ ...s, style, made: "synthesized" }));
  // Older files that were synthesized stay online for old links, but are not offered as recordings.
  if (recorded[name] && recorded[name][0].made !== "synthesized") return recorded[name].map((s) => ({ ...s, style: "recorded" }));
  return sets.clean[name].map((s) => ({ ...s, style: "clean", made: "synthesized" }));
}
/** One sound by plain words, with a link. */
export function sound(text, { style = "clean", take = 1, host = HOST } = {}) {
  const name = match(text); if (!name) return null;
  if (!Number.isInteger(take) || take < 1) throw new RangeError("take must be 1 or higher");
  const all = takes(name, style), s = all[(take - 1) % all.length];
  return { name, ...s, url: `${host}/sounds/${s.file}` };
}
/** Turn [{ sound, at, until?, volume? }] into exact file starts, so the hit lands on the moment. `until` stops a sound early. */
export function plan(cues, style = "clean", volume = 0.6) {
  const used = {}, timeline = [], missing = [];
  for (const c of cues) {
    const name = match(c.sound);
    if (!name) { missing.push(c.sound); continue; }
    const all = takes(name, style), turn = all[(used[name] = (used[name] ?? -1) + 1) % all.length];
    const need = c.until === undefined ? 0 : c.until - c.at + turn.hit; // a stretch needs a take that is long enough
    const s = turn.seconds >= need ? turn : [...all].sort((a, b) => b.seconds - a.seconds)[0];
    const hit = name === "typing" && c.until !== undefined ? 0 : s.hit; // typing starts with the first letter, not with its loudest key
    timeline.push({ sound: c.sound, name, at: c.at, start: Math.round(Math.max(0, c.at - hit) * 1000) / 1000, skip: Math.round(Math.max(0, hit - c.at) * 1000) / 1000, ...(c.until !== undefined && { until: c.until }), volume: c.volume ?? volume, seconds: s.seconds, file: s.file, style: s.style, made: s.made });
  }
  return { timeline, missing };
}
/** ffmpeg filter for a timeline: input 0 is the video, inputs 1.. are the sounds in order. */
export function filter(timeline, videoHasAudio) {
  // Too close to the beginning for a run-up: skip the first part of the sound, so it still lands on time.
  const parts = timeline.map((p, i) => `[${i + 1}:a]${p.skip ? `atrim=start=${p.skip},asetpts=PTS-STARTPTS,` : ""}aresample=48000,aformat=channel_layouts=stereo,${p.until === undefined ? "" : `${p.name === "typing" && p.until - p.start > p.seconds - p.skip ? `aloop=loop=-1:size=${Math.floor((p.seconds - p.skip) * 48000)},atrim=end=${(p.until - p.start).toFixed(3)},` : ""}afade=t=out:st=${Math.max(0, p.until - p.start - 0.04).toFixed(3)}:d=0.04,`}volume=${p.volume},adelay=${Math.round(p.start * 1000)}:all=1[s${i}]`);
  const bed = videoHasAudio ? ["[0:a]aresample=48000:async=1:first_pts=0,aformat=channel_layouts=stereo[v0]"] : [];
  return `${[...bed, ...parts].join(";")};${videoHasAudio ? "[v0]" : ""}${timeline.map((_, i) => `[s${i}]`).join("")}amix=inputs=${timeline.length + bed.length}:normalize=0:duration=longest,alimiter=limit=0.95:level=0,apad[a]`;
}
/** Choose sounds for detected picture changes: [{ at, score }]. */
export function scoreCuts(cuts, duration) {
  const cues = []; let last = -9;
  const middle = cuts.filter((c) => duration >= 8 && c.at >= Math.max(2.2, duration * 0.35) && c.at <= duration * 0.9);
  const big = middle.sort((a, b) => b.score - a.score)[0];
  for (const c of [...cuts].sort((a, b) => a.at - b.at)) {
    if (c === big) { cues.push({ sound: "riser", at: c.at, volume: 0.6 }, { sound: "boom", at: c.at }); last = c.at; continue; }
    if (big && c.at < big.at && big.at - c.at < 0.35) continue;
    if (c.at - last < 0.35) continue; // a flurry of cuts gets one sound, not a machine gun
    cues.push({ sound: c.at - last < 0.9 ? "swipe" : "whoosh", at: c.at }); last = c.at;
  }
  return cues;
}
/** Choose sounds for what was seen: cuts, slides, things appearing, typing and clicks. Leaves out what would crowd. */
export function scoreMoments(seen, duration) {
  const big = scoreCuts(seen.filter((m) => m.kind === "cut" || m.kind === "slide").map((m) => ({ at: m.at, score: m.score ?? 0.3 })), duration);
  const small = { appear: { sound: "pop", volume: 0.7 }, click: { sound: "click", volume: 0.8 }, typing: { sound: "typing", volume: 0.5 } }, cues = [...big];
  // A click says more than a pop, so it is placed first.
  for (const kind of ["typing", "click", "appear"]) for (const m of seen) {
    if (m.kind !== kind) continue;
    if (kind !== "typing" && cues.some((c) => (c.sound !== "typing" && Math.abs(c.at - m.at) < 0.2) || (c.until && m.at > c.at && m.at < c.until))) continue;
    if (kind === "appear" && cues.filter((c) => Math.abs(c.at - m.at) < 2.5).length >= 7) continue;
    cues.push({ ...small[kind], at: m.at, ...(m.until && { until: m.until }), kind });
  }
  return cues.sort((a, b) => a.at - b.at);
}
