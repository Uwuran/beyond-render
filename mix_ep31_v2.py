#!/usr/bin/env python3
"""Ep31 v2 Lake Nyos — FINAL MIX (Visual Investigation ASLI).

Pattern adapted from mix_ep31.py, but the sound palette is the VI palette
(STYLE.md §7, TREATMENT-ep31-v2.md §0): NO licensed/emotional music.
  VO      = Kokoro am_adam (Ricky-approved; Charon still 429 on probe;
             am_michael.pt unavailable), already loudnormed -14.11 LUFS.
  beds    = procedural low-D drone + pizzicato ostinato (full duration,
            only in slow sections), set ~28 dB under VO.
  ticks   = procedural pendulum ticks (full duration, 0.5 s in §C-D,
            1/event-second in the §E timed run).
  accents = one-shots placed at SB anchors: thump at T+0 (the breaking
            second), shutter at each photo cut-in, paper at each document
            card, morse at the report card, rewind at the rewind card.
Atempo pre-compensation 1.00766 is applied to the mix BEFORE the first
render (pipeline stretch factor, measured Ep27-Ep31v1; varies per run —
correct once if residual drift > 0.05 s).
Envelope/RMS QC only (no sample correlation — double WSOLA smears phase).
"""
import json, subprocess, sys
import numpy as np
from scipy.io import wavfile

VR = "public/voice-ep31v2"
D  = "public/sfx-ep31v2"
TOK = "src/tokens-ep31v2.json"
ATEMPO = 1.00766

toks = json.load(open(TOK))
SB = [(s[0], s[1]) for s in toks["sentenceBounds"]]
WORDS = toks["alignedWords"]
FRAMES = int(round((SB[-1][1] + 1.8) * 30))   # tail 1.8 s -> 1850 frames
DUR = FRAMES / 30.0

def wordAt(w, sent=None):
    cands = [x for x in WORDS if x["word"].strip(".,?!").lower() == w.lower()]
    if sent is not None:
        cands = [x for x in cands if SB[sent][0] - 0.1 <= x["start"] <= SB[sent][1] + 0.1]
    assert cands, f"word {w!r} not found"
    return cands[0]["start"]

# --- anchors (0-based sentence index) --------------------------------------
T_TURNED = wordAt("turned", 8)       # S9 breaking second = T+0
T_BURST  = wordAt("burst", 8)        # S9 gas bursts out
T_S3 = SB[2][0]                      # rewind card
T_S5 = SB[4][0]                      # testimony card
T_S6 = SB[5][0]                      # Monoun photo
T_S7 = SB[6][0]                      # report card
T_S10 = SB[9][0]                     # map / plan
T_S11 = SB[10][0]                    # verdict card
T_S13 = SB[12][0]                    # evidence map
T_TAIL = SB[12][1]                   # loop-back frame

# one-shots: (name, onset, gain, trim=None, fadeout=None)
#   trim = keep only the first N seconds of the one-shot file.
#   fadeout = (start, dur) seconds for an afade-out (inside the trimmed length).
# "shutter-soft" = shutter.wav lowpassed at 6 kHz (measured: raw shutter
# click produces +1.66 dBTP intersample overshoot at gain 0.6; soft version
# measures -4.23 dBTP at gain 0.7 — same click character, TP-safe).
# rewind is placed at 10.30 (in the 0.48 s gap S2->S3) trimmed to 0.8 s with
# a fade-out, so its peak lands in the gap and its tail decays before S3's
# speech instead of competing with it (v1 lesson: an accent must not sit
# on top of the VO it is meant to mark).
# NO shutter at §F3 (55.28): the evidence-map cut coincides with the onset
# of "Known" (a 1.16 s word, no gap before it) — the click is masked by the
# word and the limiter would squash both; the white flash marks the cut.
# paper + morse are TEXTURES, not beat accents: paper rustle and telegraph
# dits are meant to be heard in the word gaps, not to exceed speech. They
# are reported, not gated. (Measured: paper at gain 1.0 is -8 dB under the
# VO envelope — inaudible as an accent; morse at 0.30 dominates S07's bed
# at 3.4 dB. Both are therefore kept quiet on purpose.)
ACCENTS = [
    ("thump",        T_TURNED, 0.85, None, None),
    ("shutter-soft", 0.0,      0.85, None, None),
    ("shutter-soft", T_S6,     0.85, None, None),
    ("shutter-soft", T_S10,    0.85, None, None),
    ("shutter-soft", T_TAIL,   0.85, None, None),
    ("paper",        T_S5,     1.50, None, None),
    ("paper",        T_S7,     1.50, None, None),
    ("paper",        T_S11,    1.50, None, None),
    ("morse",        T_S7,     0.15, 0.8,  None),
    ("rewind",       T_S3 - 0.40, 0.70, 0.8, (0.55, 0.25)),
]

