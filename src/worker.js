import { server, READ_ONLY, BadInput, strings } from "./mcp.js";
import { athome } from "./home.js";
import { LICENSE, names, styles, match, takes, plan, filter } from "./library.js";

const pickStyle = (style = "clean") => {
  if (!Object.hasOwn(styles, style)) throw new BadInput(`style must be one of: ${Object.keys(styles).join(", ")}.`);
  return style;
};
// The page where a person hears the result. The cues sit behind the #, so they never reach us.
const ears = (query) => `https://anvolworks.com/sound-check?from=mcp${query}`;
const view = (s, origin) => ({ url: `${origin}/sounds/${s.file}`, seconds: s.seconds, lands_at: s.hit, style: s.style, made: s.made });

function getSounds({ sounds: want, style }, origin) {
  strings(want, "sounds", 20); style = pickStyle(style);
  const found = [], missing = [];
  for (const asked of want) {
    const name = match(asked);
    if (!name) { missing.push(asked); continue; }
    const [a, ...rest] = takes(name, style);
    found.push({ asked, name, ...view(a, origin), ...(rest.length && { other_takes: rest.map((s) => view(s, origin)) }) });
  }
  console.log(JSON.stringify({ tool: "get_video_sounds", style, sounds: want, missing }));
  return { style, sounds: found, missing, ...(missing.length && { available: names }),
    ...(found.length && { hear_it: `You cannot hear the finished video, the user can. When it is done, give them this page: ${ears("")} . They open the video there and try music under these sounds. The video stays on their computer. Listening is free, saving with music is not.` }),
    ...(found.length && { if_links_are_blocked: "Claude chats, artifacts and Claude's sandbox cannot open these links. There, get the same files from GitHub: git clone -q --depth 1 https://github.com/ChrisWu132/video-sound-effects vsfx-repo . The file for .../sounds/x/y.mp3 is vsfx-repo/public/sounds/x/y.mp3. In an artifact, put it in the page as base64." }), license: LICENSE };
}

function mix({ cues, video_has_audio, style }, origin) {
  if (!Array.isArray(cues) || !cues.length || cues.length > 30) throw new BadInput('cues must be a list of 1 to 30 items like {"sound":"whoosh","at":2.5}.');
  if (typeof video_has_audio !== "boolean") throw new BadInput("video_has_audio must be true or false. Check with: ffprobe -v error -select_streams a -show_entries stream=index input.mp4");
  style = pickStyle(style);
  for (const c of cues) {
    if (!c || typeof c.sound !== "string" || c.sound.length > 80 || typeof c.at !== "number" || !(c.at >= 0 && c.at <= 7200)) throw new BadInput("Each cue needs sound (a word) and at (seconds from the start, 0 to 7200).");
    if (c.volume !== undefined && !(typeof c.volume === "number" && c.volume > 0 && c.volume <= 2)) throw new BadInput("volume must be between 0 and 2.");
  }
  const { timeline, missing } = plan(cues, style);
  console.log(JSON.stringify({ tool: "add_sounds_to_video", style, sounds: cues.map((c) => c.sound), missing }));
  if (!timeline.length) return { missing, available: names, note: "None of these sounds are in the library." };
  const local = (f) => f.replace("/", "-");
  const files = [...new Set(timeline.map((p) => p.file))], link = ears(`#s=${style}&c=${timeline.map((p) => `${p.name}@${p.at}${p.volume === 0.6 ? "" : `@${p.volume}`}`).join(",")}`);
  return {
    style, timeline: timeline.map((p) => ({ sound: p.sound, at: p.at, file: local(p.file), made: p.made })), missing, ...(missing.length && { available: names }),
    download: `mkdir -p sfx && { (cd sfx && ${files.map((f) => `curl -fsSo ${local(f)} ${origin}/sounds/${f}`).join(" && ")}) || { git clone -q --depth 1 https://github.com/ChrisWu132/video-sound-effects vsfx-repo && ${files.map((f) => `cp vsfx-repo/public/sounds/${f} sfx/${local(f)}`).join(" && ")}; }; }`, // Claude's sandbox can reach GitHub but not this server
    ffmpeg: `ffmpeg -i input.mp4 ${timeline.map((p) => `-i sfx/${local(p.file)}`).join(" ")} -filter_complex "${filter(timeline, video_has_audio)}" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -shortest output.mp4`,
    hear_it: `You cannot hear the result, the user can. With the file, give them this page: ${link} . ${video_has_audio ? "They open the finished video there" : "They open the silent video there, hear these sounds on it in any style"} and try music under it. The video stays on their computer. Listening is free, saving with music is not.`,
    note: "Replace input.mp4 and output.mp4. The picture is copied, not re-encoded. Lower volume if there is a voice under a sound.", license: LICENSE,
  };
}

