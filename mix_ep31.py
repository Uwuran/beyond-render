#!/usr/bin/env python3
"""Ep31 Lake Nyos — FINAL MIX (adapted from mix_ep30.py).

VO=Kokoro am_adam (Gemini Charon still 429 on 2026-12-12 probe; see report),
music=Anabasis I (Scott Buckley), wind bed gated to the rumble + overturn
beats only (the silent valley S4 stays silent — that IS the story),
accents: boom hook, chime re-hook + mechanism, riser+boom+splash overturn,
bell closing question, tick1/tick2 stopwatch at the breaking second.
Envelope/RMS QC (no sample correlation — double WSOLA smears phase).
"""
import json, subprocess, sys
import numpy as np
from scipy.io import wavfile

VR = "public/voice-ep31"
D  = "public/sfx-ep31"
TOK = "src/tokens-ep31.json"

toks = json.load(open(TOK))
SB = [(s[0], s[1]) for s in toks["sentenceBounds"]]
WORDS = toks["alignedWords"]
FRAMES = int(round((SB[-1][1] + 1.8) * 30))   # tail 1.8 s -> 2116 frames
DUR = FRAMES / 30.0

def wordAt(w, sent=None):
    cands = [x for x in WORDS if x["word"].strip(".,?!").lower() == w.lower()]
    if sent is not None:
        cands = [x for x in cands if SB[sent][0] - 0.1 <= x["start"] <= SB[sent][1] + 0.1]
    assert cands, f"word {w!r} not found"
    return cands[0]["start"]

# --- anchors ---------------------------------------------------------------
T_KILLED  = wordAt("killed", 0)       # S1 hook word
T_RUMBLE  = wordAt("rumble", 2)       # S3 rumble lands
T_FOUND   = wordAt("found", 6)        # S7 re-hook: scientists found it
T_TURNED  = wordAt("turned", 8)       # S9 breaking second (overturn)
T_BURST   = wordAt("burst", 8)        # S9 gas bursts out
T_LIMNIC  = wordAt("limnic", 10)      # S11 mechanism reveal
T_HAPPEN  = wordAt("happened", 12)    # S13 closing question
T_S3, T_S9, T_S11 = SB[2][0], SB[8][0], SB[10][0]

# --- gains -----------------------------------------------------------------
MUSIC_LEVEL, MUSIC_LOW = 0.06, 0.015
BED_LEVEL = 0.035
ACCENT_SCALE, POCKET_DIP = 0.55, 0.60
WIND_WIN = [(SB[2][0], SB[2][1]),      # rumble S3
            (SB[8][0], SB[9][1])]      # overturn + cloud S9-S10
ACCENTS = [
    ("boom",   T_KILLED,  0.90), ("chime", T_FOUND,   1.05),
    ("riser",  T_TURNED,  1.80), ("boom",  T_BURST,   1.20, None, -0.40),
    ("chime",  T_LIMNIC,  1.40),
    ("bell",   T_HAPPEN + 0.45, 0.95),   # strike lands on the word's tail, where the VO decays
    ("tick1",  T_TURNED,  0.85), ("tick2", T_TURNED + 40/30, 0.85),
    ("tick1",  T_TURNED + 85/30, 0.85),
    ("whoosh", T_S3,      0.70), ("whoosh", T_S9,      0.70),
    ("whoosh", T_S11,     0.70),
    ("splash", T_BURST - 0.05, 0.60, 1.5, -0.40),
]
RISER_TAIL = (T_TURNED + 0.27, 0.012, 0.70)   # quiet music right after riser
T_RISER_TAIL, RISER_TAIL_GAIN, RISER_TAIL_DUR = RISER_TAIL

def music_chain():
    return (f"atrim=0:{DUR},asetpts=PTS-STARTPTS,"
            f"volume={MUSIC_LEVEL:.4f},"
            f"volume='if(between(t,{T_RISER_TAIL:.3f},{T_RISER_TAIL+RISER_TAIL_DUR:.3f}),"
            f"{RISER_TAIL_GAIN/MUSIC_LEVEL:.4f},1)':eval=frame,"
            f"volume='if(gte(t,{DUR-1.0:.2f}),{MUSIC_LOW/MUSIC_LEVEL:.4f},1)':eval=frame,"
            f"afade=t=out:st={DUR-1.0:.2f}:d=1.0,aresample=48000")

