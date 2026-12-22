---
name: video-sound-effects
description: Add sound effects to a video with one command, in one matching style. Use it whenever someone makes, edits or renders a short video, product demo, launch video, ad, TikTok, Reel or Remotion project and it is silent, feels flat, or needs a whoosh, pop, ding, click, typing, riser, boom, success or logo sound, even if they only say "make it feel better" or "add sound".
---

# Sound for a video

You cannot hear the result. Say so, and give the user the file to judge.

1. Pick one style for the whole video. Mixed styles are what makes added sound feel cheap.
   `clean` product demos and tutorials, `cinematic` trailers and reveals, `playful` TikTok, food, memes, `retro` games and pixel art, `warm` vlogs and travel, `recorded` when the user asks for real recordings.
2. See what the cuts give you:

   ```bash
   npx video-sound-effects score video.mp4 --style clean --dry-run
   ```

3. Add what a cut detector cannot see: text appearing (`pop`), a cursor press (`click`), text being typed (`typing@0.4-1.6` stops with the last letter), a finished action (`success`), a number or price (`cash`), the logo (`logo`). Take times from the edit or the code that made the video, not from guesses. If you do not know them, extract frames and look.

   ```bash
   npx video-sound-effects score video.mp4 --style clean --cue pop@3.2 --cue logo@8.5@0.4 --out final.mp4
   ```

4. Less is better. Sound the moments that matter; five or six in ten seconds is plenty. Under a voice keep `--volume` near 0.3.

For Remotion, CapCut or Premiere, copy the files: `npx video-sound-effects add whoosh pop logo --style warm --out public/sfx`. `npx video-sound-effects list` shows everything.

Whooshes, risers and other moving sounds peak late. `score` lines the peak up for you. If you place files yourself, `import { sound } from "video-sound-effects"` gives `hit`, the second to line up with the cut.

All sounds are CC0: free for commercial use, no credit.
