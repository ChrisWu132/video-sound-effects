# Video Sound Effects

Sound effects your AI agent can add to TikToks, Reels, Shorts, ads and product demos: whoosh, swipe, riser, boom, pop, ding, click, typing, cash register, camera shutter and more.

Say what should be heard and at which second. The agent gets the sounds and one ffmpeg command that mixes them in, timed so the loudest moment lands on the cut. The original audio stays.

[Listen to every sound](https://video-sound-effects.chriswhp04.workers.dev)

## Connect

```bash
claude mcp add --transport http video-sound-effects https://video-sound-effects.chriswhp04.workers.dev/mcp
```

Codex:

```bash
codex mcp add video-sound-effects --url https://video-sound-effects.chriswhp04.workers.dev/mcp
```

Any client that speaks MCP over HTTP works. No account, no key.

Then ask: *"Put a whoosh at 2.5 seconds and a pop at 4 seconds in this video."*

## Tools

- `add_sounds_to_video(cues, video_has_audio)`: returns the download command and the ffmpeg command. It does not upload or touch your video.
- `get_video_sounds(sounds)`: direct MP3 links, for CapCut, Premiere or Remotion.

The server logs which sounds were asked for and which were missing, so we know what to add. See [privacy](https://video-sound-effects.chriswhp04.workers.dev/privacy).

## Run it yourself

```bash
npx wrangler dev
npm test
```

`build.py` rebuilds the sounds (needs Python with numpy, ffmpeg and Kenney's audio packs).

## License

Sounds: [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), free for commercial videos, no credit required. Whooshes, swipes, risers, booms and pops are synthesized by `build.py`; the rest come from recordings by [Kenney](https://kenney.nl). Not affiliated with or endorsed by Kenney.

Code: MIT.
