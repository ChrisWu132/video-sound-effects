"""Synthesize the original sound sets: 24 cues in 5 styles, 2 takes each.
usage: python3 synth.py        (needs numpy and ffmpeg; same input always gives the same sounds)
Writes public/sounds/<style>/<cue>-<take>.mp3 and src/styles.js."""
import json, os, subprocess, zlib
from concurrent.futures import ThreadPoolExecutor
import numpy as np

SR = 44100
ROOT = os.path.dirname(os.path.abspath(__file__))
STYLES = {
    "clean": "Dry, light and precise. For product demos, SaaS launches and tutorials.",
    "cinematic": "Deep, wide and long, with room around it. For trailers, reveals and dramatic edits.",
    "playful": "Bouncy, wooden and bright. For TikTok, memes, food, kids and casual apps.",
    "retro": "8-bit console sounds. For games, pixel art and nostalgia.",
    "warm": "Soft, rounded and slightly worn, like tape. For vlogs, travel, lifestyle and craft.",
}
R = None  # random source, seeded per sound


# ---- building blocks. Mono arrays, unless a name says stereo.
def N(sec): return int(round(SR * sec))
def T(sec): return np.arange(N(sec)) / SR
def fade(a, i=.002, o=.01):
    a = a.copy(); n, m = max(1, N(i)), max(1, N(o))
    ramp = np.linspace(0, 1, n), np.linspace(1, 0, m)
    if a.ndim == 2: ramp = ramp[0][:, None], ramp[1][:, None]
    a[:n] *= ramp[0][:len(a)]; a[-m:] *= ramp[1][-len(a):]; return a
def lay(sec, *parts):
    o = np.zeros(N(sec))
    for at, a, g in parts:
        i = N(at); m = min(len(a), len(o) - i)
        if m > 0: o[i:i + m] += a[:m] * g
    return o
def eq(a, lo=0, hi=SR):
    """Gentle band limit between lo and hi Hz."""
    pad = 4096; n = len(a); a = np.concatenate([np.zeros((pad,) + a.shape[1:]), a, np.zeros((pad,) + a.shape[1:])])  # the filter must not wrap round
    f = np.fft.rfftfreq(len(a), 1 / SR); g = 1 / np.sqrt(1 + (f / hi) ** 6)
    if lo: g *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 6)
    return np.fft.irfft(np.fft.rfft(a, axis=0) * (g if a.ndim == 1 else g[:, None]), len(a), axis=0)[pad:pad + n]
def osc(freq, sec, shape="sine", duty=.5):
    x = T(sec); f = np.broadcast_to(freq, x.shape); p = np.cumsum(f) / SR
    if shape == "sine": return np.sin(2 * np.pi * p)
    if shape == "square": return np.where(p % 1 < duty, 1., -1.) * .6
    return 2 * abs(2 * (p % 1) - 1) - 1
def bend(f0, f1, sec, k=1.): return f0 * (f1 / f0) ** ((T(sec) / sec) ** k)
def ring(modes, sec):
    """Struck object: (frequency, level, decay seconds) for each mode."""
    x = T(sec); return sum(g * np.sin(2 * np.pi * f * x + R.uniform(0, .6)) * np.exp(-x / d) for f, g, d in modes) * np.minimum(1, x / .0008) * np.minimum(1, (sec - x) / .006)
def noise(sec): return R.standard_normal(N(sec))
def burst(sec, lo, hi, decay): return eq(noise(sec), lo, hi) * np.exp(-T(sec) / decay)
def air(sec, f0, f1, peak, q=1.2, rise=2., fall=2., hump=False):
    """Noise through a moving band, loudest at `peak` (0..1): moving air."""
    n = N(sec); x = noise(sec + .1); w = np.hanning(2049)[:-1]; out = np.zeros(n + 4096); f = np.maximum(np.fft.rfftfreq(2048, 1 / SR), 1)
    for i in range(0, n, 512):
        p = i / n; c = f0 * (f1 / f0) ** (np.sin(np.pi * p) if hump else p); seg = x[i:i + 2048]
        if len(seg) < 2048: break
        out[i:i + 2048] += np.fft.irfft(np.fft.rfft(seg * w) * np.exp(-.5 * (np.log2(f / c) * q) ** 2)) * w
    p = np.arange(n) / n
    return out[:n] / (abs(out).max() + 1e-9) * np.where(p < peak, (p / peak) ** rise, (np.maximum(0, 1 - p) / (1 - peak)) ** fall)
