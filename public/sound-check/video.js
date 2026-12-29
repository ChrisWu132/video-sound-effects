// Reads a video in the browser and writes it again with new sound. The picture is copied as it is, frame by frame, never encoded again.
import { ALL_FORMATS, AudioBufferSink, AudioBufferSource, BlobSource, BufferTarget, EncodedPacketSink, EncodedVideoPacketSource, Input, Mp4OutputFormat, Output, WebMOutputFormat, canEncodeAudio } from "mediabunny";
import { RATE } from "./sound.js";
export async function open(file) {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS }), video = await input.getPrimaryVideoTrack();
  if (!video) throw new Error("no picture");
  const audio = await input.getPrimaryAudioTrack(), seconds = await video.computeDuration();
  return { input, video, audio, seconds };
}
/** All of the video's own sound as [left, right] at RATE, or null when it has none. */
export async function sound({ audio, seconds }) {
  if (!audio) return null;
  if (!await audio.canDecode()) throw new Error("This browser cannot read the sound in your video. Try Chrome, or an MP4 with AAC sound"); // saving would lose it
  const n = Math.ceil(seconds * RATE), rate = audio.sampleRate, raw = [new Float32Array(Math.ceil(seconds * rate) + rate), new Float32Array(Math.ceil(seconds * rate) + rate)];
  let top = 0;
  for await (const { buffer, timestamp } of new AudioBufferSink(audio).buffers()) for (const c of [0, 1]) {
    const from = buffer.getChannelData(Math.min(c, buffer.numberOfChannels - 1)), at = Math.round(timestamp * rate);
    for (let i = 0; i < from.length; i++) { const o = at + i; if (o >= 0 && o < raw[c].length) { raw[c][o] = from[i]; if (from[i] > top) top = from[i]; } }
  }
  if (top < .002) return null; // a track with nothing in it
  if (rate === RATE) return raw.map((x) => x.subarray(0, n));
  const ctx = new OfflineAudioContext(2, n, RATE), buf = ctx.createBuffer(2, raw[0].length, rate), src = ctx.createBufferSource();
  raw.forEach((x, c) => buf.copyToChannel(x, c)); src.buffer = buf; src.connect(ctx.destination); src.start();
  const out = await ctx.startRendering(); return [out.getChannelData(0), out.getChannelData(1)];
}
/** → Blob: the same picture with `mix` as its only sound. */
export async function write({ video }, mix, tell = () => {}) {
  const webm = video.codec === "vp8", codec = webm ? "opus" : "aac";
  if (!webm && !await canEncodeAudio("aac", { numberOfChannels: 2, sampleRate: RATE, bitrate: 192000 })) (await import("@mediabunny/aac-encoder")).registerAacEncoder();
  const output = new Output({ format: webm ? new WebMOutputFormat() : new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });
  const picture = new EncodedVideoPacketSource(video.codec), voice = new AudioBufferSource({ codec, bitrate: 192000 });
  output.addVideoTrack(picture, { rotation: video.rotation }); output.addAudioTrack(voice); await output.start();
  const meta = { decoderConfig: await video.getDecoderConfig() }, sink = new EncodedPacketSink(video), n = mix[0].length, total = n / RATE;
  const first = await video.getFirstTimestamp(); let at = 0, once = true;
  for await (const p of sink.packets()) {
    const t = p.timestamp - Math.min(0, first);
    while (at < n && at / RATE < t + 1) await part();
    await picture.add(t === p.timestamp ? p : p.clone({ timestamp: t }), once ? meta : undefined); once = false; tell(Math.min(1, t / total));
  }
  while (at < n) await part();
  async function part() { const len = Math.min(RATE, n - at), b = new AudioBuffer({ length: len, numberOfChannels: 2, sampleRate: RATE }); mix.forEach((x, c) => b.copyToChannel(x.subarray(at, at + len), c)); at += len; await voice.add(b); }
  await output.finalize();
  return { blob: new Blob([output.target.buffer], { type: webm ? "video/webm" : "video/mp4" }), ext: webm ? "webm" : "mp4" };
}
