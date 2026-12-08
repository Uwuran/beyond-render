#!/usr/bin/env python3
"""Accent check on the FINAL rendered file (corrected method).
Two parts, per accent anchor (from mix_ep22.py CRITICAL windows):
1. Final-file RMS in the accent window vs the mix twin's RMS in the same
   window — must match within 2 dB (proves the accent survived the encode
   at the right time; the mix twin's own fixed-diff vs the no-accent twin
   already proved audibility: all 6 >= +4 dB).
2. For booms only: energy bump vs 1 s earlier (valid because a boom starts
   at the word and decays; the riser/bell LEAD INTO the word, so the
   bump-vs-earlier method is invalid for them — their attack sits inside
   the baseline window).
Times are FIRST occurrences (machine appears in S3 and S10)."""
import json, subprocess, sys
import numpy as np

SR = 48000


def load(path):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR),
                        "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype=np.float32)


final = load(sys.argv[1])
mix = load("public/voice-ep22/mix.wav")
toks = json.load(open("src/tokens-ep22.json"))
times = {}
for w in toks["words"]:
    k = w["word"].lower().strip(".,!?'\"")
    if k not in times:
        times[k] = w["start"]


def rms(x, t0, t1):
    a, b = int(t0 * SR), int(t1 * SR)
    return 20 * np.log10(np.sqrt(np.mean(x[a:b] ** 2)) + 1e-9)


def energy(x, t0, t1):
    a, b = int(t0 * SR), int(t1 * SR)
    return np.mean(x[a:b] ** 2) + 1e-12


checks = [("boom@lost", "lost", -0.06, +0.18, True),
          ("boom@machine", "machine", -0.06, +0.18, True),
          ("boom@jammed", "jammed", -0.06, +0.42, True),
          ("riser@faster", "faster", -0.10, +0.42, False),
          ("bell@dead", "dead", -0.02, +0.80, False),
          ("boom@tanks", "tanks", -0.06, +0.18, True)]
print("accent window: final RMS vs mix RMS (match <=2 dB) | boom bump vs 1s earlier (>=+4 dB)")
for name, word, d0, d1, is_boom in checks:
    t = times[word]
    f_rms, m_rms = rms(final, t + d0, t + d1), rms(mix, t + d0, t + d1)
    line = f"{name} at {t:.2f}s: final {f_rms:.1f} dB vs mix {m_rms:.1f} dB (delta {f_rms-m_rms:+.1f})"
    if is_boom:
        bump = 10 * np.log10(energy(final, t, t + 0.8) / energy(final, t - 1.0, t - 0.2))
        line += f" | bump {bump:+.1f} dB {'PASS' if bump >= 4 else 'WEAK'}"
    print(line)