def chip(sec, f0, f1, peak=.5):
    """Console noise: random values held for longer or shorter, no smoothing."""
    n = N(sec); rate = f0 * (f1 / f0) ** (np.arange(n) / n); step = np.floor(np.cumsum(rate) / SR).astype(int)
    p = np.arange(n) / n; return R.choice([-1., 1.], step[-1] + 2)[step] * np.where(p < peak, p / peak, (1 - p) / (1 - peak)) * .6
def move(a, l0, l1):
    """Stereo: travel from l0 to l1 (-1 left, 1 right)."""
    p = (np.linspace(l0, l1, len(a)) + 1) * np.pi / 4; return np.stack([a * np.cos(p), a * np.sin(p)], 1)
def room(a, sec, wet, lo=150, hi=7000):
    if a.ndim == 1: a = np.stack([a, a], 1)
    m = N(sec); ir = R.standard_normal((m, 2)) * np.exp(-6.9 * np.arange(m) / m)[:, None]; ir = eq(ir, lo, hi); ir /= np.sqrt((ir ** 2).sum(0))
    n = len(a) + m; y = np.fft.irfft(np.fft.rfft(a, n, axis=0) * np.fft.rfft(ir, n, axis=0), n, axis=0)
    out = y * wet; out[:len(a)] += a; return out
def crush(a, bits=5, hold=3): b = np.repeat(a[::hold], hold, axis=0)[:len(a)]; m = abs(b).max() + 1e-9; return np.round(b / m * 2 ** (bits - 1)) / 2 ** (bits - 1) * m
def tape(a):
    n = len(a); x = np.arange(n); w = x + 14 * np.sin(2 * np.pi * 5.1 * x / SR) + 22 * np.sin(2 * np.pi * .9 * x / SR); w = np.clip(w, 0, n - 1)
    return np.tanh(1.4 * (np.interp(w, x, a) if a.ndim == 1 else np.stack([np.interp(w, x, a[:, c]) for c in (0, 1)], 1)))


# ---- each style's own instrument, so one style sounds like one family
def note(s, f, sec=.6): return fade(voice(s, f, sec), .0005, .08)
def voice(s, f, sec):
    x = T(sec)
    if s == "clean": return ring([(f, 1, .16), (2 * f, .32, .09), (3.01 * f, .10, .05)], sec)
    if s == "cinematic": return ring([(f / 2, .8, .9), (f / 2 * 2.003, .5, .7), (f / 2 * 3.01, .22, .45), (f / 2 * 5.4, .08, .25)], sec + .9) * np.minimum(1, T(sec + .9) / .004)
    if s == "playful": return ring([(f, 1, .13), (3.93 * f, .28, .045), (9.2 * f, .07, .02)], sec)
    if s == "retro": return osc(f, sec, "square", .25) * np.maximum(0, 1 - x / min(sec, .34))
    return np.sin(2 * np.pi * f * x + 1.1 * np.exp(-x / .12) * np.sin(2 * np.pi * f * x)) * np.exp(-x / .28) * np.minimum(1, x / .005) + .12 * np.sin(2 * np.pi * 4 * f * x) * np.exp(-x / .05)
def tune(s, notes, gap, last=.7):
    L = [note(s, f, last if i == len(notes) - 1 else .45) for i, f in enumerate(notes)]
    return lay(max(gap * i + len(a) / SR for i, a in enumerate(L)), *[(gap * i, a, 1) for i, a in enumerate(L)])
def finish(s, a, dry=False):
    if s == "clean": a = room(eq(a, 60, 14000), .28, .10, 400, 9000)
    elif s == "cinematic": a = room(a, .5 if dry else 1.9, .16 if dry else .34, 90, 5200)
    elif s == "playful": a = room(eq(a, 80, 13000), .22, .08, 500, 8000)
    elif s == "retro": a = crush(a if a.ndim == 2 else np.stack([a, a], 1))
    else: a = tape(eq(room(a, .5, .14, 200, 4000), 90, 4800))
    return a
