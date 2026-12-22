"""Real loudness shapes for the pages: the nine second demo in every style, and each sound by itself.
usage: python3 waves.py        (needs numpy and ffmpeg) Writes public/waves.json"""
import json, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np
SR, END, N = 8000, 9.4, 236
CUES = [("typing", .25), ("whoosh", 1.9), ("pop", 2.55), ("pop", 2.95), ("pop", 3.35), ("swipe", 4.3), ("click", 5.1), ("success", 5.35), ("riser", 7), ("boom", 7), ("logo", 7.25)]
LEVEL = {"typing": .45, "riser": .4, "click": .7, "success": .5, "logo": .55, "pop": .6}
lib = json.load(open("public/library.json"))["sounds"]
def load(f): return np.frombuffer(subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f"public/sounds/{f}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, "<f4")
files = sorted({s["file"] for st in lib.values() for all in st.values() for s in all})
with ThreadPoolExecutor(8) as ex: pcm = dict(zip(files, ex.map(load, files)))
def shape(a, n): m = np.array([np.sqrt((c ** 2).mean()) if len(c) else 0 for c in np.array_split(a, n)]); return [int(round(v)) for v in (m / (m.max() + 1e-9)) ** .6 * 99]
mix = {}
for style, sounds in lib.items():
    bus = np.zeros(int(SR * (END + 3))); used = {}
    for name, at in CUES:
        k = used[name] = used.get(name, -1) + 1; s = sounds[name][k % len(sounds[name])]; a = pcm[s["file"]]; i = int((at - s["hit"]) * SR)
        if i < 0: a = a[-i:]; i = 0
        a = a[:len(bus) - i]; bus[i:i + len(a)] += a * LEVEL.get(name, .7)
    mix[style] = shape(bus[:int(SR * END)], N)
json.dump({"mix": mix, "sounds": {st: {n: shape(pcm[all[0]["file"]], 22) for n, all in v.items()} for st, v in lib.items()}}, open("public/waves.json", "w"), separators=(",", ":"))
