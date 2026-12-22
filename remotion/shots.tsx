import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Sfx } from "./sfx";

export type Look = { background?: string; color?: string; accent?: string; font?: string };
const look = (l: Look) => ({ background: "#22302a", color: "#f4f6f1", accent: "#f2c14e", font: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif", ...l });
const useTime = () => { const f = useCurrentFrame(); const { fps, width, height } = useVideoConfig(); return { t: f / fps, f, fps, u: Math.min(width, height * 1.2) / 100 }; };
const Stage: React.FC<React.PropsWithChildren<Look>> = ({ children, ...l }) => { const s = look(l); return <AbsoluteFill style={{ background: s.background, color: s.color, fontFamily: s.font, alignItems: "center", justifyContent: "center", letterSpacing: "-0.02em" }}>{children}</AbsoluteFill>; };
const rise = (f: number, fps: number, at: number) => spring({ frame: f - at * fps, fps, config: { damping: 13, stiffness: 190 } });

/** A headline that types itself. The keys stop with the last letter. */
export const TypedTitle: React.FC<Look & { text: string; at?: number; speed?: number }> = ({ text, at = 0.3, speed = 14, ...l }) => {
  const { t, u } = useTime(); const end = at + text.length / speed;
  return <Stage {...l}>
    <div style={{ fontSize: 9 * u, fontWeight: 650, whiteSpace: "pre-wrap", textAlign: "center", padding: `0 ${6 * u}px` }}>
      {text.slice(0, Math.max(0, Math.floor((t - at) * speed) + (t >= at ? 1 : 0)))}
      <span style={{ display: "inline-block", width: 0.7 * u, height: 7.5 * u, marginLeft: 0.8 * u, verticalAlign: "-0.12em", background: look(l).accent, opacity: t < end || Math.floor(t * 2) % 2 ? 1 : 0 }} />
    </div>
    <Sfx name="typing" at={at} until={end} volume={0.55} />
  </Stage>;
};

/** Things arriving one by one, each with its own pop. */
export const PopList: React.FC<Look & { items: string[]; at?: number; gap?: number }> = ({ items, at = 0.5, gap = 0.45, ...l }) => {
  const { f, fps, u } = useTime(); const s = look({ background: "#dfe7da", color: "#22302a", accent: "#2f6b4f", ...l });
  return <Stage {...s}>
    <div style={{ display: "flex", flexDirection: "column", gap: 2.6 * u }}>
      {items.map((item, i) => { const p = rise(f, fps, at + i * gap); return <div key={i} style={{ display: "flex", alignItems: "center", gap: 2.6 * u, fontSize: 6 * u, fontWeight: 600, transform: `scale(${p})`, transformOrigin: "left center" }}>
        <svg width={6 * u} height={6 * u} viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill={s.accent} /><path d="M6.5 12.5l3.5 3.5 7.5-8" fill="none" stroke={s.background} strokeWidth="2.6" /></svg>{item}</div>; })}
    </div>
    {items.map((_, i) => <Sfx key={i} name="pop" at={at + i * gap} take={i % 2 ? 2 : 1} />)}
  </Stage>;
};

/** A cursor glides in, presses the button, and the result shows. */
export const ButtonPress: React.FC<Look & { label: string; done?: string; at?: number }> = ({ label, done = "Done", at = 1.1, ...l }) => {
  const { t, f, fps, u } = useTime(); const s = look({ background: "#f2c14e", color: "#22302a", accent: "#22302a", ...l });
  const go = interpolate(t, [0.2, at - 0.1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.3, 0, 0.1, 1) });
  const down = t >= at && t < at + 0.12, p = rise(f, fps, at + 0.25);
  return <Stage {...s}>
    <div style={{ position: "relative", fontSize: 6.5 * u, fontWeight: 600 }}>
      <div style={{ padding: `${2.6 * u}px ${7 * u}px`, borderRadius: 2.2 * u, background: s.accent, color: s.background, transform: `scale(${down ? 0.94 : 1})` }}>{label}</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: "125%", textAlign: "center", opacity: p, transform: `translateY(${(1 - p) * 2 * u}px)`, whiteSpace: "nowrap" }}>{done}</div>
      <svg width={6 * u} height={6 * u} viewBox="0 0 24 24" style={{ position: "absolute", left: `${72 + (1 - go) * 70}%`, top: `${58 + (1 - go) * 230}%`, transform: `scale(${down ? 0.88 : 1})` }}><path d="M4 2l15 11-7 1.2L8.5 21z" fill="#fff" stroke="#22302a" strokeWidth="1.6" strokeLinejoin="round" /></svg>
    </div>
    <Sfx name="click" at={at} /><Sfx name="success" at={at + 0.25} volume={0.6} />
  </Stage>;
};

/** A number that counts up and settles. */
export const CountUp: React.FC<Look & { to: number; label: string; prefix?: string; suffix?: string; at?: number; seconds?: number; sound?: string }> = ({ to, label, prefix = "", suffix = "", at = 0.3, seconds = 1.2, sound = "cash", ...l }) => {
  const { t, f, fps, u } = useTime(); const end = at + seconds;
  const n = interpolate(t, [at, end], [0, to], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const hit = t >= end ? 1 + 0.07 * (1 - rise(f, fps, end)) : 1;
  return <Stage {...l}>
    <div style={{ fontSize: 17 * u, fontWeight: 700, fontVariantNumeric: "tabular-nums", transform: `scale(${hit})`, lineHeight: 1.1 }}>{prefix}{Math.round(n).toLocaleString("en-US")}{suffix}</div>
    <div style={{ fontSize: 4.6 * u, opacity: 0.8 }}>{label}</div>
    <Sfx name="riser" at={end} volume={0.4} take={2} /><Sfx name={sound} at={end} volume={0.7} />
  </Stage>;
};

/** The ending: your logo lands with a hit and a short tune. */
export const LogoSting: React.FC<React.PropsWithChildren<Look & { name: string; at?: number }>> = ({ name, at = 0.5, children, ...l }) => {
  const { t, f, fps, u } = useTime(); const s = look({ background: "#2f6b4f", ...l });
  const p = spring({ frame: f - (at - 0.12) * fps, fps, config: { damping: 15, stiffness: 240 } }), word = interpolate(t, [at + 0.2, at + 0.55], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return <Stage {...s}>
    <div style={{ width: 24 * u, height: 24 * u, transform: `scale(${t < at - 0.12 ? 0 : 2.2 - 1.2 * p})`, display: "grid", placeItems: "center" }}>{children}</div>
    <div style={{ fontSize: 9 * u, fontWeight: 680, opacity: word, transform: `translateY(${(1 - word) * 3 * u}px)`, marginTop: 3 * u }}>{name}</div>
    <Sfx name="boom" at={at} volume={0.7} /><Sfx name="logo" at={at + 0.15} volume={0.6} />
  </Stage>;
};

/** Slides the next shot over the last one. Put it in a <Sequence> of its own, overlapping both. */
export const SlideIn: React.FC<React.PropsWithChildren<{ seconds?: number; sound?: string }>> = ({ children, seconds = 0.35, sound = "whoosh" }) => {
  const { t } = useTime(); const x = interpolate(t, [0, seconds], [100, 0], { extrapolateRight: "clamp", easing: Easing.bezier(0.2, 0.8, 0.2, 1) });
  return <AbsoluteFill style={{ transform: `translateX(${x}%)` }}>{children}<Sfx name={sound} at={seconds * 0.35} volume={0.6} /></AbsoluteFill>;
};