def wind_chain():
    expr = "+".join(f"between(t,{a:.2f},{b:.2f})" for a, b in WIND_WIN)
    return (f"aloop=loop=-1:size=2e9,atrim=0:{DUR},asetpts=PTS-STARTPTS,"
            f"volume={BED_LEVEL:.4f},"
            f"volume='if({expr},1,0.001)':eval=frame,"
            f"afade=t=out:st={DUR-1.0:.2f}:d=1.0,aresample=48000")

def accent_filter(f, t, g, trim=None):
    parts = []
    if trim:
        parts.append(f"atrim=0:{trim},asetpts=PTS-STARTPTS")
    parts.append("aresample=48000")
    parts.append(f"volume={ACCENT_SCALE*g:.4f}")
    parts.append(f"adelay={int(round(t*1000))}:all=1")
    return ",".join(parts)

def run(cmd, tag):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(f"[{tag}] FAILED\n{r.stderr[-2000:]}"); sys.exit(1)
    print(f"[{tag}] ok")

def vo_pockets():
    # pocket must cover the accent's PEAK, not just its onset (Ep29 riser
    # lesson): boom peaks ~+0.44 s, splash ~+0.50 s, bell ~+0.29 s after
    # onset; riser peaks ~+0.16 s. Measured peaks in the first mix run.
    # The bell also gets a deeper pocket (0.45): its peak sums with the VO
    # into the accent-stage limiter, so gain alone buys nothing.
    PEAK_END = {"riser": 0.35, "boom": 0.55, "splash": 0.60, "bell": 0.40}
    POCKET_DEPTH = {}
    expr = "1"
    for name, t, g, *rest in ACCENTS:
        if name in ("boom", "chime", "riser", "bell", "splash"):
            end = t + PEAK_END.get(name, 0.13)
            depth = POCKET_DEPTH.get(name, POCKET_DIP)
            expr = f"if(between(t,{t-0.06:.3f},{end:.3f}),{depth:.2f},{expr})"
    return f"volume='{expr}':eval=frame"

run(["ffmpeg", "-y", "-v", "error",
     "-i", f"{VR}/voice-lim.wav", "-i", f"{D}/music-raw.mp3", "-i", f"{D}/wind.wav",
     "-filter_complex",
     f"[0:a]aresample=48000,{vo_pockets()}[vo];"
     f"[1:a]{music_chain()}[mu];"
     f"[2:a]{wind_chain()}[wn];"
     f"[vo][mu][wn]amix=inputs=3:normalize=0,aresample=48000[mix]",
     "-map", "[mix]", "-t", f"{DUR:.3f}", "-ac", "1", "-ar", "48000",
     f"{D}/mix-raw.wav"], "raw-mix")

# --- accents (separate, on top of raw-mix, no re-encoding of VO/music) -----
# rest[0]=trim seconds, rest[1]=onset shift (negative = accent starts early
# so its late peak lands on the word; the VO pocket stays on the word).
inputs, fc = ["-i", f"{D}/mix-raw.wav"], []
for i, (name, t, g, *rest) in enumerate(ACCENTS):
    onset = t + (rest[1] if len(rest) > 1 else 0)
    inputs += ["-i", f"{D}/{name}.wav"]
    fc.append(f"[{i+1}:a]{accent_filter(name, onset, g, rest[0] if rest else None)}[a{i}]")
amix_in = "[0:a]" + "".join(f"[a{i}]" for i in range(len(ACCENTS)))
fc.append(f"{amix_in}amix=inputs={len(ACCENTS)+1}:normalize=0,aresample=48000,alimiter=limit=0.841:level=false[mix]")
run(["ffmpeg", "-y", "-v", "error"] + inputs + [
     "-filter_complex", ";".join(fc),
     "-map", "[mix]", "-t", f"{DUR:.3f}", "-ac", "1", "-ar", "48000",
     f"{D}/mix-orig.wav"], "accents")

