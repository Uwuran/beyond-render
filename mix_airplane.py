#!/usr/bin/env python3
"""Airplane rebuild — FINAL MIX (adapted from mix_ep30.py).

VO = Kokoro am_adam clips, trimmed + last UI sentence cut (voice-lim.wav,
-14.22 LUFS). Music = Anabasis I (Scott Buckley, unused by Ep24-30).
Wind bed gated to all scenes, stronger in the stall scene. Accents:
whoosh at each scene cut, boom at the stall break, chime at flaps,
riser at rotation, bell at the closing word.
Envelope/RMS QC (no sample correlation — double WSOLA smears phase).
"""
import json, subprocess, sys
import numpy as np
from scipy.io import wavfile

VR = "public/voice-airplane"
D = "public/sfx-airplane"
TOK = "src/tokens-airplane.json"

toks = json.load(open(TOK))
SB = [(s[0], s[1]) for s in toks["sentenceBounds"]]
WORDS = toks["alignedWords"]
FRAMES = 3131
DUR = FRAMES / 30.0

def wordAt(w, clip=None):
    cands = [x for x in WORDS if x["word"].strip(".,?!").lower() == w.lower()]
    if clip is not None:
        cands = [x for x in cands if SB[clip - 1][0] - 0.1 <= x["start"] <= SB[clip - 1][1] + 0.1]
    assert cands, f"word {w!r} not found"
    return cands[0]["start"]

T_BREAKS = wordAt("breaks", 5)     # stall: air breaks away   57.44
T_FLAPS = wordAt("flaps", 6)       # flaps add camber         73.04
T_ROT = wordAt("rotates", 7)       # pilot rotates            90.46
T_MACH = wordAt("Mach", 7)         # Mach 0.78                98.06
T_WEIGHT = wordAt("weight", 7)     # closing word            102.60
STALL = (SB[4][0], SB[4][1])       # stall scene window
CUTS = [SB[i][0] for i in range(1, 7)]  # scene cuts 2..7

MUSIC_LEVEL, MUSIC_LOW = 0.06, 0.015
STALL_MUSIC = 0.09
BED_LEVEL, BED_STALL = 0.035, 0.05
ACCENT_SCALE, POCKET_DIP = 0.55, 0.60
ACCENTS = [
    ("whoosh", CUTS[0], 0.70), ("whoosh", CUTS[1], 0.70), ("whoosh", CUTS[2], 0.70),
    ("whoosh", CUTS[3], 0.70), ("whoosh", CUTS[4], 0.70), ("whoosh", CUTS[5], 0.70),
    ("boom",   T_BREAKS, 2.00),
    ("chime",  T_FLAPS,  2.80),
    ("riser",  T_ROT,    1.80),
    ("chime",  T_MACH,   2.40),
    ("bell",   T_WEIGHT, 1.60),
]
RISER_TAIL = (T_ROT + 0.27, 0.012, 0.70)

def run(cmd, tag):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(f"[{tag}] FAILED\n{r.stderr[-2000:]}"); sys.exit(1)
    print(f"[{tag}] ok")

def vo_pockets():
    exprs = []
    for name, t, g in ACCENTS:
        if name in ("boom", "chime", "riser", "bell"):
            # boom peaks 0.28s after onset (measured) — pocket must cover it
            end = t + 0.45 if name == "boom" else (t + 0.35 if name == "riser" else t + 0.13)
            exprs.append(f"between(t,{t-0.06:.3f},{end:.3f})")
    return f"volume='if({'+'.join(exprs)},{POCKET_DIP:.4f},1)':eval=frame"

def music_chain():
    return (f"atrim=0:{DUR},asetpts=PTS-STARTPTS,"
            f"volume={MUSIC_LEVEL:.4f},"
            f"volume='if(between(t,{STALL[0]:.2f},{STALL[1]:.2f}),{STALL_MUSIC/MUSIC_LEVEL:.4f},1)':eval=frame,"
            f"volume='if(between(t,{RISER_TAIL[0]:.3f},{RISER_TAIL[0]+RISER_TAIL[2]:.3f}),{RISER_TAIL[1]/MUSIC_LEVEL:.4f},1)':eval=frame,"
            f"volume='if(gte(t,{DUR-1.5:.2f}),{MUSIC_LOW/MUSIC_LEVEL:.4f},1)':eval=frame,"
            f"afade=t=out:st={DUR-1.5:.2f}:d=1.5,aresample=48000")

def wind_chain():
    return (f"aloop=loop=-1:size=2e9,atrim=0:{DUR},asetpts=PTS-STARTPTS,"
            f"volume={BED_LEVEL:.4f},"
            f"volume='if(between(t,{STALL[0]:.2f},{STALL[1]:.2f}),{BED_STALL/BED_LEVEL:.4f},1)':eval=frame,"
            f"afade=t=out:st={DUR-1.5:.2f}:d=1.5,aresample=48000")

def accent_filter(name, t, g):
    return (f"aresample=48000,volume={ACCENT_SCALE*g:.4f},"
            f"adelay={int(round(t*1000))}:all=1")

