# Video Sound Effects

Put sound on a silent video with one command.

```bash
npx video-sound-effects score demo.mp4 --style clean
```

It finds the cuts, slides, text popping in, typing and clicks, puts a sound on each, and writes `demo-sound.mp4`. Everything runs on your computer, with no AI model to download and no account. Everything comes from one style, so it sounds like one video and not a folder of downloads. The picture is copied, never re-encoded. Needs Node 20 and ffmpeg.

**[Hear before and after](https://anvolworks.com/guides/add-sound-effects-to-silent-video)** · [Hear the styles](https://anvolworks.com) · [Watch the 12-second example, sound on](https://anvolworks.com/launch.mp4)

[![Every sound sits on the moment it belongs to](docs/page.png)](https://anvolworks.com)

In Claude Code, install it as a plugin and just ask for sound:

```
/plugin install video-sound-effects --marketplace ChrisWu132/video-sound-effects
```

| Style | For |
|---|---|
| `clean` | Product demos, SaaS launches, tutorials |
| `cinematic` | Trailers, reveals, dramatic edits |
| `playful` | TikTok, memes, food, casual apps |
| `retro` | Games, pixel art, nostalgia |
| `warm` | Vlogs, travel, lifestyle, craft |
| `recorded` | Real recordings where they exist: paper, coins, bells, doors, footsteps |

24 sounds in each of the five synthesized styles, two takes each: whoosh, swipe, zoom, riser, reverse, boom, hit, drop, pop, click, tick, typing, ding, notification, success, fail, sparkle, logo, cash, shutter, glitch, scratch, page turn, countdown. Coins, punch, glass, footsteps and door are recordings only.

## Say exactly where

It sees movement, not meaning. A price, a finished task or the logo needs you, and so does anything it missed:

```bash
npx video-sound-effects score demo.mp4 --cue pop@3.2 --cue click@5.1 --cue logo@8.5@0.4
```

The command prints what it placed and up to five moments to listen to first. `name@second@volume`. `typing@0.4-1.6` stops the typing at 1.6. Use `--no-auto` for only your own cues and `--dry-run` to see the timeline first.

## With a voice or music

Sounds get quieter where the video already has a voice or music, and match how loud it was recorded. Nothing to set.

```bash
npx video-sound-effects score talk.mp4 --track
```

`--track` also writes `talk-effects.wav`: the sounds alone, starting at 0:00, to drop into Premiere, CapCut or DaVinci.

## What it finds

We generated twenty screen recordings, each with typing, a cursor press, two notices, a slide and a title. It found 119 of the 120 moments and added nine sounds nobody asked for, mostly a pop where a progress bar appeared. Real recordings are messier. Letters typed into a full-page form are often too small for it: zoom in or add `--cue typing@from-to`. Switching a tab can get a big boom; the command tells you to check it. A very quiet voice, far below a normal recording, can end up softer than the sounds: raise the voice first or set `--volume`. In filmed footage it uses only cuts and slides, because a hand moving is not a notice popping up. Lines printed in a terminal stay quiet only when the text is small and tightly packed; with large text or blank lines in between, some get a pop. It can miss soft fades, clicks with no visible pointer, and anything on a background that never stops moving. A person should listen before you publish.

## With an agent

As a skill, for Claude Code, Codex, Cursor and others:

```bash
npx skills add ChrisWu132/video-sound-effects
```

Or as an MCP server, with nothing to install:

```bash
claude mcp add --transport http video-sound-effects https://anvolworks.com/mcp
codex mcp add video-sound-effects --url https://anvolworks.com/mcp
```

Then: *"This demo is silent. Make it sound finished."*

## In Remotion

Six shots with the sound already in them: typed title, pop list, button press, count up, logo sting and a slide between shots.

```bash
npx shadcn@latest add https://anvolworks.com/r/shots.json
```

```tsx
<SoundStyleContext.Provider value="warm">
  <TypedTitle text="Your demo is silent." />
</SoundStyleContext.Provider>
```

Change `warm` once and the whole video changes. For your own shots, use the one piece underneath: `<Sfx name="pop" at={1.2} />` hits at 1.2 seconds, whatever run-up the sound needs. [`remotion/example.tsx`](remotion/example.tsx) is the whole example video. Remotion has [its own license](https://www.remotion.dev/license) for larger companies.

## In HyperFrames

```bash
npx video-sound-effects add whoosh --style warm --out sfx
# sfx/warm-whoosh-1.mp3  0.76 s, peak at 0.34 s
```

Set `data-start` to the moment minus the peak. For a cut at 4 seconds:

```html
<audio src="sfx/warm-whoosh-1.mp3" data-start="3.66" data-duration="0.76" data-track-index="9" data-volume="0.7"></audio>
```

## In your own code

```bash
npx video-sound-effects add whoosh pop --style warm --out public/sfx
```

```js
import { sound } from "video-sound-effects";
const s = sound("whoosh", { style: "warm" });
// s.url, s.seconds, and s.hit: the second inside the file that should meet the cut
```

A whoosh peaks in its middle. Start it `hit` seconds before the cut and it lands; start it on the cut and it drags.

## Guides

- [Add sound effects to a silent video automatically](https://anvolworks.com/guides/add-sound-effects-to-silent-video)
- [Claude made a video but it has no sound](https://anvolworks.com/guides/claude-code-video-sound)
- [Remotion sound effects that land on the right frame](https://anvolworks.com/guides/remotion-sound-effects)
- [HyperFrames sound effects](https://anvolworks.com/guides/hyperframes-sound-effects)
- [ffmpeg: add a sound effect at a specific time](https://anvolworks.com/guides/ffmpeg-add-sound-effect-at-time)
- [Every sound, with its length and peak](https://anvolworks.com/sounds-list)

## How the sounds are made

The five styles are synthesized by [`synth.py`](synth.py): no samples and no AI model. Run it and you get the same files. The recorded set comes from [Kenney](https://kenney.nl), who is not affiliated with this project.

## License

Code: MIT. All sounds: CC0. Use them in commercial videos and ads without credit.
