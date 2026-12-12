#!/usr/bin/env python3
"""Ep32 Door to Hell — FINAL MIX.

Pattern adapted from mix_ep31_v2.py (proven QC: alimiter-shift alignment,
VO dominance vs true bed, accent gating).
  VO      = ElevenLabs Jay (eleven_v4), voice-lim.wav, already -14.95 LUFS.
  music   = "Desert City" — Kevin MacLeod (CC BY 4.0), 0-58 s slice.
  wind    = desert wind bed (library wind, looped), full duration.
  crackle = procedural fire-crackle bed, full duration (the crater's voice).
  rumble  = low rumble bed, S4-S6 only (1971 collapse -> ignition).
  accents = boom @0.0 (hook), boom @collapse (S4, TEMUKAN DETIK RUSAKNYA),
            ignite @fire (S6), whoosh @S8, whoosh @S10.
Atempo pre-compensation 1.00766 applied BEFORE the first render (vertical
pipeline factor, last measured Ep31 v2; correct once if residual drift
> 0.05 s). S15 question beat (48.0-49.46): beds dipped to 0.4 (near-silence).
"""
import json, subprocess, sys
import numpy as np
from scipy.io import wavfile

VR = "public/voice-ep32"
D  = "public/sfx-ep32"
TOK = "src/tokens-ep32.json"
ATEMPO = 1.00766

toks = json.load(open(TOK))
SB = [(s[0], s[1]) for s in toks["sentenceBounds"]]
WORDS = toks["alignedWords"]
FRAMES = 1627
DUR = FRAMES / 30.0

def wordAt(w, sent=None):
    cands = [x for x in WORDS if x["word"].strip(".,?!").lower() == w.lower()]
    if sent is not None:
        cands = [x for x in cands if SB[sent][0] - 0.1 <= x["start"] <= SB[sent][1] + 0.1]
    assert cands, f"word {w!r} not found"
    return cands[0]["start"]

T_COLLAPSE = wordAt("collapse", 3)   # S4 breaking second (0-based)
T_FIRE = wordAt("fire", 5)           # S6 ignition (0-based)
T_S8 = SB[7][0]
T_S10 = SB[9][0]
T_S15 = (48.0, 49.46)                # question beat — beds dipped
# whoosh onsets: peak (+0.5 s) must land in the word GAP before the
# sentence, not on a loud word (v3: S10 peak sat on "secret" -> +1.5 dB)
W8 = T_S8 - 0.74                     # peak ~27.10, gap 26.72-27.34
W10 = T_S10 - 0.82                   # peak ~29.60, gap 29.30-29.92

# one-shots: (name, onset, gain, trim=None, fadeout=None)
# v3 fix: boom back up (LF content — low TP risk; the +2.66 TP in v1 was
# the broadband ignite, not the boom); whoosh trimmed to 0.7 s so its tail
# stops polluting the S08/S10 dominance windows.
ACCENTS = [
    ("boom-t",   0.0,        0.95, None, None),
    ("boom-t",   T_COLLAPSE, 0.95, None, None),
    ("ignite-t", T_FIRE,     0.60, None, None),
    ("whoosh-t", W8,  1.00, 0.7, (0.5, 0.2)),
    ("whoosh-t", W10, 1.00, 0.7, (0.5, 0.2)),
]

def run(cmd, tag):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(f"[{tag}] FAILED\n{r.stderr[-2000:]}"); sys.exit(1)
    print(f"[{tag}] ok")

def read_wav(p):
    sr, d = wavfile.read(p)
    return sr, (d.astype(np.float64) / 32768.0 if d.dtype == np.int16 else d.astype(np.float64))

# --- rumble segment: S4 start -> S7 start, 0.5 s fades ----------------------
run(["ffmpeg", "-y", "-v", "error", "-i", f"{D}/rumble.wav",
     "-af", f"atrim={SB[3][0]}:{SB[6][0]},asetpts=PTS-STARTPTS,"
            f"afade=t=in:st=0:d=0.5,afade=t=out:st={SB[6][0]-SB[3][0]-0.5:.2f}:d=0.5",
     "-ar", "48000", "-ac", "1", f"{D}/rumble-seg.wav"], "rumble-seg")

# --- levels: music -28 dB, wind -34 dB, crackle -26 dB, rumble -30 dB under VO
_, vo = read_wav(f"{VR}/voice-lim.wav")
vo_rms = float(np.sqrt(np.mean(vo[:int(52.72 * 48000)] ** 2)))
def bed_level(path, target_db, span=None):
    _, b = read_wav(path)
    if span:
        b = b[int(span[0] * 48000):int(span[1] * 48000)]
    brms = float(np.sqrt(np.mean(b ** 2)))
    return (vo_rms / brms) * 10 ** (target_db / 20)
MUSIC_L = bed_level(f"{D}/music-raw.wav", -28)
WIND_L = bed_level(f"{D}/wind-bed.wav", -34)
CRACK_L = bed_level(f"{D}/fire-crackle.wav", -26)
RUMB_L = bed_level(f"{D}/rumble-seg.wav", -30)
print(f"VO rms={vo_rms:.4f} | music={MUSIC_L:.4f} wind={WIND_L:.4f} crackle={CRACK_L:.4f} rumble={RUMB_L:.4f}")