LEN = {"clean": 1, "cinematic": 1.7, "playful": .85, "retro": .8, "warm": 1.25}
PITCH = {"clean": 1, "cinematic": .6, "playful": 1.35, "retro": 1.1, "warm": .75}
C5, D5, E5, G5, A5, C6, E6, G6 = 523.25, 587.33, 659.26, 783.99, 880., 1046.5, 1318.5, 1568.


# ---- the cues. s = style, k = take (0 or 1). Return mono or stereo.
def whoosh(s, k):
    L, P = LEN[s], PITCH[s]; side = 1 if k == 0 else -1
    if s == "retro": return move(chip(.4, 1500, 9000 if k == 0 else 4000, .6), -side * .5, side * .5)
    a = air((.42, .6)[k] * L, 380 * P, (2700, 1900)[k] * P, (.62, .5)[k], q=1.1, hump=k == 1)
    b = air((.42, .6)[k] * L, 1800 * P, 7000 * P, (.66, .54)[k], q=1.6, hump=k == 1)
    out = a + b * (.22 if s != "warm" else .06)
    if s == "cinematic": out = out + .5 * air(.6 * L if k else .42 * L, 60, 220, .6, q=1.3)
    if s == "playful": out = out + .22 * osc(bend(300, 900, len(out) / SR), len(out) / SR)[:len(out)] * abs(out).max() * np.sin(np.pi * np.arange(len(out)) / len(out)) ** 2
    return move(out, -side * .8, side * .8)
def swipe(s, k):
    a, b = ((1300, 5400), (5400, 1400))[k]; P = PITCH[s]
    if s == "retro": return move(chip(.14, 3000, 12000) if k == 0 else chip(.14, 12000, 3000), (-.4, .4)[k], (.4, -.4)[k])
    return move(air(.2 * LEN[s], a * P, b * P, .42, q=1.3), (-.6, .6)[k], (.6, -.6)[k])
def zoom(s, k):
    sec = .5 * LEN[s]; f = (180, 900) if k == 0 else (900, 180); P = PITCH[s]
    tone = osc(bend(f[0] * P, f[1] * P, sec, 1.6), sec, "square" if s == "retro" else "sine", .25) * np.sin(np.pi * T(sec) / sec) ** 1.3
    return tone * .5 if s == "retro" else tone * .35 + air(sec, f[0] * 3 * P, f[1] * 4 * P, .6 if k == 0 else .35)
def riser(s, k):
    sec = (2., 1.2)[k]; x = T(sec) / sec
    if s == "retro": return osc(bend(160, 1900, sec) * (1 + .03 * np.sign(np.sin(2 * np.pi * 14 * T(sec)))), sec, "square", .25) * x ** 1.3 * .7
    P = PITCH[s]; a = air(sec, 200 * P, 6000 * P ** .4, .985, q=1., rise=2.3, fall=1)
    f = bend(110 * P, 880 * P, sec, 1.5); trem = 1 - .45 * (np.sin(2 * np.pi * np.cumsum(bend(5, 17, sec)) / SR) > 0) * x
    return a + (osc(f, sec, "tri") + osc(f * 1.006, sec, "tri")) * .13 * x ** 2 * trem
def reverse(s, k):
    a = note(s, (C5, G5)[k] * (1 if s != "cinematic" else .5), .9) if s != "retro" else chip(.7, 9000, 900, .02)
    b = room(a + (.25 * burst(len(a) / SR, 1500, 9000, .12) if s != "retro" else 0), .8, .7 if s != "retro" else 0).mean(1)
    n = N((.9, .7)[k]); return fade(b[:n][::-1] * np.linspace(0, 1, min(n, len(b))) ** 1.2, .02, .006)
