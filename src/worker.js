import { server, READ_ONLY, BadInput, strings } from "./mcp.js";
import sounds from "./sounds.js";

const LICENSE = "CC0 1.0 (public domain). Free for commercial videos and ads, no credit required.";
const WORDS = {
  whoosh: "whoosh woosh swoosh transition cut fly 转场 呼啸", swipe: "swipe slide scroll 滑动", riser: "riser rise build buildup suspense tension uplifter 上升 铺垫",
  boom: "boom bass impact drop hit cinematic thud 低音 重击", pop: "pop bubble appear text sticker 弹出 冒泡", ding: "ding bell notification chime alert 叮 提示",
  success: "success win correct yes tada 成功 正确", fail: "fail wrong error no incorrect sad 失败 错误", click: "click mouse tap button 点击", typing: "typing keyboard type keys 打字 键盘",
  cash: "cash register money sale kaching chaching 收银 赚钱", coins: "coins coin change 硬币 金币", page_turn: "page turn paper book flip 翻页", punch: "punch slap smack fight 拳 打",
  glass_hit: "glass clink 玻璃", glitch: "glitch digital static distortion 故障", scratch: "scratch record stop 刮", shutter: "shutter camera photo snapshot 快门 拍照",
  tick: "tick clock timer countdown 滴答", footsteps: "footsteps footstep walk 脚步", door_close: "door slam close 关门",
};
const norm = (s) => String(s).toLowerCase().replace(/[^a-z\u4e00-\u9fff]+/g, " ").trim();
const stem = (w) => w.replace(/(ing|es|s)$/, "");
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
const NAMES = Object.keys(sounds);
const view = (s, origin) => ({ url: `${origin}/sounds/${s.file}`, seconds: s.seconds, made: s.made });

function getSounds({ sounds: want }, origin) {
  strings(want, "sounds", 20);
  const found = [], missing = [];
  for (const asked of want) {
    const name = match(asked);
    if (!name) { missing.push(asked); continue; }
    const [a, ...rest] = sounds[name];
    found.push({ asked, name, ...view(a, origin), ...(rest.length && { other_takes: rest.map((s) => view(s, origin)) }) });
  }
  console.log(JSON.stringify({ tool: "get_video_sounds", sounds: want, missing }));
  return { sounds: found, missing, ...(missing.length && { available: NAMES }), license: LICENSE };
}

function mix({ cues, video_has_audio }, origin) {
  if (!Array.isArray(cues) || !cues.length || cues.length > 30) throw new BadInput('cues must be a list of 1 to 30 items like {"sound":"whoosh","at":2.5}.');
  if (typeof video_has_audio !== "boolean") throw new BadInput("video_has_audio must be true or false. Check with: ffprobe -v error -select_streams a -show_entries stream=index input.mp4");
  const missing = [], used = {}, plan = [];
  for (const c of cues) {
    if (!c || typeof c.sound !== "string" || c.sound.length > 80 || typeof c.at !== "number" || !(c.at >= 0 && c.at <= 7200)) throw new BadInput("Each cue needs sound (a word) and at (seconds from the start, 0 to 7200).");
    if (c.volume !== undefined && !(typeof c.volume === "number" && c.volume > 0 && c.volume <= 2)) throw new BadInput("volume must be between 0 and 2.");
    const name = match(c.sound);
    if (!name) { missing.push(c.sound); continue; }
    const takes = sounds[name], s = takes[(used[name] = (used[name] ?? -1) + 1) % takes.length];
    // Start early so the loudest moment, not the file start, lands on the cue.
    const early = Math.min(s.hit, c.at);
    plan.push({ s, ms: Math.round((c.at - early) * 1000), vol: c.volume ?? 0.6, asked: c.sound, at: c.at });
  }
  console.log(JSON.stringify({ tool: "add_sounds_to_video", sounds: cues.map((c) => c.sound), missing }));
  if (!plan.length) return { missing, available: NAMES, note: "None of these sounds are in the library." };
  const files = [...new Set(plan.map((p) => p.s.file))];
  const parts = plan.map((p, i) => `[${i + 1}:a]aresample=48000,volume=${p.vol},adelay=${p.ms}:all=1[s${i}]`);
  const bed = video_has_audio ? "[0:a]aresample=48000[v0];" : "";
  const inputs = (video_has_audio ? "[v0]" : "") + plan.map((_, i) => `[s${i}]`).join("");
  const n = plan.length + (video_has_audio ? 1 : 0);
  return {
    timeline: plan.map((p) => ({ sound: p.asked, at: p.at, file: p.s.file, made: p.s.made })), missing, ...(missing.length && { available: NAMES }),
    download: `mkdir -p sfx && cd sfx && ${files.map((f) => `curl -fsSO ${origin}/sounds/${f}`).join(" && ")} && cd ..`,
    ffmpeg: `ffmpeg -i input.mp4 ${plan.map((p) => `-i sfx/${p.s.file}`).join(" ")} -filter_complex "${bed}${parts.join(";")};${inputs}amix=inputs=${n}:normalize=0:duration=longest,alimiter=limit=0.95:level=0,apad[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -shortest output.mp4`,
    note: "Replace input.mp4 and output.mp4. The picture is copied, not re-encoded. Lower volume if there is a voice under a sound.", license: LICENSE,
  };
}