# VO pockets: dip VO where a one-shot's PEAK lands.
POCKETS = [(0.0, 0.55, 0.60)]                                    # hook boom
POCKETS.append((T_COLLAPSE - 0.06, T_COLLAPSE + 0.55, 0.60))     # collapse boom
POCKETS.append((T_FIRE - 0.02, T_FIRE + 0.60, 0.80))             # ignite (shallow: lower gain now)
POCKETS.append((W8, W8 + 0.70, 0.75))                   # whoosh S8 (in gap)
POCKETS.append((W10, W10 + 0.70, 0.75))                 # whoosh S10 (in gap)

def vo_pockets():
    expr = "1"
    for a, b, depth in POCKETS:
        expr = f"if(between(t,{a:.3f},{b:.3f}),{depth:.2f},{expr})"
    return f"volume='{expr}':eval=frame"

def bed_dip():
    # S15 question beat: beds to 0.4 (near-silence, wind only)
    return f"volume='if(between(t,{T_S15[0]:.2f},{T_S15[1]:.2f}),0.4,1)':eval=frame"

run(["ffmpeg", "-y", "-v", "error",
     "-i", f"{VR}/voice-lim.wav", "-i", f"{D}/music-raw.wav",
     "-i", f"{D}/wind-bed.wav", "-i", f"{D}/fire-crackle.wav",
     "-i", f"{D}/rumble-seg.wav",
     "-filter_complex",
     f"[0:a]aresample=48000,{vo_pockets()}[vo];"
     f"[1:a]atrim=0:{DUR},asetpts=PTS-STARTPTS,volume={MUSIC_L:.4f},{bed_dip()},"
     f"afade=t=out:st={DUR-1.5:.2f}:d=1.5,aresample=48000[mu];"
     f"[2:a]atrim=0:{DUR},asetpts=PTS-STARTPTS,volume={WIND_L:.4f},{bed_dip()},"
     f"afade=t=out:st={DUR-1.5:.2f}:d=1.5,aresample=48000[wi];"
     f"[3:a]atrim=0:{DUR},asetpts=PTS-STARTPTS,volume={CRACK_L:.4f},{bed_dip()},"
     f"afade=t=out:st={DUR-1.5:.2f}:d=1.5,aresample=48000[cr];"
     f"[4:a]adelay={int(SB[3][0]*1000)}:all=1,aresample=48000,volume={RUMB_L:.4f}[ru];"
     f"[vo][mu][wi][cr][ru]amix=inputs=5:normalize=0,aresample=48000[mix]",
     "-map", "[mix]", "-t", f"{DUR:.3f}", "-ac", "1", "-ar", "48000",
     f"{D}/mix-raw.wav"], "raw-mix")

# --- one-shot transient taming (v2): round the sharp transients so the
# mix-orig true peak stays under -1.5 dBTP (v1: TP +2.66 capped the -14
# loudness gain at -3.66 dB -> final -18.17). --------------------------------
for _src, _dst in [("boom.wav", "boom-t.wav"), ("ignite.wav", "ignite-t.wav"),
                   ("whoosh.wav", "whoosh-t.wav")]:
    run(["ffmpeg", "-y", "-v", "error", "-i", f"{D}/{_src}",
         "-af", "lowpass=f=12000,alimiter=limit=0.7:level=false",
         "-ar", "48000", "-ac", "1", f"{D}/{_dst}"], f"tame-{_src}")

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
fc.append(f"{amix_in}amix=inputs={len(ACCENTS)+1}:normalize=0,aresample=48000,alimiter=limit=0.70:level=false[mix]")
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
sr, fi = read_wav(f"{D}/mix-final.wav")
sr, og = read_wav(f"{D}/mix-orig.wav")
sr, ra = read_wav(f"{D}/mix-raw.wav")
_, vo = read_wav(f"{VR}/voice-lim.wav")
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
ACC_WIN = [(0.0, 0.8), (T_COLLAPSE - 0.1, T_COLLAPSE + 0.8),
           (T_FIRE - 0.1, T_FIRE + 1.2),
           (W8, W8 + 0.7), (W10, W10 + 0.7)]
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
SHIFT = _xlag(og, ra, _a0, _a1)
print(f"alimiter lookahead shift (og vs ra): {SHIFT} samples ({SHIFT/sr*1000:.1f} ms)")
og_s = np.roll(og, -SHIFT)

_gain = np.ones(L)
_tt = np.arange(L) / sr
for _a, _b, _d in POCKETS:
    _gain[(_tt >= _a) & (_tt < _b)] = _d
vo_mix = vo * _gain
bed_raw = og_s - vo_mix
print(f"sanity: rms(og_s - ra)={np.sqrt(np.mean((og_s[:len(ra)]-ra)**2)):.4f} (one-shots only)")
for i, (a, b) in enumerate(SB):
    dom.append(db(seg_rms(vo_mix, a, b, ACC_WIN) / max(seg_rms(bed_raw, a, b, ACC_WIN), 1e-9)))
print(f"VO dominance vs true bed (accent windows excluded): min={min(dom):.1f} dB  mean={np.mean(dom):.1f} dB")
for i, d in enumerate(dom):
    flag = "  <-- LOW" if d < 12 else ""
    print(f"  S{i+1:02d} {d:6.1f} dB{flag}")

print("\naccents (diff-signal on ALIGNED mix):")
ACC_DUR = {"boom-t": 0.70, "ignite-t": 1.20, "whoosh-t": 0.60}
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
    status = "OK " if d >= 4 else "FAIL"
    gated += 1
    if d >= 4: ok += 1
    print(f"  {status} {name:7s} @{t:6.2f}s  peak@{peak_t:6.2f}s  {d:+6.1f} dB (gate +4 dB)")
print(f"beat accents: {ok}/{gated} pass")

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