def thud(f0, f1, sec, d): x = T(sec); return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-x * 16)) / SR) * np.exp(-x / d) * np.minimum(1, (sec - x) / .03)
def boom(s, k):
    if s == "retro": return lay(.7, (0, chip(.6, (3200, 2000)[k], 200, .01), 1), (0, osc(bend(180, 40, .35), .35, "tri") * np.linspace(1, 0, N(.35)), 1))
    lo = {"clean": 62, "cinematic": 38, "playful": 88, "warm": 54}[s]; d = {"clean": .22, "cinematic": .75, "playful": .16, "warm": .32}[s] * (1, 1.3)[k]; sec = d * 5
    return np.tanh(1.9 * lay(sec, (0, thud(lo * 3.4, lo, sec, d), 1), (0, thud(lo * 6, lo * 2, sec, d * .4), .35), (0, burst(sec, 80, (2200, 1200)[k], d * .35), .28), (0, burst(.03, 900, 6000, .006), .25)))
def hit(s, k):
    if s == "retro": return lay(.2, (0, chip(.12, (6000, 4000)[k], 900, .01), 1), (0, osc(bend(420, 90, .12), .12, "square") * np.linspace(1, 0, N(.12)), .6))
    f = {"clean": 190, "cinematic": 95, "playful": 330, "warm": 150}[s] * (1, .82)[k]; d = .05 * LEN[s]
    return lay(.5 * LEN[s], (0, thud(f * 2.2, f, .4 * LEN[s], d * 1.6), 1), (0, ring([(f * 2.7, .4, d), (f * 5.1, .2, d * .6), (f * 8.3, .1, d * .4)], .3), 1), (0, burst(.12, 500, 5000, .012), .35))
def drop(s, k):
    sec = (1.1, .7)[k] * LEN[s]; f = {"clean": (240, 45), "cinematic": (170, 28), "playful": (700, 110), "retro": (900, 60), "warm": (200, 45)}[s]
    a = osc(bend(f[0], f[1], sec, .6), sec, "square" if s == "retro" else "sine", .5) * (1 - T(sec) / sec) ** 1.2; return np.tanh(1.5 * a)
def pop(s, k):
    P = PITCH[s]; sec = .085 * (1 if s != "cinematic" else 1.5); f = ((380, 1020), (560, 1350))[k]
    if s == "retro": return osc(bend(400, 1300, .07), .07, "square", .5) * np.linspace(1, .2, N(.07))
    a = osc(bend(f[0] * P, f[1] * P, sec), sec) * np.exp(-T(sec) * 42) * np.minimum(1, T(sec) / .0015)
    return lay(sec + .06, (0, a, 1), (0, burst(.012, 1500, 8000, .002), .18 if s != "warm" else .05))
def click(s, k):
    f = (2100, 1650)[k] * PITCH[s] ** .6
    if s == "retro": return osc((1200, 900)[k], .025, "square", .25) * np.linspace(1, 0, N(.025))
    return lay(.09, (0, ring([(f, 1, .006), (f * 1.9, .4, .004), (f * .42, .5, .01)], .06), 1), (0, burst(.02, 2000, 9000, .0025), .5), (.045, ring([(f * 1.25, .35, .004)], .03), 1 if s in ("clean", "warm") else 0))
def tick(s, k):
    f = (1900, 1420)[k]
    if s == "retro": return osc(f, .018, "square", .5) * .8
    if s == "playful": return ring([(f * .6, 1, .022), (f * 1.62, .35, .01)], .12)
    return lay(.12 * LEN[s], (0, ring([(f * PITCH[s] ** .5, .7, .012 * LEN[s]), (f * 2.3 * PITCH[s] ** .5, .35, .006)], .1), 1), (0, burst(.01, 2500, 9000, .0015), .4))
def typing(s, k):
    at, P = 0, []
    for i in range((9, 17)[k]):
        f = R.uniform(1300, 2100) * PITCH[s] ** .5
        key = osc(R.choice([700., 800., 900.]), .02, "square", .25) if s == "retro" else lay(.07, (0, burst(.03, 900, 7000, .004), .8), (0, ring([(f, .5, .006), (f * .22, .7, .012)], .06), 1), (.032, burst(.02, 1500, 6000, .003), .3))
        P.append((at, key, R.uniform(.6, 1))); at += R.uniform(.07, .15) + (.12 if i % 6 == 5 else 0)
    return lay(at + .1, *P)
