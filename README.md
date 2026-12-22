# Video Sound Effects

Put sound on a silent video with one command.

```bash
npx video-sound-effects score demo.mp4 --style clean
```

It finds the cuts, puts whooshes, risers and booms on them, and writes `demo-sound.mp4`. Everything comes from one style, so it sounds like one video and not a folder of downloads. The picture is copied, never re-encoded. Needs Node 20 and ffmpeg.

**[Hear the styles](https://video-sound-effects.chriswhp04.workers.dev)** · [Watch the 12-second example, sound on](https://video-sound-effects.chriswhp04.workers.dev/launch.mp4)

[![Every sound sits on the moment it belongs to](docs/page.png)](https://video-sound-effects.chriswhp04.workers.dev)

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

A cut detector cannot see text appear or a button get pressed. Add those yourself:

```bash
npx video-sound-effects score demo.mp4 --cue pop@3.2 --cue click@5.1 --cue logo@8.5@0.4
```

`name@second@volume`. `typing@0.4-1.6` stops the typing at 1.6. Use `--no-auto` for only your own cues and `--dry-run` to see the timeline first.

## With an agent

As a skill, for Claude Code, Codex, Cursor and others:

```bash
npx skills add ChrisWu132/video-sound-effects
```

Or as an MCP server, with nothing to install:

```bash
claude mcp add --transport http video-sound-effects https://video-sound-effects.chriswhp04.workers.dev/mcp
codex mcp add video-sound-effects --url https://video-sound-effects.chriswhp04.workers.dev/mcp
```

Then: *"This demo is silent. Make it sound finished."*

## In Remotion

Six shots with the sound already in them: typed title, pop list, button press, count up, logo sting and a slide between shots.

```bash
npx shadcn@latest add https://video-sound-effects.chriswhp04.workers.dev/r/shots.json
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

- [Add sound effects to a silent video automatically](https://video-sound-effects.chriswhp04.workers.dev/guides/add-sound-effects-to-silent-video)
- [Claude made a video but it has no sound](https://video-sound-effects.chriswhp04.workers.dev/guides/claude-code-video-sound)
- [Remotion sound effects that land on the right frame](https://video-sound-effects.chriswhp04.workers.dev/guides/remotion-sound-effects)
- [HyperFrames sound effects](https://video-sound-effects.chriswhp04.workers.dev/guides/hyperframes-sound-effects)
- [ffmpeg: add a sound effect at a specific time](https://video-sound-effects.chriswhp04.workers.dev/guides/ffmpeg-add-sound-effect-at-time)
- [Every sound, with its length and peak](https://video-sound-effects.chriswhp04.workers.dev/sounds-list)

## How the sounds are made

The five styles are synthesized by [`synth.py`](synth.py): no samples and no AI model. Run it and you get the same files. The recorded set comes from [Kenney](https://kenney.nl), who is not affiliated with this project.

## License

Code: MIT. All sounds: CC0. Use them in commercial videos and ads without credit.
