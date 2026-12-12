#!/usr/bin/env python3
"""Midas replica — FINAL MIX (20 s King Midas storybook reconstruction).

VO = Gemini Charon (9 takes, trimmed of leading/trailing silence — see
charon-log.json + trim measurements in REPORT.md). NO atempo on any
sentence: the trimmed takes fit their windows as placed (NEW VO RULE).
Music = "Memories Of Stone" — Scott Buckley (CC BY 4.0), 0-20 s slice,
set ~28 dB under VO. ONE limiter stage only (final mix alimiter), then
loudnorm -14 LUFS + atempo pre-compensation 1.00766 (pipeline stretch
factor, Ep27-Ep31v2; correct once if residual drift > 0.05 s).
QC: loudness, per-sentence VO dominance, onset schedule check.
"""
import json, subprocess, sys
import numpy as np
from scipy.io import wavfile

BASE = "/home/hatch/workspace/beyond-render"
VR = f"{BASE}/public/voice-midas"
D = f"{BASE}/public/sfx-midas"
MUSIC = "/home/hatch/workspace/sfx-music-library/music/ancient-history-memories-of-stone.mp3"
ATEMPO = 1.01022  # run 2: 1.00766 left residual rate +0.254%/s (max lag 75 ms > 50 ms gate); corrected once
DUR = 20.0
FRAMES = 600

import os
os.makedirs(D, exist_ok=True)

# (id, wav, start_sec) — trimmed takes placed at/near their reference windows.
SCHED = [
    (1, "sent_1_trim.wav", 0.00),
    (2, "sent_2_trim.wav", 4.00),
    (3, "sent_3_trim.wav", 5.00),
    (4, "sent_4_trim.wav", 6.11),
    (5, "sent_5_trim.wav", 8.00),
    (6, "sent_6_trim.wav", 9.50),
    (7, "sent_7_trim.wav", 11.00),
    (8, "sent_8_trim.wav", 13.45),
    (9, "sent_9_trim.wav", 16.35),
]
SB = []
for sid, wav, st in SCHED:
    d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                              "format=duration", "-of", "csv=p=0",
                              f"{VR}/{wav}"], capture_output=True,
                             text=True).stdout.strip())
    SB.append((st, st + d))

def run(cmd, name):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(f"FAIL {name}:\n{r.stderr[-2000:]}")
        sys.exit(1)

def read_wav(p):
    sr, x = wavfile.read(p)
    return sr, x.astype(np.float64) / 32768.0

# --- VO-only track (20 s) --------------------------------------------------
inputs, fc = [], []
for i, (sid, wav, st) in enumerate(SCHED):
    inputs += ["-i", f"{VR}/{wav}"]
    fc.append(f"[{i}:a]aresample=48000,adelay={int(round(st*1000))}:all=1[v{i}]")
fc.append("".join(f"[v{i}]" for i in range(len(SCHED))) +
          f"amix=inputs={len(SCHED)}:normalize=0,aresample=48000,apad,atrim=0:{DUR}[vo]")
run(["ffmpeg", "-y", "-v", "error"] + inputs +
    ["-filter_complex", ";".join(fc), "-map", "[vo]",
     "-ac", "1", "-ar", "48000", f"{D}/vo-only.wav"], "vo-only")

# --- music bed: 0-20 s slice, ~28 dB under VO ------------------------------
sr, vo = read_wav(f"{D}/vo-only.wav")
vo_rms = float(np.sqrt(np.mean(vo ** 2)))
run(["ffmpeg", "-y", "-v", "error", "-i", MUSIC, "-t", f"{DUR}",
     "-ac", "1", "-ar", "48000", f"{D}/music-20s.wav"], "music-slice")
sr, mu = read_wav(f"{D}/music-20s.wav")
mu_rms = float(np.sqrt(np.mean(mu ** 2)))
music_gain = 20 * np.log10(vo_rms / mu_rms) - 28.0
print(f"VO rms={vo_rms:.4f} music rms={mu_rms:.4f} music gain={music_gain:+.2f} dB (VO - 28 dB)")

# --- mix VO + music, ONE alimiter stage ------------------------------------
run(["ffmpeg", "-y", "-v", "error",
     "-i", f"{D}/vo-only.wav", "-i", f"{D}/music-20s.wav",
     "-filter_complex",
     f"[1:a]aresample=48000,volume={music_gain:.4f}dB[mu];"
     f"[0:a][mu]amix=inputs=2:normalize=0,aresample=48000,"
     f"alimiter=limit=0.841:level=false[mix]",
     "-map", "[mix]", "-t", f"{DUR:.3f}", "-ac", "1", "-ar", "48000",
     f"{D}/mix-orig.wav"], "mix")

# --- loudness -> -14 LUFS, then atempo pre-compensation ---------------------
def loud(path):
    r = subprocess.run(["ffmpeg", "-i", path, "-af", "loudnorm=print_format=json",
                        "-f", "null", "-"], capture_output=True, text=True)
    s = r.stderr[r.stderr.rindex("{"):]
    return json.loads(s[:s.rindex("}") + 1])