def ding(s, k): return note(s, (E6, G6)[k] * (1 if s != "retro" else .75), 1.)
def notification(s, k): return tune(s, ((G5, C6), (E6, C6, G5 * 2))[k], .1 * LEN[s] ** .5)
def success(s, k): return tune(s, ((C5, E5, G5, C6), (G5, C6, E6))[k], (.085, .11)[k] * LEN[s] ** .5, 1.)
def fail(s, k):
    if k == 1 and s != "retro": return lay(.75, *[(i * .2, fade(eq(osc(150 * PITCH[s] ** .4, .16, "square"), 60, 1400), .004, .03), .8) for i in (0, 1)])
    return tune(s, (E5 * .75, D5 * .75 * .944, C5 * .75 * .89), .17 * LEN[s] ** .5, .9)
def sparkle(s, k):
    scale = np.array([C6, D5 * 2, E6, G6, A5 * 2, C6 * 2, E6 * 2]); n = (9, 13)[k]; order = sorted(R.choice(scale, n)) if k == 0 else R.choice(scale, n)
    return lay(1.7, *[(i * .055 * LEN[s] ** .4 + R.uniform(0, .012), note(s, f, .4), R.uniform(.35, .8)) for i, f in enumerate(order)])
def logo(s, k):
    notes = ((C5, G5, C6, E6), (G5, E5, A5, C6))[k]; chord = tune(s, notes, .13 * LEN[s] ** .4, 1.6)
    low = note(s, C5 / 2, 1.6); a = lay(max(len(chord) / SR, 1.9), (0, chord, 1), (.39 * LEN[s] ** .4, low, .8))
    return a if s == "retro" else a + lay(len(a) / SR, (.1, air(.5, 600, 4000, .6), .12))
def cash(s, k):
    if s == "retro": return tune(s, ((988, 1319), (1319, 1760))[k], .07, .5)
    bell = ring([(2350 * PITCH[s] ** .3, 1, .22), (3520 * PITCH[s] ** .3, .6, .16), (5900 * PITCH[s] ** .3, .25, .08)], .9)
    drawer = lay(.3, (0, burst(.05, 300, 3500, .01), 1), (.055, burst(.08, 200, 2200, .02), .8)); shake = lay(.6, *[(R.uniform(0, .35), ring([(R.uniform(3500, 7000), 1, .02)], .08), R.uniform(.1, .3)) for _ in range((8, 16)[k])])
    return lay(1.2, (0, drawer, .8), (.13, bell, .7), (.16, shake, .8))
def shutter(s, k):
    if s == "retro": return lay(.16, (0, chip(.03, 9000, 5000, .02), 1), (.07, chip(.04, 5000, 2500, .02), .8))
    c = lambda f: lay(.05, (0, burst(.03, 700, 8000, .004), 1), (0, ring([(f, .6, .007), (f * 2.4, .3, .004)], .04), 1)); gap = (.07, .11)[k] * LEN[s] ** .5
    return lay(.3, (0, c(1500 * PITCH[s] ** .4), 1), (gap * .35, air(gap * .6, 2500, 4000, .5), .15), (gap, c(1050 * PITCH[s] ** .4), .85))
def glitch(s, k):
    at, P = 0, []
    for _ in range((7, 11)[k]):
        d = R.uniform(.015, .07); f = R.choice([90., 180., 440., 1200., 2600.]) * PITCH[s] ** .5; src = crush(osc(f, d, "square", R.uniform(.1, .5)), 3, int(R.integers(2, 9))) * .7 if R.random() < .6 else crush(noise(d), 3, int(R.integers(3, 14))) * .4
        P.append((at, fade(src, .001, .002), R.uniform(.5, 1))); at += d + R.choice([0, 0, .02, .045])
    a = lay(at + .02, *P); return a if s in ("clean", "retro") else eq(a, 60, {"cinematic": 6000, "playful": 8000, "warm": 3500}[s])