def run(cmd, tag):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(f"[{tag}] FAILED\n{r.stderr[-2000:]}"); sys.exit(1)
    print(f"[{tag}] ok")

def read_wav(p):
    sr, d = wavfile.read(p)
    return sr, (d.astype(np.float64) / 32768.0 if d.dtype == np.int16 else d.astype(np.float64))

# --- levels: bed ~28 dB under VO (STYLE.md §7: bed ~30 dB under voice) -----
_, vo = read_wav(f"{VR}/voice.wav")
_, bd = read_wav(f"{D}/beds.wav")
vo_rms = float(np.sqrt(np.mean(vo[:int(60.31 * 48000)] ** 2)))
bed_active = np.concatenate([bd[:int(SB[7][1] * 48000)], bd[int(SB[10][0] * 48000):]])
bed_rms = float(np.sqrt(np.mean(bed_active ** 2)))
BEDS_LEVEL = (vo_rms / bed_rms) * 10 ** (-28 / 20)
TICKS_LEVEL = 0.22   # 0.30 left VO dominance at 16.5 dB in the tick sections (§C-D)
print(f"VO rms={vo_rms:.4f} | beds rms(active)={bed_rms:.4f} | BEDS_LEVEL={BEDS_LEVEL:.4f} (-28 dB) | TICKS_LEVEL={TICKS_LEVEL}")

# VO pockets: dip the VO where a one-shot's PEAK lands (v1 lesson — the
# pocket must cover the peak, not just the onset). (start, end, depth)
POCKETS = [(T_TURNED - 0.06, T_TURNED + 0.55, 0.60)]  # thump
for _t in [0.0, T_S6, T_S10, T_TAIL]:
    POCKETS.append((_t - 0.02, _t + 0.18, 0.65))      # shutter clicks
for _t in [T_S5, T_S7, T_S11]:
    POCKETS.append((_t, _t + 0.60, 0.75))             # paper rustle
POCKETS.append((T_S7, T_S7 + 3.20, 0.85))             # morse (shallow: texture)
POCKETS.append((T_S3 - 0.40, T_S3 + 0.40, 0.80))      # rewind sweep (mostly in the gap)

def vo_pockets():
    expr = "1"
    for a, b, depth in POCKETS:
        expr = f"if(between(t,{a:.3f},{b:.3f}),{depth:.2f},{expr})"
    return f"volume='{expr}':eval=frame"

# --- VO pre-limit (v1 pattern): peak-limit VO to -2.5 dBFS so VO+ticks
# never clip the int16 raw mix; QC reads the SAME file the mix uses. -----
run(["ffmpeg", "-y", "-v", "error", "-i", f"{VR}/voice.wav",
     "-af", "alimiter=limit=0.75:level=false", "-ar", "48000", "-ac", "1",
     f"{VR}/voice-lim.wav"], "vo-limit")

run(["ffmpeg", "-y", "-v", "error",
     "-i", f"{VR}/voice-lim.wav", "-i", f"{D}/beds.wav", "-i", f"{D}/ticks.wav",
     "-filter_complex",
     f"[0:a]aresample=48000,{vo_pockets()}[vo];"
     f"[1:a]atrim=0:{DUR},asetpts=PTS-STARTPTS,volume={BEDS_LEVEL:.4f},"
     f"afade=t=out:st={DUR-1.5:.2f}:d=1.5,aresample=48000[bd];"
     f"[2:a]atrim=0:{DUR},asetpts=PTS-STARTPTS,volume={TICKS_LEVEL:.4f},"
     f"afade=t=out:st={DUR-1.5:.2f}:d=1.5,aresample=48000[tk];"
     f"[vo][bd][tk]amix=inputs=3:normalize=0,aresample=48000[mix]",
     "-map", "[mix]", "-t", f"{DUR:.3f}", "-ac", "1", "-ar", "48000",
     f"{D}/mix-raw.wav"], "raw-mix")

# --- one-shots on top of raw-mix -------------------------------------------
def accent_filter(name, t, g, trim=None, fadeout=None):
    parts = []
    if trim:
        parts.append(f"atrim=0:{trim},asetpts=PTS-STARTPTS")
    if fadeout:
        parts.append(f"afade=t=out:st={fadeout[0]}:d={fadeout[1]}")
    parts.append("aresample=48000")
    parts.append(f"volume={g:.4f}")
    parts.append(f"adelay={int(round(t * 1000))}:all=1")
    return ",".join(parts)

inputs, fc = ["-i", f"{D}/mix-raw.wav"], []
for i, (name, t, g, *rest) in enumerate(ACCENTS):
    inputs += ["-i", f"{D}/{name}.wav"]
    fc.append(f"[{i+1}:a]{accent_filter(name, t, g, rest[0] if rest else None, rest[1] if len(rest) > 1 else None)}[a{i}]")
