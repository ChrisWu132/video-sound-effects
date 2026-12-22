import React from "react";
import { AbsoluteFill, Composition, Sequence, registerRoot } from "remotion";
import { SoundStyleContext, type SoundStyle } from "./sfx";
import { ButtonPress, CountUp, LogoSting, PopList, SlideIn, TypedTitle } from "./shots";

const FPS = 30, s = (seconds: number) => Math.round(seconds * FPS);
const Launch: React.FC<{ sound: SoundStyle }> = ({ sound }) => (
  <SoundStyleContext.Provider value={sound}>
    <AbsoluteFill>
      <Sequence durationInFrames={s(2.6)}><TypedTitle text="Your demo is silent." /></Sequence>
      <Sequence from={s(2.2)} durationInFrames={s(3)}><SlideIn><PopList items={["Finds the cuts", "Matches the style", "Lands on time"]} at={0.7} /></SlideIn></Sequence>
      <Sequence from={s(4.8)} durationInFrames={s(2.7)}><SlideIn sound="swipe"><ButtonPress label="Add sound" done="Ready to post" /></SlideIn></Sequence>
      <Sequence from={s(7.1)} durationInFrames={s(2.8)}><SlideIn><CountUp to={240} label="original sounds, free to use" sound="ding" at={0.4} /></SlideIn></Sequence>
      <Sequence from={s(9.7)} durationInFrames={s(2.8)}>
        <LogoSting name="video-sound-effects"><svg viewBox="0 0 100 100" width="100%"><path d="M18 14l50 36-50 36z" fill="#f4f6f1" /><path d="M76 26h8v48h-8zM90 38h8v24h-8z" fill="#f2c14e" /></svg></LogoSting>
      </Sequence>
    </AbsoluteFill>
  </SoundStyleContext.Provider>
);
registerRoot(() => <>
  <Composition id="launch" component={Launch} width={1920} height={1080} fps={FPS} durationInFrames={s(12.5)} defaultProps={{ sound: "clean" }} />
  <Composition id="launch-tall" component={Launch} width={1080} height={1920} fps={FPS} durationInFrames={s(12.5)} defaultProps={{ sound: "playful" }} />
</>);
