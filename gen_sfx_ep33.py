#!/usr/bin/env python3
"""Ep33 Green Children of Woolpit — FRESH SFX, synthesized locally (no Midas reuse, no Ep32 reuse).

  wind-bed.wav    : 72 s — library wind-commons.wav looped with crossfades (harvest field wind).
  crickets-bed.wav: 72 s — library night-crickets looped (dusk field ambience, outdoor beats only).
  rustle.wav      : 65 s bed — sparse filtered-noise rustle bursts (wheat / broad-bean pods
                    being handled), gated to S6-S7 in the mix.
  birdsong.wav    : 65 s bed — sparse procedural chirps (sine glides 2.8-4.2 kHz, 2-3 syllables
                    per phrase), gated to S2 + S9 in the mix. Kept low; drop in mix if it
                    measures too synthetic.
  music-raw.wav   : "Long Note Three" — Kevin MacLeod (CC BY 4.0), 0-72 s slice.
  One-shots (library, trimmed to 48 kHz mono):
    boom.wav      : deep-hit-boom-kenney (hook @0.0, breaking second @S10).
    bell.wav      : bell-heavy-kenney (manor bell @S4).
    door.wav      : door-creak-kenney (manor door @S4).
    paper.wav     : paper-page-flip-kenney (chronicles @S11).
    heartbeat.wav : heartbeat-commons, first 4 beats (boy's death @S8).
    whoosh.wav    : whoosh-page-kenney (vision transition @S10, payoff @S12).
All 48 kHz mono. Levels are set in mix_ep33.py, not here.
"""
import subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import lfilter, butter, sosfilt

SR = 48000
D = "public/sfx-ep33"
LIB = "/home/hatch/workspace/sfx-music-library"
rng = np.random.default_rng(1154)  # reign of King Stephen

import os
os.makedirs(D, exist_ok=True)

def write(name, x):
    x = np.clip(x, -1, 1)
    wavfile.write(f"{D}/{name}", SR, (x * 32767).astype(np.int16))
    print(f"{name}: {len(x)/SR:.2f}s rms={np.sqrt(np.mean(x**2)):.4f}")

def run(cmd, tag):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(f"[{tag}] FAILED\n{r.stderr[-1500:]}")
        raise SystemExit(1)
    print(f"[{tag}] ok")

def brown(n, leak=0.998):
    w = rng.standard_normal(n)
    out = lfilter([1.0], [1.0, -leak], w)
    out /= np.max(np.abs(out)) + 1e-9
    return out

def loop_bed(src, name, dur=72.0):
    """Loop a library file to `dur` seconds with 1 s crossfades (Ep32 pattern)."""
    tmp = f"{D}/_loop-tmp.wav"
    run(["ffmpeg", "-y", "-v", "error", "-i", src,
         "-af", "aresample=48000", "-ac", "1", "-ar", "48000", tmp], f"decode-{name}")
    _, w = wavfile.read(tmp)
    w = w.astype(np.float64) / 32768.0
    n = int(dur * SR)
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
    os.remove(tmp)
    write(name, out * 0.8)

# --- beds --------------------------------------------------------------------
loop_bed(f"{LIB}/sfx/wind-commons.wav", "wind-bed.wav")
loop_bed(f"{LIB}/sfx/night-crickets-openverse.mp3", "crickets-bed.wav")

# rustle bed: sparse bandpassed-noise bursts (wheat / bean pods)
n = 72 * SR
rustle = np.zeros(n)
sos = butter(4, [1200, 6500], btype="bandpass", fs=SR, output="sos")
t = 0
while t < n:
    dur = min(int(rng.uniform(0.08, 0.22) * SR), n - t)
    amp = rng.uniform(0.15, 0.8) ** 2
    env = np.exp(-np.arange(dur) / (dur / 2.5)) * np.minimum(1, np.arange(dur) / (dur * 0.15))
    burst = rng.standard_normal(dur) * env
    rustle[t:t + dur] += amp * burst
    t += int(rng.uniform(0.4, 1.4) * SR)
rustle = sosfilt(sos, rustle)
rustle /= np.max(np.abs(rustle)) + 1e-9
write("rustle.wav", rustle * 0.6)

# birdsong bed: sparse chirp phrases (sine glides, 2-3 syllables)
birds = np.zeros(n)
t = int(rng.uniform(1.0, 3.0) * SR)
while t < n:
    syllables = int(rng.integers(2, 4))
    f0 = rng.uniform(2800, 3600)
    for s in range(syllables):
        dur = min(int(rng.uniform(0.07, 0.14) * SR), n - t)
        if dur <= 0:
            break
        f1 = f0 * rng.uniform(1.15, 1.45)
        ph = np.cumsum(np.linspace(f0, f1, dur) / SR) * 2 * np.pi
        env = np.sin(np.pi * np.arange(dur) / dur) ** 2
        amp = rng.uniform(0.10, 0.30)
        birds[t:t + dur] += amp * np.sin(ph) * env
        t += dur + int(rng.uniform(0.03, 0.08) * SR)
    t += int(rng.uniform(2.0, 5.0) * SR)
write("birdsong.wav", birds)

# music slice: Long Note Three, 0-65 s
run(["ffmpeg", "-y", "-v", "error", "-i",
     f"{LIB}/music/deep-mystery-long-note-three.mp3",
     "-af", "aresample=48000,atrim=0:72,asetpts=PTS-STARTPTS",
     "-ac", "1", "-ar", "48000", f"{D}/music-raw.wav"], "music-slice")

# --- one-shots ---------------------------------------------------------------
for src, name, trim in [
    (f"{LIB}/sfx/deep-hit-boom-kenney.ogg", "boom.wav", None),
    (f"{LIB}/sfx/bell-heavy-kenney.ogg", "bell.wav", None),
    (f"{LIB}/sfx/door-creak-kenney.ogg", "door.wav", None),
    (f"{LIB}/sfx/paper-page-flip-kenney.ogg", "paper.wav", None),
    (f"{LIB}/sfx/heartbeat-commons.wav", "heartbeat.wav", "0:5"),
    (f"{LIB}/sfx/whoosh-page-kenney.ogg", "whoosh.wav", None),
]:
    af = "aresample=48000"
    if trim:
        af = f"atrim={trim},asetpts=PTS-STARTPTS,{af}"
    run(["ffmpeg", "-y", "-v", "error", "-i", src, "-af", af,
         "-ac", "1", "-ar", "48000", f"{D}/{name}"], f"oneshot-{name}")

print("Ep33 SFX done.")