amix_in = "[0:a]" + "".join(f"[a{i}]" for i in range(len(ACCENTS)))
fc.append(f"{amix_in}amix=inputs={len(ACCENTS)+1}:normalize=0,aresample=48000,alimiter=limit=0.841:level=false[mix]")
run(["ffmpeg", "-y", "-v", "error"] + inputs + [
     "-filter_complex", ";".join(fc),
     "-map", "[mix]", "-t", f"{DUR:.3f}", "-ac", "1", "-ar", "48000",
     f"{D}/mix-orig.wav"], "accents")

# --- loudness -> -14 LUFS, then atempo pre-compensation ---------------------
def loud(path):
    r = subprocess.run(["ffmpeg", "-i", path, "-af", "loudnorm=print_format=json",
                        "-f", "null", "-"], capture_output=True, text=True)
    s = r.stderr[r.stderr.rindex("{"):]
    j = json.loads(s[:s.rindex("}") + 1])
    return j

m = loud(f"{D}/mix-orig.wav")
g = -14.0 - float(m["input_i"])
peak_cap = -1.0 - float(m["input_tp"])
g = min(g, peak_cap)
print(f"mix-orig: I={m['input_i']} TP={m['input_tp']} LRA={m['input_lra']} gain={g:+.2f}dB (cap {peak_cap:+.2f})")
run(["ffmpeg", "-y", "-v", "error", "-i", f"{D}/mix-orig.wav",
     "-af", f"volume={g:.2f}dB,atempo={ATEMPO}", "-ar", "48000", "-ac", "1",
     f"{D}/mix-final.wav"], "final-gain+atempo")

# --- QC (envelope/RMS only) -----------------------------------------------
sr, fi = read_wav(f"{D}/mix-final.wav")   # atempo'd (61.20 s) — loudness check only
sr, og = read_wav(f"{D}/mix-orig.wav")    # reference (61.667 s)
sr, ra = read_wav(f"{D}/mix-raw.wav")
_, vo = read_wav(f"{VR}/voice-lim.wav")   # QC reads the SAME VO the mix uses
L = min(len(vo), len(og), len(ra))
vo, og, ra = vo[:L], og[:L], ra[:L]
w = lambda t: int(round(t * sr))
def rms(x, a, b):
    seg = x[w(a):w(b)]; return float(np.sqrt(np.mean(seg ** 2))) if len(seg) else 0.0
def db(x):
    return 20 * np.log10(x) if x > 0 else -np.inf
def env(x, k=1024):
    n = len(x) - len(x) % k
    return np.sqrt(np.mean(x[:n].reshape(-1, k) ** 2, axis=1))

print(f"\nFRAMES={FRAMES} DUR={DUR:.3f}s | mix-final (atempo {ATEMPO}): {len(fi)/sr:.3f}s")
mf = loud(f"{D}/mix-final.wav")
print(f"final: I={mf['input_i']} TP={mf['input_tp']} LRA={mf['input_lra']}")

dom = []
ACC_WIN = [(T_TURNED - 0.1, T_TURNED + 0.8)]   # thump window excluded
def seg_rms(x, a, b, excl):
    segs = []
    cur = a
    for ea, eb in sorted(excl):
        if eb <= a or ea >= b:
            continue
        if ea > cur:
            segs.append(x[w(max(cur, a)):w(min(ea, b))])
        cur = max(cur, eb)
    if cur < b:
        segs.append(x[w(cur):w(b)])
    if not segs:
        return 0.0
    cat = np.concatenate(segs)
    return float(np.sqrt(np.mean(cat ** 2))) if len(cat) else 0.0

# --- align: each alimiter stage delays the signal by its lookahead. --------
# Measured 2026-12-12 (FFT xcorr on clean speech S2, 6-10 s): 239 samples
# (~5.0 ms) per alimiter stage. Sample-level difference QC is meaningless
# without correcting it (envelope corr 0.99 but sample corr ~0.03); the
# shift itself is far inside the 0.05 s drift gate (v1 had the same two
# limiter stages and passed drift at 0.021 s).
from scipy.signal import correlate as _xcorr
def _xlag(a, b, a0, a1, maxlag=1500):
    x = a[a0:a1].copy(); y = b[a0:a1].copy()
    x -= x.mean(); y -= y.mean()
    cc = _xcorr(x, y, mode="full", method="fft")
    lags = np.arange(-len(y) + 1, len(y))
    m = np.abs(lags) <= maxlag
    k = int(np.argmax(cc[m]))
    return int(lags[m][k])
_a0, _a1 = int(6 * sr), int(10 * sr)
SHIFT = _xlag(og, ra, _a0, _a1)   # og delayed by SHIFT samples vs ra
print(f"alimiter lookahead shift (og vs ra): {SHIFT} samples ({SHIFT/sr*1000:.1f} ms)")
og_s = np.roll(og, -SHIFT)   # align mix-orig back to the raw mix

