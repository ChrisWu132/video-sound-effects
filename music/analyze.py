"""uv run --with librosa --with numpy --with soundfile --python 3.12 python music/analyze.py FOLDER_OF_WAV OUT.json
For each piece: beats, how each beat sounds, where the music jumps up, where it really ends"""
import sys, glob, os, json, subprocess, re, base64
import numpy as np
def one(f):
    import librosa
    y, sr = librosa.load(f, sr=22050, mono=True); hop = 512
    rms = librosa.feature.rms(y=y, hop_length=hop)[0]; loud = np.where(rms > rms.max() * .004)[0]
    start, end = loud[0] * hop / sr, (loud[-1] + 1) * hop / sr; heard = np.where(rms > rms.max() * .05)[0][-1] * hop / sr; end = min(end, heard + .5)  # the last note can ring on for seconds that nobody hears
    on = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop, aggregate=np.median)
    tempo, b = librosa.beat.beat_track(onset_envelope=on, sr=sr, hop_length=hop, tightness=200, trim=False)
    b = b[(b * hop / sr >= start) & (b * hop / sr < end)]
    ch = librosa.util.sync(librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=hop), b, aggregate=np.median)[:, 1:]
    mf = librosa.util.sync(librosa.feature.mfcc(y=y, sr=sr, hop_length=hop, n_mfcc=5), b, aggregate=np.mean)[:, 1:]
    en = librosa.util.sync(librosa.power_to_db(rms[None] ** 2, ref=np.max, top_db=50), b, aggregate=np.mean)[:, 1:]
    n = min(len(b), ch.shape[1]); q = lambda a, lo, hi: np.clip((a - lo) / (hi - lo) * 255, 0, 255).astype(np.uint8)
    mfn = (mf - mf.mean(1, keepdims=True)) / (mf.std(1, keepdims=True) + 1e-6)
    F = np.vstack([q(ch[:, :n], 0, 1), q(mfn[:, :n], -3, 3), q(en[:, :n], -50, 0)]).T
    e = en[0, :n]; jump = np.array([e[i:i + 8].mean() - e[max(0, i - 8):i].mean() if 4 <= i < n - 8 else -9 for i in range(n)])
    hits = [int(i) for i in np.argsort(-jump) if jump[i] > 2.5]; keep = []
    for i in hits:
        if all(abs(i - k) > 12 for k in keep): keep.append(i)
    m = subprocess.run(["ffmpeg", "-hide_banner", "-i", f, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    bt = b[:n] * hop / sr; iv = np.diff(bt)
    return dict(slug=os.path.basename(f)[:-4], start=round(float(start), 3), end=round(float(end), 3), bpm=round(float(60 / np.median(iv)), 1), steady=round(float(np.std(iv) / np.median(iv)), 3),
        lufs=float(re.findall(r"I:\s+(-?[\d.]+) LUFS", m)[-1]), beats=[round(float(t), 3) for t in bt], hits=keep[:6], tail=round(float(rms[loud[-1] - 40:loud[-1]].mean() / rms.mean()), 2), f=base64.b64encode(F.tobytes()).decode())
if __name__ == "__main__":
    files = sorted(glob.glob(sys.argv[1] + "/*.wav"))
    r = [one(f) for f in files] # one after another: in a pool, librosa crashed now and then
    json.dump(r, open(sys.argv[2], "w"))
    for t in r: print(t["slug"], t["bpm"], "steady", t["steady"], "end", t["end"], "lufs", t["lufs"], "beats", len(t["beats"]), "hits", [t["beats"][i] for i in t["hits"]])
