#!/usr/bin/env python3
"""Ep32 Door to Hell — FRESH SFX, synthesized locally (no Midas reuse).

  fire-crackle.wav : 60 s bed — brown-noise fire roar + random crackle pops
                     (exponentially decaying noise bursts, random 25-160 ms
                     spacing) + occasional larger pops. The crater's voice.
  rumble.wav       : 60 s bed — low brown-noise rumble with slow 0.1 Hz swell,
                     for the 1971 collapse / ignition stretch (S4-S6).
  wind-bed.wav     : 60 s — library wind-commons.wav looped with crossfades.
  boom.wav         : one-shot deep hit (library deep-hit-boom-kenney.ogg).
  whoosh.wav       : one-shot whoosh (library whoosh-deep-openverse.mp3).
  ignite.wav       : one-shot ignition whoosh — crackle burst + rising noise
                     sweep, 1.2 s, for S6 "set the escaping gas on fire".
All 48 kHz mono. Levels are set in mix_ep32.py, not here.
"""
import numpy as np
from scipy.io import wavfile

SR = 48000
D = "public/sfx-ep32"
rng = np.random.default_rng(1971)

def write(name, x):
    x = np.clip(x, -1, 1)
    wavfile.write(f"{D}/{name}", SR, (x * 32767).astype(np.int16))
    print(f"{name}: {len(x)/SR:.2f}s rms={np.sqrt(np.mean(x**2)):.4f}")

def brown(n, leak=0.998):
    w = rng.standard_normal(n)
    out = np.zeros(n)
    acc = 0.0
    for i in range(n):
        acc = leak * acc + w[i]
        out[i] = acc
    out /= np.max(np.abs(out)) + 1e-9
    return out

def lowpass(x, alpha=0.02):
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += alpha * (x[i] - acc)
        y[i] = acc
    return y

# --- fire crackle bed, 60 s -------------------------------------------------
n = 60 * SR
roar = lowpass(brown(n, 0.995), 0.008) * 0.35          # low fire roar
crackle = np.zeros(n)
t = 0
while t < n:
    dur = int(rng.uniform(0.008, 0.05) * SR)           # pop length 8-50 ms
    amp = rng.uniform(0.15, 1.0) ** 2                  # mostly small pops
    burst = rng.standard_normal(dur) * np.exp(-np.arange(dur) / (dur / 3.0))
    crackle[t:t + dur] += amp * burst
    t += int(rng.uniform(0.025, 0.16) * SR)            # 25-160 ms spacing
# a few big pops
for _ in range(24):
    t0 = int(rng.uniform(0, 58) * SR)
    dur = int(rng.uniform(0.05, 0.12) * SR)
    burst = rng.standard_normal(dur) * np.exp(-np.arange(dur) / (dur / 2.5))
    crackle[t0:t0 + dur] += 1.2 * burst
fire = roar + crackle * 0.8
# slow breathing of the fire (0.07 Hz swell)
fire *= (0.85 + 0.15 * np.sin(2 * np.pi * 0.07 * np.arange(n) / SR))
write("fire-crackle.wav", fire * 0.5)

# --- rumble bed, 60 s -------------------------------------------------------
rumble = lowpass(brown(n, 0.999), 0.004)
rumble *= (0.7 + 0.3 * np.sin(2 * np.pi * 0.1 * np.arange(n) / SR + 1.3))
write("rumble.wav", rumble * 0.6)

# --- wind bed, 60 s (loop library wind with 1 s crossfades) -----------------
_, w = wavfile.read(f"{D}/wind-15s.wav")
w = w.astype(np.float64) / 32768.0
seg = len(w)
out = np.zeros(n)
pos = 0
first = True
while pos < n:
    take = min(seg, n - pos)
    chunk = w[:take].copy()
    if not first:
        f = min(SR, take)
        fade = np.linspace(0, 1, f)
        out[pos:pos + f] = out[pos:pos + f] * (1 - fade) + chunk[:f] * fade
        out[pos + f:pos + take] = chunk[f:]
    else:
        out[pos:pos + take] = chunk
        first = False
    pos += take - (SR if pos + take < n else 0)
write("wind-bed.wav", out * 0.8)

# --- ignition one-shot, 1.2 s ----------------------------------------------
m = int(1.2 * SR)
sweep = rng.standard_normal(m)
# rising band: crude highpass via diff, amplitude ramps up then decays
hp = np.diff(np.concatenate([[0], sweep]))
env = np.minimum(np.arange(m) / (0.25 * SR), 1.0) * np.exp(-np.arange(m) / (0.5 * SR))
ignite = hp * env
ignite += crackle[:m] * 0.9 * env
write("ignite.wav", ignite * 0.9)

print("DONE")