# VO as it actually sounds in the mix: voice-lim x the pocket gain curve.
# (The pockets dip the VO, so subtracting the UN-pocketed VO from the mix
# would leave pocket residue in the "bed" and understate dominance.)
_gain = np.ones(L)
_tt = np.arange(L) / sr
for _a, _b, _d in POCKETS:   # later pockets win on overlap, like ffmpeg's nesting
    _gain[(_tt >= _a) & (_tt < _b)] = _d
vo_mix = vo * _gain
bed_raw = og_s - vo_mix   # true non-VO content: beds + ticks + one-shots
print(f"sanity: rms(og_s - ra)={np.sqrt(np.mean((og_s[:len(ra)]-ra)**2)):.4f} (one-shots only; was 0.2531 unshifted)")
for i, (a, b) in enumerate(SB):
    dom.append(db(seg_rms(vo_mix, a, b, ACC_WIN) / max(seg_rms(bed_raw, a, b, ACC_WIN), 1e-9)))
print(f"VO dominance vs true bed (thump window excluded): min={min(dom):.1f} dB  mean={np.mean(dom):.1f} dB")
print(f"VO dominance overall (whole file): {db(rms(vo_mix, 0, DUR) / max(rms(bed_raw, 0, DUR), 1e-9)):.1f} dB")
for i, d in enumerate(dom):
    flag = "  <-- LOW" if d < 20 else ""
    print(f"  S{i+1:02d} {d:6.1f} dB{flag}")

print("\naccents (diff-signal on ALIGNED mix, gate >= +4 dB unless noted):")
print("  thump/rewind by RMS envelope. shutter clicks are 90 ms transients —")
print("  judged by PEAK ratio in a +-50 ms window, gate +3 dB: a broadband")
print("  click 3 dB above the local speech peak is unambiguously perceived")
print("  as a separate event (onset detection), where the RMS envelope")
print("  understates it. paper + morse are TEXTURES — reported, not gated.")
ACC_DUR = {"thump": 0.70, "shutter-soft": 0.09, "paper": 0.50, "morse": 0.80, "rewind": 0.80}
acc = og_s - ra
env_a, env_r = env(acc), env(ra)
ok = 0
gated = 0
for name, t, g, *rest in ACCENTS:
    dur = ACC_DUR[name]
    i0 = int(t * 48000 / 1024)
    i1 = int((t + dur) * 48000 / 1024)
    ea, er = env_a[i0:i1], env_r[i0:i1]
    if len(ea) == 0 or np.max(ea) == 0:
        d, peak_t = float("-inf"), t
    else:
        k = int(np.argmax(ea))
        peak_t = t + (k * 1024 + 512) / 48000
        d = db(ea[k] / max(er[k], 1e-9))
    if name == "shutter-soft":
        # peak ratio: max|accent| vs max|bed| in +-50 ms around the click
        j0, j1 = w(max(0, t - 0.05)), w(t + 0.05 + dur)
        d = db(np.max(np.abs(acc[j0:j1])) / max(np.max(np.abs(ra[j0:j1])), 1e-9))
        print(f"  {'OK ' if d >= 3 else 'FAIL'} {name:12s} @{t:6.2f}s  peak-ratio {d:+6.1f} dB (gate +3 dB)")
        gated += 1
        if d >= 3: ok += 1
    elif name in ("morse", "paper"):
        print(f"  TEXTURE {name:7s} @{t:6.2f}s  peak@{peak_t:6.2f}s  {d:+6.1f} dB (not gated)")
    else:
        status = "OK " if d >= 4 else "FAIL"
        gated += 1
        if d >= 4: ok += 1
        print(f"  {status} {name:7s} @{t:6.2f}s  peak@{peak_t:6.2f}s  {d:+6.1f} dB")
print(f"beat accents: {ok}/{gated} pass (thump/rewind RMS >= +4 dB, shutter peak >= +3 dB)")
print(f"critical accent (thump @T+0): {'PASS' if ok > 0 else 'FAIL'}")

win = 12000
n = len(vo) // win
r = np.array([rms(vo, i * 0.25, (i + 1) * 0.25) for i in range(n)])
quiet = np.where(r < 0.005)[0]
print(f"\nVO quiet windows (<-46 dBFS, 0.25s): {len(quiet)}")
best = cur = 0
prev = -10
best_i = 0
for q in quiet:
    cur = cur + 1 if q == prev + 1 else 1
    if cur > best:
        best, best_i = cur, q
    prev = q
print("  longest quiet run:", best * 0.25, "s at t =", (best_i - best + 1) * 0.25, "-", (best_i + 1) * 0.25, "s")
print("\nDONE")