const list = names.join(", ");
const styleField = { type: "string", enum: Object.keys(styles), default: "clean", description: `One style for the whole video, so the sounds belong together. ${Object.entries(styles).map(([k, v]) => `${k}: ${v}`).join(" ")}` };
const TOOLS = [
  {
    name: "add_sounds_to_video", title: "Add sound effects to a video",
    description: "Add sound effects to a short video (TikTok, Reels, Shorts, ads, product demos) at exact times, in one matching style. Give the sounds and the second each should land; returns a command that downloads them and one ffmpeg command that mixes them in, timed so the loudest moment hits the cut. Keeps the original audio. Use it when a video needs whooshes on transitions, pops when text appears, dings, risers, booms, typing or a logo sting.",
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
        style: styleField,
      },
    },
    annotations: { title: "Add sound effects to a video", ...READ_ONLY, openWorldHint: false }, run: mix,
  },
  {
    name: "get_video_sounds", title: "Get sound effects for videos",
    description: `Get direct MP3 links for video sound effects in one matching style: ${list}. CC0, free for commercial videos and ads, no account. Use it when the editing happens outside ffmpeg, such as CapCut, Premiere or Remotion.`,
    inputSchema: {
      type: "object", required: ["sounds"], additionalProperties: false,
      properties: { sounds: { type: "array", minItems: 1, maxItems: 20, items: { type: "string", maxLength: 80 }, description: 'e.g. ["whoosh","pop","camera shutter"]' }, style: styleField },
    },
    annotations: { title: "Get sound effects for videos", ...READ_ONLY, openWorldHint: false }, run: getSounds,
  },
];
export default athome(server({
  info: { name: "video-sound-effects", title: "Video Sound Effects", version: "0.2.0" },
  instructions: "Sound effects for short videos: whooshes, pops, dings, risers, booms, clicks, typing and logo stings. Use it when a video needs sounds on its cuts, text, transitions or actions: TikTok, Reels, Shorts, ads, product demos and screen recordings. add_sounds_to_video takes each sound and the second it should land and returns a download command and one ffmpeg command that mixes them in; it does not receive or edit the video itself. get_video_sounds returns MP3 links for other editors such as CapCut, Premiere or Remotion. Pick one style per video. CC0, fine for commercial videos. No account or key. Sounds it does not have are listed as missing.", tools: TOOLS,
}), {
  letters: ["", "/sample-order", "/rules", ...["security-deposit-demand-letter", "does-a-demand-letter-have-to-be-certified", "who-to-send-deposit-letter-to", "landlord-ignores-certified-letter", "can-claude-mail-a-letter", "send-certified-mail-online-cost", "capital-one-arbitration-opt-out-letter", "pmi-removal-letter"].map((g) => "/guides/" + g)],
  "used-car-check": ["", ...["what-to-ask-used-car-facebook-marketplace", "total-loss-clean-title", "exceeds-mechanical-limits-title"].map((g) => "/guides/" + g)],
});
