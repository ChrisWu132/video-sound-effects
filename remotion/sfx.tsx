import React from "react";
import { Audio } from "@remotion/media";
import { useVideoConfig } from "remotion";
import { plan } from "video-sound-effects";

export type SoundStyle = "clean" | "cinematic" | "playful" | "retro" | "warm" | "recorded";
/** One style for the whole video. Wrap your composition once; every <Sfx> inside follows it. */
export const SoundStyleContext = React.createContext<SoundStyle>("clean");

const HOST = "https://video-sound-effects.chriswhp04.workers.dev/sounds/";
/**
 * A sound that lands on a moment. `at` is the second, counted from the parent
 * <Sequence>, that should hear the peak: the file starts earlier by itself.
 */
export const Sfx: React.FC<{ name: string; at: number; until?: number; volume?: number; take?: 1 | 2; style?: SoundStyle; src?: (file: string) => string }> = ({ name, at, until, volume = 0.8, take = 1, style, src }) => {
  const { fps } = useVideoConfig();
  const context = React.useContext(SoundStyleContext);
  // The plan alternates takes, so asking for the second one means planning twice.
  const cues = Array.from({ length: take }, () => ({ sound: name, at, until }));
  const cue = plan(cues, style ?? context, volume).timeline[take - 1];
  if (!cue) throw new Error(`No sound called "${name}". See npx github:ChrisWu132/video-sound-effects list`);
  const frames = Math.max(1, Math.round(((until ?? cue.start + cue.seconds) - cue.start) * fps));
  return <Audio src={src ? src(cue.file) : HOST + cue.file} from={Math.round(cue.start * fps)} trimBefore={Math.round(cue.skip * fps)} durationInFrames={frames} volume={cue.volume} />;
};