run(["ffmpeg", "-y", "-v", "error",
     "-i", f"{VR}/voice-lim.wav", "-i", f"{D}/music-raw.wav", "-i", f"{D}/wind.wav",
     "-filter_complex",
     f"[0:a]aresample=48000,{vo_pockets()}[vo];"
     f"[1:a]{music_chain()}[mu];"
     f"[2:a]{wind_chain()}[wn];"
     f"[vo][mu][wn]amix=inputs=3:normalize=0,aresample=48000[mix]",
     "-map", "[mix]", "-t", f"{DUR:.3f}", "-ac", "1", "-ar", "48000",
     f"{D}/mix-raw.wav"], "raw-mix")

inputs, fc = ["-i", f"{D}/mix-raw.wav"], []
for i, (name, t, g) in enumerate(ACCENTS):
    inputs += ["-i", f"{D}/{name}.wav"]
    fc.append(f"[{i+1}:a]{accent_filter(name, t, g)}[a{i}]")
amix_in = "[0:a]" + "".join(f"[a{i}]" for i in range(len(ACCENTS)))
fc.append(f"{amix_in}amix=inputs={len(ACCENTS)+1}:normalize=0,aresample=48000,alimiter=limit=0.841:level=false[mix]")
run(["ffmpeg", "-y", "-v", "error"] + inputs + [
     "-filter_complex", ";".join(fc),
     "-map", "[mix]", "-t", f"{DUR:.3f}", "-ac", "1", "-ar", "48000",
     f"{D}/mix-orig.wav"], "accents")

def loud(path):
    r = subprocess.run(["ffmpeg", "-i", path, "-af", "loudnorm=print_format=json",
                        "-f", "null", "-"], capture_output=True, text=True)
    s = r.stderr[r.stderr.rindex("{"):]
    return json.loads(s[:s.rindex("}") + 1])

m = loud(f"{D}/mix-orig.wav")
g = -14.0 - float(m["input_i"])
peak_cap = -1.0 - float(m["input_tp"])
g = min(g, peak_cap)
print(f"mix-orig: I={m['input_i']} TP={m['input_tp']} LRA={m['input_lra']} gain={g:+.2f}dB (cap {peak_cap:+.2f})")
run(["ffmpeg", "-y", "-v", "error", "-i", f"{D}/mix-orig.wav",
     "-af", f"volume={g:.2f}dB", "-ar", "48000", "-ac", "1",
     f"{D}/mix-final.wav"], "final-gain")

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

ACC_WIN = [(t - 0.1, t + 2.2) for name, t, g in ACCENTS if name in ("boom", "chime", "riser", "bell")]
def seg_rms(x, a, b, excl):
    segs, cur = [], a
    for ea, eb in sorted(excl):
        if eb <= a or ea >= b: continue
        if ea > cur: segs.append(x[w(max(cur, a)):w(min(ea, b))])
        cur = max(cur, eb)
    if cur < b: segs.append(x[w(cur):w(b)])
    if not segs: return 0.0
    cat = np.concatenate(segs)
    return float(np.sqrt(np.mean(cat ** 2))) if len(cat) else 0.0
bed_raw = ra - vo[:len(ra)]
dom = []
for i, (a, b) in enumerate(SB):
    dom.append(db(seg_rms(vo, a, b, ACC_WIN) / max(seg_rms(bed_raw, a, b, ACC_WIN), 1e-9)))
print(f"VO dominance vs music+wind bed (accent windows excluded): min={min(dom):.1f} dB mean={np.mean(dom):.1f} dB")
for i, d in enumerate(dom):
    print(f"  clip{i+1} {d:6.1f} dB{'  <-- LOW' if d < 12 else ''}")
print(f"VO dominance overall: {db(rms(vo, 0, DUR) / max(rms(bed_raw, 0, DUR), 1e-9)):.1f} dB")

print("\naccents (diff-signal peak vs bed, gate >= +4 dB):")
ACC_DUR = {"boom": 2.00, "chime": 0.12, "riser": 0.52, "bell": 1.48, "whoosh": 3.16}
acc = og - ra
env_a, env_r = env(acc), env(ra)
ok = 0; crit = 0
for name, t, g in ACCENTS:
    if name == "whoosh": continue
    crit += 1
    dur = ACC_DUR[name]
    i0 = int(t * 48000 / 1024); i1 = int((t + dur) * 48000 / 1024)
    ea, er = env_a[i0:i1], env_r[i0:i1]
    if len(ea) == 0 or np.max(ea) == 0:
        d, peak_t = float("-inf"), t
    else:
        k = int(np.argmax(ea)); peak_t = t + (k * 1024 + 512) / 48000
        d = db(ea[k] / max(er[k], 1e-9))
    status = "OK " if d >= 4 else "FAIL"
    if d >= 4: ok += 1
    print(f"  {status} {name:7s} @{t:6.2f}s peak@{peak_t:6.2f}s {d:+6.1f} dB")
print(f"critical accents: {ok}/{crit} >= +4 dB")

win = 12000
n = len(vo) // win
r = np.array([rms(vo, i * 0.25, (i + 1) * 0.25) for i in range(n)])
quiet = np.where(r < 0.005)[0]
best = cur = 0; prev = -10; best_i = 0
for q in quiet:
    cur = cur + 1 if q == prev + 1 else 1
    if cur > best: best, best_i = cur, q
    prev = q
print(f"\nVO quiet windows: {len(quiet)}; longest quiet run: {best*0.25} s at {(best_i-best+1)*0.25:.2f}-{(best_i+1)*0.25:.2f} s")
print("\nDONE")
