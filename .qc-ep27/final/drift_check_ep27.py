#!/usr/bin/env python3
"""Drift check: cross-correlate final render audio vs mix-comp.wav in windows.
Reports lag (final - mix) per window and length ratio. Positive lag = final audio
arrives later than mix at that point (progressive stretch if lag grows)."""
import sys, wave
import numpy as np

SR = 16000

def load(p):
    with wave.open(p) as w:
        n = w.getnframes()
        data = w.readframes(n)
    a = np.frombuffer(data, dtype=np.int16).astype(np.float64) / 32768.0
    return a

final = load(sys.argv[1])
mix = load(sys.argv[2])
print(f"final len {len(final)/SR:.3f}s  mix len {len(mix)/SR:.3f}s  ratio {len(final)/len(mix):.5f}")

windows = [(2, 8), (13, 19), (28, 34), (40, 46), (48, 54), (56, 61)]
for (t0, t1) in windows:
    s0, s1 = int(t0*SR), int(t1*SR)
    f = final[s0:s1]
    m = mix[s0:s1]
    f = f - f.mean(); m = m - m.mean()
    # search lag in +-0.5s
    maxlag = int(0.5*SR)
    best_lag, best_c = 0, -1e9
    for lag in range(-maxlag, maxlag+1):
        if lag >= 0:
            a, b = f[lag:], m[:len(m)-lag] if lag else m
        else:
            a, b = f[:lag], m[-lag:]
        n = min(len(a), len(b))
        if n < SR:
            continue
        c = np.dot(a[:n], b[:n]) / (np.linalg.norm(a[:n]) * np.linalg.norm(b[:n]) + 1e-12)
        if c > best_c:
            best_c, best_lag = c, lag
    print(f"window {t0:>2}-{t1:>2}s: lag {best_lag/SR:+.3f}s  corr {best_c:.3f}")
