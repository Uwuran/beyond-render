#!/usr/bin/env python3
"""Ep31 v2 — procedural Visual Investigation sound (STYLE.md §7). NO licensed music.

Synthesizes, from src/tokens-ep31v2.json (sentence bounds):
  beds.wav   — low-D drone (D2 73.42 Hz + D3 + A2, slow tremolo) full duration
               + pizzicato ostinato Dm–Bb–Gm–A in eighths, ONLY in the slow
               sections (§A–D and §F), silent during the §E timed run.
  ticks.wav  — pendulum ticks: every 0.5 s in the minute-scale sections
               (§C–D), then 1 tick per event second in the §E timed run
               (accent every 5th tick). Full duration, silence elsewhere.
  thump.wav  — ONE deep thump (55 Hz sine burst, 0.7 s decay) at T+0.
  shutter.wav — camera-shutter click (short filtered noise burst + click).
  paper.wav  — paper rustle (band-passed noise, 0.5 s).
  morse.wav  — Morse dits spelling "NYOS" (·−· ·−− −−− ···) at ~18 wpm.
  rewind.wav — rewind sweep (noise, band-pass sweeping 400→4000 Hz, 1.2 s).
All 48 kHz mono float32 WAV. One-shots are placed by the MIX script at SB
anchors (see mix_ep31_v2.py); beds/ticks are full-duration tracks.
"""
import json, os
import numpy as np
from scipy.io import wavfile

TOK = "src/tokens-ep31v2.json"
OUT = "public/sfx-ep31v2"
os.makedirs(OUT, exist_ok=True)
SR = 48000

toks = json.load(open(TOK))
SB = [(s[0], s[1]) for s in toks["sentenceBounds"]]
WORDS = toks["alignedWords"]
FRAMES = int(round((SB[-1][1] + 1.8) * 30))
DUR = FRAMES / 30.0
print(f"DUR={DUR:.3f}s FRAMES={FRAMES}")

def wordAt(w, sent=None):
    cands = [x for x in WORDS if x["word"].strip(".,?!").lower() == w.lower()]
    if sent is not None:
        cands = [x for x in cands if SB[sent][0] - 0.1 <= x["start"] <= SB[sent][1] + 0.1]
    assert cands, f"word {w!r} not found"
    return cands[0]["start"]

# --- anchors (0-based sentence index) --------------------------------------
T_TURNED = wordAt("turned", 8)   # S9 breaking second = T+0
SLOW_WIN = [(0.0, SB[7][1]),      # §A–D: slow sections (S1–S8)
            (SB[10][0], DUR)]    # §F: verdict + evidence map (S11–S13)
TICK_MIN_WIN = [(SB[3][0], SB[7][1])]  # §C–D minute-scale: tick every 0.5 s
TICK_RUN_START = T_TURNED          # §E timed run: 1 tick / event second
TICK_RUN_LEN = 8.0

def save(name, x):
    x = np.clip(x, -1.0, 1.0)
    wavfile.write(os.path.join(OUT, name), SR, (x * 32767).astype(np.int16))
    print(f"  {name}: {len(x)/SR:.2f}s peak {np.max(np.abs(x)):.3f}")

# --- beds: drone + pizzicato ------------------------------------------------
t = np.arange(int(DUR * SR)) / SR
drone = (0.50 * np.sin(2 * np.pi * 73.42 * t) +
         0.30 * np.sin(2 * np.pi * 146.83 * t) +
         0.20 * np.sin(2 * np.pi * 110.00 * t) +
         0.08 * np.sin(2 * np.pi * 293.66 * t))
drone *= (0.85 + 0.15 * np.sin(2 * np.pi * 0.1 * t))       # slow tremolo
drone *= np.minimum(1.0, t / 1.5)                          # 1.5 s fade-in
drone *= np.minimum(1.0, (DUR - t) / 1.5)                  # 1.5 s fade-out

def pluck(f, t0, dur=0.9, amp=1.0):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    env = np.exp(-tt / 0.16)
    sig = amp * (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * 2 * f * tt)) * env
    # pick transient: 3 ms of noise
    sig[:int(0.003 * SR)] += amp * 0.4 * np.random.default_rng(7).normal(0, 1, int(0.003 * SR)) * np.exp(-np.arange(int(0.003 * SR)) / (0.001 * SR))
    return t0, sig

# Ostinato Dm–Bb–Gm–A, eighths at 100 BPM (0.30 s each), 12 eighths = 3.6 s/cycle
SEQ = [146.83, 174.61, 220.00,   # Dm: D F A
       116.54, 146.83, 174.61,   # Bb: Bb D F
       196.00, 233.08, 293.66,   # Gm: G Bb D
       110.00, 138.59, 164.81]   # A:  A C# E
pizz = np.zeros_like(t)
for (a, b) in SLOW_WIN:
    tt = a
    k = 0
    while tt < b - 0.3:
        f = SEQ[k % 12]
        t0, sig = pluck(f, tt, amp=0.5)
        i0 = int(t0 * SR)
        n = min(len(sig), len(pizz) - i0)
        if n > 0:
            pizz[i0:i0 + n] += sig[:n]
        tt += 0.30
        k += 1