const list = NAMES.join(", ");
const TOOLS = [
  {
    name: "add_sounds_to_video", title: "Add sound effects to a video",
    description: "Add sound effects to a short video (TikTok, Reels, Shorts, ads, product demos) at exact times. Give the sounds and the second each should land; returns a command that downloads them and one ffmpeg command that mixes them in, timed so the loudest moment hits the cut. Keeps the original audio. Use it when a video needs whooshes on transitions, pops when text appears, dings, risers, booms or a camera shutter.",
    inputSchema: {
      type: "object", required: ["cues", "video_has_audio"], additionalProperties: false,
      properties: {
        cues: {
          type: "array", minItems: 1, maxItems: 30, description: 'What should be heard and when, e.g. [{"sound":"whoosh","at":2.5},{"sound":"pop","at":3.1}].',
          items: {
            type: "object", required: ["sound", "at"], additionalProperties: false,
            properties: {
              sound: { type: "string", maxLength: 80, description: `One of: ${list}. Plain words work too.` },
              at: { type: "number", minimum: 0, maximum: 7200, description: "Second in the video where the sound should hit." },
              volume: { type: "number", exclusiveMinimum: 0, maximum: 2, default: 0.6, description: "1 is full level. Use about 0.3 under a voice." },
            },
          },
        },
        video_has_audio: { type: "boolean", description: "Whether the video file already has an audio track." },
      },
    },
    annotations: { title: "Add sound effects to a video", ...READ_ONLY, openWorldHint: false }, run: mix,
  },
  {
    name: "get_video_sounds", title: "Get sound effects for videos",
    description: `Get direct MP3 links for common video sound effects: ${list}. CC0, free for commercial videos and ads, no account. Use it when the editing happens outside ffmpeg, such as CapCut, Premiere or Remotion.`,
    inputSchema: {
      type: "object", required: ["sounds"], additionalProperties: false,
      properties: { sounds: { type: "array", minItems: 1, maxItems: 20, items: { type: "string", maxLength: 80 }, description: 'e.g. ["whoosh","pop","camera shutter"]' } },
    },
    annotations: { title: "Get sound effects for videos", ...READ_ONLY, openWorldHint: false }, run: getSounds,
  },
];
export default server({
  info: { name: "video-sound-effects", title: "Video Sound Effects", version: "0.1.0" },
  instructions: "Sound effects for short videos. add_sounds_to_video returns a ready ffmpeg command.", tools: TOOLS,
});