def scratch(s, k):
    parts = ((.16, 500, 2600), (.12, 2600, 600)) if k == 0 else ((.09, 700, 3000), (.08, 3000, 800), (.2, 800, 200)); at, P = 0, []
    for d, a, b in parts: P.append((at, chip(d, a * 3, b * 3) if s == "retro" else air(d, a, b, .5, q=2.6, rise=.6, fall=.6) + .35 * osc(bend(a * .5, b * .5, d), d, "tri") * np.sin(np.pi * T(d) / d), 1)); at += d + .01
    return lay(at + .02, *P)
def page_turn(s, k):
    if s == "retro": return lay(.22, (0, chip(.12, 5000, 11000, .7), .7), (.14, chip(.05, 7000, 3000, .1), 1))
    sec = (.42, .3)[k]; a = air(sec, 1500, 5200, .7, q=1., rise=1.3, fall=1.6); crackle = np.interp(np.arange(len(a)), np.arange(0, len(a) + 400, 400), R.uniform(.25, 1, len(a) // 400 + 2)[:len(np.arange(0, len(a) + 400, 400))])
    return lay(sec + .1, (0, a * crackle, 1), (sec * .72, burst(.08, 500, 4500, .015), .5))
def countdown(s, k): return tune(s, (A5, A5, A5, A5 * 2) if k == 0 else (A5, A5 * 2), 1. if k == 0 else .5, .8)
CUES = [whoosh, swipe, zoom, riser, reverse, boom, hit, drop, pop, click, tick, typing, ding, notification, success, fail, sparkle, logo, cash, shutter, glitch, scratch, page_turn, countdown]
MOVING = {"whoosh", "swipe", "zoom", "page_turn"}  # these land on their loudest moment; struck sounds land on their start
LANDS = {"riser": (1.97, 1.18), "reverse": (.89, .69), "countdown": (3., .5)}
DRY = {"riser", "reverse", "typing", "click", "tick", "glitch", "scratch", "shutter", "page_turn", "swipe", "pop"}


def make(style, cue, k):
    global R
    R = np.random.default_rng(zlib.crc32(f"{style}/{cue.__name__}/{k}".encode()))
    a = finish(style, cue(style, k), cue.__name__ in DRY)
    if a.ndim == 1: a = np.stack([a, a], 1)
    a = eq(a, 22); mono = np.sqrt((a ** 2).mean(1)); n = N(.05)
    level = np.sqrt(np.convolve(np.r_[np.zeros(n), mono, np.zeros(n)] ** 2, np.ones(n) / n, "same"))[n:-n]
    end = np.where(level > level.max() * .003)[0][-1] + 1; a, level = a[:end], level[:end]
    gain = min(.2 / level.max(), .84 / abs(a).max())
    return np.concatenate([fade(a * gain, .0008, min(.03, len(a) / SR / 5)), np.zeros((N(.02), 2))]), (LANDS[cue.__name__][k] if cue.__name__ in LANDS else int(level.argmax()) / SR if cue.__name__ in MOVING else 0)
def save(a, path):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libmp3lame", "-q:a", "3", path], input=a.astype(np.float32).tobytes(), check=True)
if __name__ == "__main__":
    index, jobs = {}, []
    with ThreadPoolExecutor(8) as pool:
        for s in STYLES:
            os.makedirs(f"{ROOT}/public/sounds/{s}", exist_ok=True); index[s] = {}
            for cue in CUES:
                index[s][cue.__name__] = []
                for k in (0, 1):
                    a, hit_at = make(s, cue, k); f = f"{s}/{cue.__name__}-{k + 1}.mp3"
                    index[s][cue.__name__].append({"file": f, "seconds": round(len(a) / SR, 2), "hit": round(hit_at, 2)}); jobs.append(pool.submit(save, a, f"{ROOT}/public/sounds/{f}"))
        for j in jobs: j.result()
    open(ROOT + "/src/styles.js", "w").write("// Written by synth.py\nexport const styles = " + json.dumps(STYLES, indent=1) + ";\nexport const sets = " + json.dumps(index, separators=(",", ":")) + ";\n")
    print(len(jobs), "sounds")