beds = 0.5 * drone + 0.5 * pizz
# gentle overall level: drone bed ~ -30 dB under VO is set in the mix; here keep peak ~0.5
save("beds.wav", beds / max(1.0, np.max(np.abs(beds)) * 1.4))

# --- ticks ------------------------------------------------------------------
ticks = np.zeros_like(t)
def tick_at(t0, amp=1.0, accent=False):
    n = int(0.09 * SR)
    tt = np.arange(n) / SR
    # wooden pendulum tick: 1800 Hz blip + 800 Hz body, fast decay
    sig = amp * (np.sin(2 * np.pi * 1800 * tt) * np.exp(-tt / 0.012) +
                 0.6 * np.sin(2 * np.pi * 800 * tt) * np.exp(-tt / 0.02))
    if accent:
        sig *= 1.6
    i0 = int(t0 * SR)
    if 0 <= i0 < len(ticks) - n:
        ticks[i0:i0 + n] += sig
for (a, b) in TICK_MIN_WIN:
    tt = a
    while tt < b:
        tick_at(tt)
        tt += 0.5
for k in range(int(TICK_RUN_LEN)):
    tick_at(TICK_RUN_START + k * 1.0, accent=(k % 5 == 0))
save("ticks.wav", ticks)

# --- one-shots ----------------------------------------------------------------
def one_shot(name, sig, sr=SR):
    save(name, sig)

# deep thump: 55 Hz sine burst, 0.7 s exp decay + sub 30 Hz
n = int(0.7 * SR); tt = np.arange(n) / SR
thump = (np.sin(2 * np.pi * 55 * tt) * np.exp(-tt / 0.18) +
         0.5 * np.sin(2 * np.pi * 30 * tt) * np.exp(-tt / 0.25))
one_shot("thump.wav", thump)

# shutter: 2 ms click + 60 ms filtered-noise burst
rng = np.random.default_rng(3)
n = int(0.09 * SR); tt = np.arange(n) / SR
noise = rng.normal(0, 1, n)
# crude high-pass by differencing
hp = np.diff(np.concatenate([[0], noise]))
shutter = hp * np.exp(-tt / 0.015) * 1.2 + np.sin(2 * np.pi * 2500 * tt) * np.exp(-tt / 0.004) * 0.8
one_shot("shutter.wav", shutter)

# paper: band-passed noise 0.5 s (rustle = noise * slow random envelope)
n = int(0.5 * SR)
noise = rng.normal(0, 1, n)
# band-pass approx: diff twice (high-pass) then moving average (low-pass)
bp = np.convolve(np.diff(np.concatenate([[0], noise])), np.ones(24) / 24, mode="same")
envp = 0.4 + 0.6 * np.abs(np.sin(np.arange(n) / SR * 2 * np.pi * 9))
paper = bp * envp * np.exp(-np.arange(n) / SR / 0.22) * 1.5
one_shot("paper.wav", paper)

# morse "NYOS": -. -.-- --- ... at 18 wpm (dit 0.067 s, dah 0.20 s, gap 0.067 s)
CODE = {"N": "-.", "Y": "-.--", "O": "---", "S": "..."}
DIT, DAH, GAP = 0.067, 0.20, 0.067
seq = []
for ch in "NYOS":
    for sym in CODE[ch]:
        seq.append((DAH if sym == "-" else DIT))
        seq.append(GAP)
    seq.append(GAP * 2)  # letter gap
total = sum(seq) + 0.1
n = int(total * SR); tt = np.arange(n) / SR
morse = np.zeros(n)
cur = 0.05
for d in seq:
    i0, i1 = int(cur * SR), int((cur + d) * SR)
    if d > GAP + 0.001:  # a tone (dit/dah), not a gap
        m = (i1 - i0)
        mtt = np.arange(m) / SR
        mamp = np.minimum(1.0, mtt / 0.005) * np.minimum(1.0, (d - mtt) / 0.005)
        morse[i0:i1] += np.sin(2 * np.pi * 880 * mtt) * mamp * 0.8
    cur += d
one_shot("morse.wav", morse)

# rewind sweep: noise band-pass sweeping 400 -> 4000 Hz over 1.2 s
n = int(1.2 * SR); tt = np.arange(n) / SR
noise = rng.normal(0, 1, n)
# sweep via phase-modulated sine + noise through a simple resonator is heavy;
# approximate: white noise * envelope * chirp tone mixed low
f0, f1 = 400.0, 4000.0
phase = 2 * np.pi * (f0 * tt + (f1 - f0) * tt ** 2 / (2 * 1.2))
chirp = np.sin(phase) * 0.25
bp = np.convolve(noise, np.ones(8) / 8, mode="same")
rewind = (bp * 0.5 + chirp) * np.minimum(1.0, tt / 0.1) * np.minimum(1.0, (1.2 - tt) / 0.15)
one_shot("rewind.wav", rewind)

print("DONE — files in", OUT)
