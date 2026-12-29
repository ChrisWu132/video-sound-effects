// The sound of the finished video, made once and used twice: what you hear on the page is what gets saved.
import { fit } from "./fit.js";
export const RATE = 48000;
const db = (x) => 10 ** (x / 20);
/** How much the music steps back, one number per 20 ms: 1 where the video is silent, .35 while somebody talks. own: [left, right] or null. */
export function room(own, length) {
  const step = RATE / 50, n = Math.ceil(length / step), out = new Float32Array(n).fill(1);
  if (!own) return out;
  const loud = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let k = i * step; k < Math.min(own[0].length, (i + 1) * step); k += 4) s += own[0][k] ** 2; loud[i] = Math.sqrt(s / (step / 4)); }
  // Talking fills a half second; a click or a pop does not.
  let sum = 0; const half = 25, busy = new Float32Array(n);
  for (let i = 0; i < n + half / 2; i++) { if (i < n) sum += loud[i] > db(-42) ? 1 : 0; if (i >= half) sum -= loud[i - half] > db(-42) ? 1 : 0; const mid = i - (half >> 1); if (mid >= 0 && mid < n) busy[mid] = sum / half; }
  let g = 1;
  for (let i = 0; i < n; i++) { const want = busy[i] > .45 ? .35 : 1; g += (want - g) * (want < g ? .16 : .035); out[i] = g; }
  return out;
}
/** Music cut to the video, with its level set. track: entry of tracks.json. song: [left, right] of the whole piece at RATE. → { out: [left, right], plan } */
export function lay(track, song, seconds, { moment, level = 0, own = null } = {}) {
  const n = Math.round(seconds * RATE), plan = fit(track, seconds, moment), out = [new Float32Array(n), new Float32Array(n)];
  const gain = db((own ? -21 : -16) - track.lufs + level), X = Math.round(.03 * RATE), ahead = Math.round(.012 * RATE); // the change over is done just before the beat
  plan.pieces.forEach((p, k) => {
    const last = k === plan.pieces.length - 1, at = Math.round(p.at * RATE), from = Math.round(p.from * RATE), len = Math.round((p.to - p.from) * RATE);
    const a = k ? -X - ahead : 0, b = last ? len : len - ahead;
    for (let i = a; i < b; i++) {
      const o = at + i, s = from + i; if (o < 0 || o >= n || s < 0 || s >= song[0].length) continue;
      const up = k ? Math.min(1, (i - a) / X) : Math.min(1, i / (.02 * RATE)), down = last ? 1 : Math.min(1, (b - i) / X), g = gain * Math.sin(up * Math.PI / 2) * Math.sin(down * Math.PI / 2);
      out[0][o] += song[0][s] * g; out[1][o] += song[1][s] * g;
    }
  });
  const quiet = room(own, n), step = RATE / 50, fade = Math.round((plan.fade || .25) * RATE);
  for (let i = 0; i < n; i++) {
    const q = i / step, a = quiet[q | 0], g = (a + ((quiet[(q | 0) + 1] ?? a) - a) * (q % 1)) * Math.min(1, (n - i) / fade);
    out[0][i] *= g; out[1][i] *= g;
  }
  return { out, plan };
}
/** Adds everything up. Too loud somewhere: all of it comes down together, so nothing breaks up. */
export function sum(n, ...all) {
  const out = [new Float32Array(n), new Float32Array(n)]; let top = 0;
  for (const c of [0, 1]) { for (const a of all) if (a) { const x = a[c] || a[0], m = Math.min(n, x.length); for (let i = 0; i < m; i++) out[c][i] += x[i]; } for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(out[c][i])); }
  if (top > .95) for (const c of out) for (let i = 0; i < n; i++) c[i] *= .95 / top;
  return out;
}
export function wav([l, r]) {
  const b = new DataView(new ArrayBuffer(44 + l.length * 4)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  s(0, "RIFF"); b.setUint32(4, 36 + l.length * 4, true); s(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 2, true); b.setUint32(24, RATE, true); b.setUint32(28, RATE * 4, true); b.setUint16(32, 4, true); b.setUint16(34, 16, true); s(36, "data"); b.setUint32(40, l.length * 4, true);
  for (let i = 0; i < l.length; i++) { b.setInt16(44 + i * 4, Math.max(-1, Math.min(1, l[i])) * 32767, true); b.setInt16(46 + i * 4, Math.max(-1, Math.min(1, r[i])) * 32767, true); }
  return b.buffer;
}
