export type Style = "clean" | "cinematic" | "playful" | "retro" | "warm" | "recorded";
export type Take = { file: string; seconds: number; hit: number; style: Style; made: string };
export type Cue = { sound: string; at: number; until?: number; volume?: number };
export type Placed = { sound: string; name: string; at: number; start: number; skip: number; until?: number; volume: number; seconds: number; file: string; style: Style; made: string };
export const HOST: string;
export const LICENSE: string;
export const styles: Record<Style, string>;
export const names: string[];
/** "camera shutter" -> "shutter". Null when nothing fits. */
export function match(text: string): string | null;
/** Every take of a sound. `hit` is the second inside the file that should meet the cut. */
export function takes(name: string, style?: Style): Take[];
/** One sound by plain words, with a link. */
export function sound(text: string, options?: { style?: Style; take?: number; host?: string }): (Take & { name: string; url: string }) | null;
/** Exact file starts for a list of moments, so each peak lands on time. */
export function plan(cues: Cue[], style?: Style, volume?: number): { timeline: Placed[]; missing: string[] };
/** ffmpeg filter for a timeline: input 0 is the video, inputs 1.. are the sounds in order. */
export function filter(timeline: Placed[], videoHasAudio: boolean): string;
/** Choose sounds for detected picture changes. */
export function scoreCuts(cuts: { at: number; score: number }[], duration: number): Cue[];
export type Moment = { kind: "cut" | "slide" | "appear" | "typing" | "click"; at: number; until?: number; score?: number };
/** Choose sounds for everything that was seen. `score` in the command line uses this. */
export function scoreMoments(seen: Moment[], duration: number): (Cue & { kind?: string })[];
