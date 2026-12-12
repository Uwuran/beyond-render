#!/usr/bin/env python3
"""Ep31 v2 final-file QC (adapted from qc_final_ep31.py).

Usage: python3 qc_final_ep31v2.py <final-mp4> [mix-orig-wav]
Checks:
  1. ffprobe: 1080x1920 h264+aac, duration, size
  2. drift vs ORIGINAL mix (envelope lag in 6s windows + length ratio).
     The render embeds the atempo'd mix (1.00766 pre-compensation); the
     pipeline stretch should bring it back into alignment with mix-orig.
     Gate: max |lag| <= 0.05 s.
  3. loudness direct on mp4 (load mp4 directly, no -ac 1 downmix)
  4. accents preserved: final-vs-mix envelope ratio at accent instants
     + accent peak vs local bed inside the final file itself
  5. final-vs-mix envelope correlation (render gain)
"""
import json, subprocess, sys
import numpy as np
from scipy.io import wavfile

FINAL = sys.argv[1]
MIX = sys.argv[2] if len(sys.argv) > 2 else "public/sfx-ep31v2/mix-orig.wav"
TOK = "src/tokens-ep31v2.json"

toks = json.load(open(TOK))
SB = [(s[0], s[1]) for s in toks["sentenceBounds"]]
WORDS = toks["alignedWords"]

def wordAt(w, sent=None):
    cands = [x for x in WORDS if x["word"].strip(".,?!").lower() == w.lower()]
    if sent is not None:
        cands = [x for x in cands if SB[sent][0] - 0.1 <= x["start"] <= SB[sent][1] + 0.1]
    assert cands, f"word {w!r} not found"
    return cands[0]["start"]

T_TURNED = wordAt("turned", 8)   # 35.96 — the breaking second
T_S6 = SB[5][0]                  # 20.58 — Monoun photo
T_S10 = SB[9][0]                 # 41.14 — map video
T_TAIL = SB[12][1]               # 59.86 — loop-back
ACCENTS = [("thump", T_TURNED, 0.70),
           ("shutter", 0.0, 0.09), ("shutter", T_S6, 0.09),
           ("shutter", T_S10, 0.09), ("shutter", T_TAIL, 0.09),
           ("rewind", 10.30, 0.80)]

def sh(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print("FAILED:", " ".join(cmd), "\n", r.stderr[-1500:]); sys.exit(1)
    return r

# --- 1. ffprobe ------------------------------------------------------------
r = sh(["ffprobe", "-v", "error", "-show_entries",
        "stream=width,height,codec_name", "-show_entries", "format=duration,size",
        "-of", "json", FINAL])
info = json.loads(r.stdout)
print("ffprobe:", json.dumps(info))

# --- decode final audio: left channel only (no -ac 1 downmix artefact) -----
sh(["ffmpeg", "-y", "-v", "error", "-i", FINAL, "-af", "pan=mono|c0=c0",
    "-ar", "48000", "-ac", "1", "/tmp/ep31v2-final-48k.wav"])
sr, fin = wavfile.read("/tmp/ep31v2-final-48k.wav")
fin = fin.astype(np.float64) / 32768.0
sr, mix = wavfile.read(MIX)
mix = mix.astype(np.float64) / 32768.0
print(f"final audio: {len(fin)/sr:.3f}s | mix-orig: {len(mix)/sr:.3f}s | "
      f"length ratio: {len(fin)/len(mix):.5f}")

def env(x, k=1024):
    n = len(x) - len(x) % k
    return np.sqrt(np.mean(x[:n].reshape(-1, k) ** 2, axis=1))

def db(x):
    return 20 * np.log10(x) if x > 0 else -np.inf

# --- 2. drift: envelope lag per 6s window ----------------------------------
ef, em = env(fin), env(mix)
print("\ndrift (envelope lag, final vs mix-orig, 6s windows):")
lags = []
for w0 in range(0, 60, 6):
    a0, a1 = int(w0 * 48000 / 1024), int(min(w0 + 6, len(mix) / sr) * 48000 / 1024)
    fa, ma = ef[a0:a1], em[a0:a1]
    if len(fa) < 10 or len(ma) < 10:
        continue
    fa = fa - fa.mean(); ma = ma - ma.mean()
    cc = np.correlate(fa, ma, mode="full")
    lag_bins = int(np.argmax(cc)) - (len(ma) - 1)
    lag_s = lag_bins * 1024 / 48000
    corr = cc.max() / (np.linalg.norm(fa) * np.linalg.norm(ma) + 1e-12)
    lags.append(abs(lag_s))
    print(f"  {w0:2d}-{w0+6:2d}s  lag {lag_s:+.3f}s  corr {corr:.2f}")
print(f"max |lag| = {max(lags):.3f}s  (gate <= 0.05s)")

# --- 3. loudness direct on mp4 ---------------------------------------------
r = subprocess.run(["ffmpeg", "-i", FINAL, "-af", "loudnorm=print_format=json",
                    "-f", "null", "-"], capture_output=True, text=True)
s = r.stderr[r.stderr.rindex("{"):]
j = json.loads(s[:s.rindex("}") + 1])
print(f"\nloudness (direct on mp4): I={j['input_i']} TP={j['input_tp']} LRA={j['input_lra']}")

# --- 4/5. envelope correlation + accent preservation -----------------------
L = min(len(fin), len(mix))
f2, m2 = fin[:L], mix[:L]
ef2, em2 = env(f2), env(m2)
corr = np.corrcoef(ef2, em2)[0, 1]
gain = float(np.median(ef2 / np.maximum(em2, 1e-9)))
print(f"\nfinal-vs-mix envelope corr: {corr:.3f} | median envelope ratio (render gain): {gain:.3f} ({db(gain):+.2f} dB)")
print("\naccents on final file (PRESERVATION: windowed-max final/mix envelope")
print("ratio at each accent vs the median render gain; windowed max is")
print("robust to the residual drift. The mix QC already proved audibility")
print("6/6 by diff-signal — this checks the render kept them):")
ok = 0
for name, t, dur in ACCENTS:
    i0 = int(max(0, t - 0.1) * 48000 / 1024); i1 = int((t + dur + 0.1) * 48000 / 1024)
    ea, emx = ef2[i0:i1], em2[i0:i1]
    if len(ea) == 0 or np.max(ea) == 0 or np.max(emx) == 0:
        print(f"  FAIL {name:7s} @{t:6.2f}s  (no data)"); continue
    ratio = np.max(ea) / np.max(emx)
    d = db(ratio / gain)
    status = "OK " if abs(d) <= 2.0 else "FAIL"
    if abs(d) <= 2.0: ok += 1
    print(f"  {status} {name:7s} @{t:6.2f}s  max-ratio {ratio:.3f} vs gain {gain:.3f} ({d:+.1f} dB)")
print(f"accents preserved in final: {ok}/{len(ACCENTS)} (|d| <= 2 dB vs render gain)")
print("\nDONE")