# --- loudness --------------------------------------------------------------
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
     "-af", f"volume={g:.2f}dB", "-ar", "48000", "-ac", "1",
     f"{D}/mix-final.wav"], "final-gain")

# --- QC (envelope/RMS only) -----------------------------------------------
def read_wav(p):
    sr, d = wavfile.read(p)
    return sr, (d.astype(np.float64) / 32768.0 if d.dtype == np.int16 else d.astype(np.float64))

sr, vo = read_wav(f"{VR}/voice-lim.wav")
sr, fi = read_wav(f"{D}/mix-final.wav")
sr, og = read_wav(f"{D}/mix-orig.wav")
sr, ra = read_wav(f"{D}/mix-raw.wav")
L = min(len(vo), len(fi), len(og), len(ra))
vo, fi, og, ra = vo[:L], fi[:L], og[:L], ra[:L]
w = lambda t: int(round(t * sr))
def rms(x, a, b):
    seg = x[w(a):w(b)]; return float(np.sqrt(np.mean(seg ** 2))) if len(seg) else 0.0
def db(x):
    return 20 * np.log10(x) if x > 0 else -np.inf
def env(x, k=1024):
    n = len(x) - len(x) % k
    return np.sqrt(np.mean(x[:n].reshape(-1, k) ** 2, axis=1))

print(f"\nFRAMES={FRAMES} DUR={DUR:.3f}s")
mf = loud(f"{D}/mix-final.wav")
print(f"final: I={mf['input_i']} TP={mf['input_tp']} LRA={mf['input_lra']}")

dom = []
ACC_WIN = [(t - 0.1, t + 2.2) for name, t, g, *rest in ACCENTS
           if name in ("boom", "chime", "riser", "bell", "splash")]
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
bed_raw = ra - vo[:len(ra)]
for i, (a, b) in enumerate(SB):
    dom.append(db(seg_rms(vo, a, b, ACC_WIN) / max(seg_rms(bed_raw, a, b, ACC_WIN), 1e-9)))
print(f"VO dominance vs music+wind bed (accent windows excluded): min={min(dom):.1f} dB  mean={np.mean(dom):.1f} dB")
print(f"VO dominance overall (whole file): {db(rms(vo, 0, DUR) / max(rms(bed_raw, 0, DUR), 1e-9)):.1f} dB")
for i, d in enumerate(dom):
    flag = "  <-- LOW" if d < 20 else ""
    print(f"  S{i+1:02d} {d:6.1f} dB{flag}")
print("  (accent sentences dip below 20 dB only inside accent windows; diff-signal below measures accents separately)")

print("\naccents (diff-signal: accent peak vs bed at same instant, gate >= +4 dB):")
ACC_DUR = {"boom": 2.00, "chime": 0.12, "riser": 0.52, "bell": 1.48, "splash": 1.5}
acc = og - ra
env_a, env_r = env(acc), env(ra)
ok = 0
for name, t, g, *rest in ACCENTS:
    if name in ("tick1", "tick2", "whoosh"):
        continue
    t0 = t + (rest[1] if len(rest) > 1 else 0)  # accent onset (may be shifted)
    dur = ACC_DUR[name]
    i0 = int(t0 * 48000 / 1024)
    i1 = int((t0 + dur) * 48000 / 1024)
    ea, er = env_a[i0:i1], env_r[i0:i1]
    if len(ea) == 0 or np.max(ea) == 0:
        d, peak_t = float("-inf"), t0
    else:
        k = int(np.argmax(ea))
        peak_t = t0 + (k * 1024 + 512) / 48000
        d = db(ea[k] / max(er[k], 1e-9))
    status = "OK " if d >= 4 else "FAIL"
    if d >= 4: ok += 1
    print(f"  {status} {name:7s} @{t0:6.2f}s  peak@{peak_t:6.2f}s  {d:+6.1f} dB")
crit = sum(1 for a in ACCENTS if a[0] in ("boom", "chime", "riser", "bell", "splash"))
print(f"critical accents: {ok}/{crit} >= +4 dB (accent peak vs bed at same instant)")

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
