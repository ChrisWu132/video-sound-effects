// How loud the video already is, moment by moment, so sounds can step back under a voice. Only ffmpeg, no model:
// it hears that something is there in the range of a voice, not what it is.
import { spawnSync } from "node:child_process";

const RATE = 8000, STEP = RATE / 20; // 50 ms

/** { level, busy(from, to) }: level fits the sounds to the recording, busy is the share of that stretch with a voice or music in it. */
export function listen(video) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", video, "-map", "0:a:0", "-af", "aresample=async=1:first_pts=0,highpass=f=200,lowpass=f=3500", "-ac", "1", "-ar", String(RATE), "-f", "s16le", "pipe:1"], { maxBuffer: 1 << 30 });
  if (r.error || r.status) throw new Error(`Cannot read the sound of the video: ${r.error?.message || String(r.stderr).trim().slice(-400)}`);
  const n = Math.floor(r.stdout.length / 2 / STEP), db = [];
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let k = 0; k < STEP; k++) sum += (r.stdout.readInt16LE((i * STEP + k) * 2) / 32768) ** 2;
    db.push(10 * Math.log10(sum / STEP + 1e-10));
  }
  const loud = [...db].sort((a, b) => a - b)[Math.floor(n * 0.9)] ?? -100, on = Math.max(loud - 18, -50);
  return {
    level: loud < -50 ? 1 : Math.min(1.2, Math.max(0.35, 10 ** ((loud + 20) / 20))),
    busy: (from, to) => { const a = Math.max(0, Math.floor(from * 20)), b = Math.ceil(to * 20); return b > a ? db.slice(a, b).filter((x) => x > on).length / (b - a) : 0; },
  };
}