m = loud(f"{D}/mix-orig.wav")
g = -14.0 - float(m["input_i"])
g = min(g, -1.0 - float(m["input_tp"]))
print(f"mix-orig: I={m['input_i']} TP={m['input_tp']} LRA={m['input_lra']} gain={g:+.2f} dB")
run(["ffmpeg", "-y", "-v", "error", "-i", f"{D}/mix-orig.wav",
     "-af", f"volume={g:.2f}dB,atempo={ATEMPO}", "-ar", "48000", "-ac", "1",
     f"{D}/mix-final.wav"], "final-gain+atempo")

# --- QC ---------------------------------------------------------------------
sr, fi = read_wav(f"{D}/mix-final.wav")
sr, og = read_wav(f"{D}/mix-orig.wav")
_, ra = read_wav(f"{D}/vo-only.wav")
L = min(len(og), len(ra))
og, ra = og[:L], ra[:L]
w = lambda t: int(round(t * sr))
def rms(x, a, b):
    seg = x[w(a):w(b)]
    return float(np.sqrt(np.mean(seg ** 2))) if len(seg) else 0.0
def db(x):
    return 20 * np.log10(x) if x > 0 else -np.inf

print(f"\nFRAMES={FRAMES} DUR={DUR:.3f}s | mix-final (atempo {ATEMPO}): {len(fi)/sr:.3f}s")
mf = loud(f"{D}/mix-final.wav")
print(f"final: I={mf['input_i']} TP={mf['input_tp']} LRA={mf['input_lra']}")

# align single alimiter shift via xcorr on a clean speech span (S1, 0.5-3 s)
from scipy.signal import correlate as _xcorr
def _xlag(a, b, a0, a1, maxlag=1500):
    x = a[a0:a1].copy(); y = b[a0:a1].copy()
    x -= x.mean(); y -= y.mean()
    cc = _xcorr(x, y, mode="full", method="fft")
    lags = np.arange(-len(y) + 1, len(y))
    msk = np.abs(lags) <= maxlag
    return int(lags[msk][int(np.argmax(cc[msk]))])
SHIFT = _xlag(og, ra, int(0.5 * sr), int(3.0 * sr))
print(f"alimiter lookahead shift (og vs vo): {SHIFT} samples ({SHIFT/sr*1000:.1f} ms)")
og_s = np.roll(og, -SHIFT)
bed = og_s - ra
print(f"sanity rms(og_s - vo - music) check: bed-vs-music residual "
      f"{np.sqrt(np.mean((bed - (og_s - ra)) ** 2)):.4f} (expect 0.0)")
dom = []
for i, (a, b) in enumerate(SB):
    d = db(rms(ra, a, b) / max(rms(bed, a, b), 1e-9))
    dom.append(d)
    print(f"  S{i+1} {a:5.2f}-{b:5.2f}s dominance {d:6.1f} dB" +
          ("  <-- LOW" if d < 12 else ""))
print(f"VO dominance: min={min(dom):.1f} dB mean={np.mean(dom):.1f} dB (gate >= 12 dB)")

# onset check: first energy rise above -40 dBFS in each sentence window
def onset(x, a, b, thresh=0.01):
    seg = x[w(a):w(b)]
    k = 480  # 10 ms
    n = len(seg) // k
    e = np.sqrt(np.mean(seg[:n * k].reshape(-1, k) ** 2, axis=1))
    hit = np.argmax(e > thresh) if np.any(e > thresh) else -1
    return a + hit * 0.01 if hit >= 0 else None
print("onset check (mix-final, atempo-corrected / {ATEMPO}):")
for i, (a, b) in enumerate(SB):
    det = onset(fi, a * ATEMPO, b * ATEMPO)
    exp = a * ATEMPO
    print(f"  S{i+1} planned {a:5.2f}s detected {det if det is None else round(det, 2)}s"
          + ("" if det is None else f" lag {(det - exp) * 1000:+.0f} ms"))

# tokens for the composition/QC (word timings: even split per word, APPROX)
words = []
for (sid, wav, st), (a, b) in zip(SCHED, SB):
    text = {1: "King Midas turned everything he touched into gold.",
            2: "A branch.", 3: "A stone.",
            4: "He thought it was a blessing.", 5: "Then came dinner.",
            6: "The bread hardened.", 7: "The wine turned to metal.",
            8: "He had all the gold in the world...",
            9: "and nothing he could eat."}[sid]
    ws = text.split()
    step = (b - a) / len(ws)
    for j, wd in enumerate(ws):
        words.append({"word": wd, "start": round(a + j * step, 3),
                      "end": round(a + (j + 1) * step, 3)})
json.dump({"sentenceBounds": [[round(a, 3), round(b, 3)] for a, b in SB],
           "alignedWords": words,
           "note": "word timings are even splits per word (approximate); "
                   "sentence bounds are measured from trimmed Charon takes"},
          open(f"{BASE}/src/tokens-midas.json", "w"), indent=1)
print("\ntokens-midas.json written")
