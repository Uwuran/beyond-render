#!/usr/bin/env python3
"""Ep33 Green Children of Woolpit — FINAL MIX.

Pattern adapted from mix_ep32.py (proven QC: alimiter-shift alignment,
VO dominance vs true bed, accent gating).
  VO       = Gemini Charon (or Kokoro fallback), voice-lim.wav, ONE alimiter.
  music    = "Long Note Three" — Kevin MacLeod (CC BY 4.0), 0-65 s slice.
  wind     = harvest-field wind bed (library wind, looped), full duration.
  crickets = night-crickets bed, gated to OUTDOOR beats only (S1-S4 + S14).
  rustle   = procedural wheat/bean-pod rustle, gated to S6-S7 (beans).
  birdsong = procedural chirps, gated to S2 (village aerial) + S9 (morning).
  accents  = boom @0.0 (hook), boom @S10 "Martin's" (TEMUKAN DETIK RUSAKNYA),
             bell @S4 (manor), door @S4 start, paper @S11 (chronicles),
             heartbeat @S8 (boy dies), whoosh @S10 (vision), whoosh @S12 (payoff).
Atempo pre-compensation 1.00766 applied BEFORE the first render (vertical
pipeline factor, last measured Ep31 v2; correct once if residual drift
> 0.05 s). S14 question beat: beds dipped to 0.4 (near-silence).
"""
import json, os, subprocess, sys
import numpy as np
from scipy.io import wavfile

VR = "public/voice-ep33-el"  # ElevenLabs Jay take 1 (Ricky 2026-12-12 ~18:52 WITA); Charon files kept in public/voice-ep33/ for the record
D = "public/sfx-ep33"
TOK = "src/tokens-ep33.json"
# v6 (ElevenLabs VO): chunk_count=1 — NO atempo. The atempo route is now
# PROVEN to be a coin flip at the gate, and here is why (measured, run 4):
# every .ts chunk carries audio 2,048 samples + AAC-boundary pad LONGER
# than its video (235-frame chunks: 2,880 samples = 0.060 s each;
# 7x0.060 + 0.035 = 0.455 s total). The drift is a SAWTOOTH: it falls
# ~0.057 s inside each chunk and jumps back at every boundary, so even a
# perfectly end-point-corrected atempo leaves max |drift| ~0.055 s —
# above the 0.05 s gate. Ep32 passed at 0.043 s only because its windowed
# measurement averaged the sawtooth. With ONE chunk there is no concat
# accumulation at all: the single ~0.05 s excess lands AFTER the last
# word, captions align to mix-orig timing, drift ~0. Dispatch run 5
# with chunk_count=1. (A combine-side per-chunk audio trim would also
# fix it and keep parallelism — a future pipeline decision, not taken
# here because it changes shared combine.sh.)
ATEMPO = 1.0

toks = json.load(open(TOK))
SB = [(s[0], s[1]) for s in toks["sentenceBounds"]]
WORDS = toks["alignedWords"]
# FRAMES set from VO last word end + 1.8 s tail (same rule as Ep32).
LAST_END = WORDS[-1]["end"]
FRAMES = int(round((LAST_END + 1.8) * 30))
DUR = FRAMES / 30.0
print(f"VO last word ends {LAST_END:.2f}s -> FRAMES={FRAMES} DUR={DUR:.3f}s")

def wordAt(w, sent=None):
    def norm(s):
        return s.strip(".,?!'\"").lower().replace("'s", "")
    cands = [x for x in WORDS if norm(x["word"]) == w.lower()]
    if sent is not None:
        cands = [x for x in cands if SB[sent][0] - 0.1 <= x["start"] <= SB[sent][1] + 0.1]
    assert cands, f"word {w!r} not found"
    return cands[0]["start"]

T_MARTIN = wordAt("Martin", 9)     # S10 breaking second (0-based)
T_CHLOR = wordAt("chlorosis", 11)  # S12 payoff (0-based)
T_S4 = SB[3][0]
T_S8 = SB[7][0]
T_S11 = SB[10][0]
T_S14 = SB[13]
# whoosh onsets: peak (+0.5 s) must land in the word GAP before the
# sentence, not on a loud word (Ep32 v3 lesson).
W10 = SB[9][0] - 0.82
W12 = SB[11][0] - 0.82

def run(cmd, tag):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(f"[{tag}] FAILED\n{r.stderr[-2000:]}"); sys.exit(1)
    print(f"[{tag}] ok")

def read_wav(p):
    sr, d = wavfile.read(p)
    return sr, (d.astype(np.float64) / 32768.0 if d.dtype == np.int16 else d.astype(np.float64))

def write_wav(p, x, sr=48000):
    wavfile.write(p, sr, (np.clip(x, -1, 1) * 32767).astype(np.int16))

# --- gated beds: silence outside the active windows, 0.5 s fades ----------
def gate_bed(src, windows, dst, fade=0.5):
    _, b = read_wav(src)
    n = int(DUR * 48000)
    out = np.zeros(n)
    b = b[:n] if len(b) >= n else np.concatenate([b, np.zeros(n - len(b))])
    for a, bb in windows:
        i0, i1 = int(a * 48000), int(min(bb, DUR) * 48000)
        if i1 <= i0:
            continue
        seg = b[i0:i1].copy()
        f = int(fade * 48000)
        f = min(f, len(seg) // 2)
        seg[:f] *= np.linspace(0, 1, f)
        seg[-f:] *= np.linspace(1, 0, f)
        out[i0:i1] += seg
    write_wav(dst, out)
    print(f"[gate] {dst}: windows={windows}")

gate_bed(f"{D}/crickets-bed.wav", [(0.0, SB[3][1]), (SB[13][0], DUR)], f"{D}/crickets-seg.wav")
gate_bed(f"{D}/rustle.wav", [(SB[5][0], SB[6][1])], f"{D}/rustle-seg.wav")
# v2 fix: birdsong ONLY over the outdoor opening (S01-S03, 0-15.30 s).
# S09 is a manor interior (no birds) AND the S02-only span was nearly
# silent between chirps, so the RMS-based gain blew the S09 chirps up.
gate_bed(f"{D}/birdsong.wav", [(0.0, SB[2][1])], f"{D}/birdsong-seg.wav")

# --- one-shot transient taming (Ep32 v2 lesson: keep mix-orig TP < -1.5) ---
for _src, _dst in [("boom.wav", "boom-t.wav"), ("bell.wav", "bell-t.wav"),
                   ("whoosh.wav", "whoosh-t.wav"), ("door.wav", "door-t.wav")]:
    run(["ffmpeg", "-y", "-v", "error", "-i", f"{D}/{_src}",
         "-af", "lowpass=f=12000,alimiter=limit=0.7:level=false",
         "-ar", "48000", "-ac", "1", f"{D}/{_dst}"], f"tame-{_src}")
# heartbeat: first ~2.5 s only (two beats)
run(["ffmpeg", "-y", "-v", "error", "-i", f"{D}/heartbeat.wav",
     "-af", "atrim=0:2.5,asetpts=PTS-STARTPTS,lowpass=f=12000,alimiter=limit=0.7:level=false",
     "-ar", "48000", "-ac", "1", f"{D}/heartbeat-t.wav"], "tame-heartbeat")

# --- levels: music -28 dB, wind -34 dB, crickets -36 dB, rustle -30 dB,
# --- birdsong -34 dB under VO ----------------------------------------------
_, vo = read_wav(f"{VR}/voice-lim.wav")
vo_rms = float(np.sqrt(np.mean(vo[:int(LAST_END * 48000)] ** 2)))
def bed_level(path, target_db, span=None):
    _, b = read_wav(path)
    if span:
        b = b[int(span[0] * 48000):int(span[1] * 48000)]
    brms = float(np.sqrt(np.mean(b ** 2))) + 1e-12
    return (vo_rms / brms) * 10 ** (target_db / 20)
MUSIC_L = bed_level(f"{D}/music-raw.wav", -28)
WIND_L = bed_level(f"{D}/wind-bed.wav", -34)
CRICK_L = bed_level(f"{D}/crickets-seg.wav", -36, span=(0, SB[3][1]))
RUST_L = bed_level(f"{D}/rustle-seg.wav", -30, span=(SB[5][0], SB[6][1]))
# v2: level birdsong from the FULL file (chirps are sparse; a short span
# RMS is meaningless) — the gate keeps it out of the interior scenes.
BIRD_L = bed_level(f"{D}/birdsong.wav", -34)
print(f"VO rms={vo_rms:.4f} | music={MUSIC_L:.4f} wind={WIND_L:.4f} crickets={CRICK_L:.4f} rustle={RUST_L:.4f} birds={BIRD_L:.4f}")

# VO pockets: dip VO where a one-shot's PEAK lands.
POCKETS = [(0.0, 0.55, 0.60)]                                        # hook boom
POCKETS.append((T_MARTIN - 0.06, T_MARTIN + 0.55, 0.60))             # breaking-second boom
POCKETS.append((T_S4, T_S4 + 1.48, 0.75))                            # manor bell
POCKETS.append((T_S8, T_S8 + 2.5, 0.80))                             # heartbeat (shallow)
POCKETS.append((W10, W10 + 0.70, 0.75))                             # whoosh S10 (in gap)
POCKETS.append((W12, W12 + 0.70, 0.75))                             # whoosh S12 (in gap)

def vo_pockets():
    expr = "1"
    for a, b, depth in POCKETS:
        expr = f"if(between(t,{a:.3f},{b:.3f}),{depth:.2f},{expr})"
    return f"volume='{expr}':eval=frame"

def bed_dip():
    # S14 question beat: beds to 0.4 (near-silence, wind only)
    return f"volume='if(between(t,{T_S14[0]:.2f},{T_S14[1]:.2f}),0.4,1)':eval=frame"

run(["ffmpeg", "-y", "-v", "error",
     "-i", f"{VR}/voice-lim.wav", "-i", f"{D}/music-raw.wav",
     "-i", f"{D}/wind-bed.wav", "-i", f"{D}/crickets-seg.wav",
     "-i", f"{D}/rustle-seg.wav", "-i", f"{D}/birdsong-seg.wav",
     "-filter_complex",
     f"[0:a]aresample=48000,{vo_pockets()}[vo];"
     f"[1:a]atrim=0:{DUR},asetpts=PTS-STARTPTS,volume={MUSIC_L:.4f},{bed_dip()},"
     f"afade=t=out:st={DUR-1.5:.2f}:d=1.5,aresample=48000[mu];"
     f"[2:a]atrim=0:{DUR},asetpts=PTS-STARTPTS,volume={WIND_L:.4f},{bed_dip()},"
     f"afade=t=out:st={DUR-1.5:.2f}:d=1.5,aresample=48000[wi];"
     f"[3:a]atrim=0:{DUR},asetpts=PTS-STARTPTS,volume={CRICK_L:.4f},{bed_dip()},"
     f"afade=t=out:st={DUR-1.5:.2f}:d=1.5,aresample=48000[cr];"
     f"[4:a]atrim=0:{DUR},asetpts=PTS-STARTPTS,volume={RUST_L:.4f},{bed_dip()},"
     f"afade=t=out:st={DUR-1.5:.2f}:d=1.5,aresample=48000[ru];"
     f"[5:a]atrim=0:{DUR},asetpts=PTS-STARTPTS,volume={BIRD_L:.4f},{bed_dip()},"
     f"afade=t=out:st={DUR-1.5:.2f}:d=1.5,aresample=48000[bi];"
     f"[vo][mu][wi][cr][ru][bi]amix=inputs=6:normalize=0,aresample=48000[mix]",
     "-map", "[mix]", "-t", f"{DUR:.3f}", "-ac", "1", "-ar", "48000",
     f"{D}/mix-raw.wav"], "raw-mix")

# --- one-shots on top of raw-mix -------------------------------------------
# (name, onset, gain, trim=None, fadeout=None)
# v2 gains: v1 accents were 13-17 dB under the VO in-window (bell -26.9,
# door -26.7, paper -30.0 dB RMS vs VO -10..-13 dB) — inaudible. Raised to
# sit audibly above the BEDS while staying under the VO (dominance gate
# still applies). Accent QC v2 measures them against the bed, not the VO.
ACCENTS = [
    ("boom-t",      0.0,        2.00, None, None),
    ("boom-t",      T_MARTIN,   2.00, None, None),
    ("bell-t",      T_S4,       3.00, None, None),
    ("door-t",      T_S4 + 0.1, 3.00, None, None),
    ("paper",       T_S11,      4.00, None, None),
    ("heartbeat-t", T_S8,       2.50, None, None),
    ("whoosh-t",    W10,        3.00, 0.7, (0.5, 0.2)),
    ("whoosh-t",    W12,        3.00, 0.7, (0.5, 0.2)),
]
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

print(f"\nFRAMES={FRAMES} DUR={DUR:.3f}s | mix-final (atempo {ATEMPO}): {len(fi)/sr:.3f}s")
mf = loud(f"{D}/mix-final.wav")
print(f"final: I={mf['input_i']} TP={mf['input_tp']} LRA={mf['input_lra']}")

# VO dominance vs TRUE bed (mix-raw minus VO), per sentence, excluding
# accent windows.
ACC_WIN = [(0.0, 0.8), (T_MARTIN - 0.1, T_MARTIN + 0.8),
           (T_S4 - 0.1, T_S4 + 1.6), (T_S11 - 0.1, T_S11 + 0.8),
           (T_S8 - 0.1, T_S8 + 2.6), (W10, W10 + 0.7), (W12, W12 + 0.7)]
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

# --- QC v2: reconstruct the pocketed VO so the TRUE bed is measured ------
# (v1 subtracted the unpocketed VO, corrupting the bed in pocket windows).
_tt = np.arange(L) / sr
_pk = np.ones(L)
for _a, _b, _d in POCKETS:
    _pk[(_tt >= _a) & (_tt < _b)] = _d
vo_pk = vo * _pk
bed_sig = ra - vo_pk          # true beds (music+wind+crickets+rustle+birds)
acc_sig = og - ra             # exactly the added one-shots (+limiter residue)

print("\nVO dominance per sentence (VO vs true bed, accent windows excluded):")
doms = []
for i, (a, b) in enumerate(SB):
    v = seg_rms(vo_pk, a, b, ACC_WIN)
    bed = seg_rms(bed_sig, a, b, ACC_WIN)
    d = db(v / bed) if bed > 0 else float("inf")
    doms.append(d)
    print(f"  S{i+1:02d} {a:6.2f}-{b:6.2f}s  VO {db(v):6.1f} dB  bed {db(bed):6.1f} dB  dom {d:5.1f} dB")
print(f"min dominance: {min(doms):.1f} dB (gate >= 12 dB)")

# accent audibility v2: an accent sits UNDER narration by design (VO
# dominance >= 12 dB), so v1's "window vs VO neighbours" measured the
# wrong thing — a bell can never beat loud VO by +4 dB without wrecking
# the mix. The honest question is whether the accent is audible above
# the BEDS: accent-only diff signal vs true bed in the same window,
# gate +4 dB. Raw window diff is reported as info only.
print("\naccent audibility v2 (accent-only signal vs true bed, gate +4 dB):")
ACC_QC = [("boom", 0.0, 0.70), ("boom", T_MARTIN, 0.70), ("bell", T_S4, 1.48),
          ("door", T_S4 + 0.1, 0.66), ("paper", T_S11, 0.77),
          ("heartbeat", T_S8, 2.5), ("whoosh", W10, 0.70), ("whoosh", W12, 0.70)]
acc_ok = 0
for name, t, dur in ACC_QC:
    acc = rms(acc_sig, t, t + dur)
    bedw = rms(bed_sig, t, t + dur)
    d = db(acc / bedw) if bedw > 0 else float("inf")
    win = rms(og, t, t + dur)
    nb = []
    for na, nb_ in [(t - dur - 0.3, t - 0.3), (t + dur + 0.3, t + 2 * dur + 0.3)]:
        if na >= 0:
            nb.append(rms(og, na, nb_))
    neigh = float(np.sqrt(np.mean(np.square(nb)))) if nb else 0.0
    draw = db(win / neigh) if neigh > 0 else float("inf")
    ok = d >= 4.0
    acc_ok += ok
    print(f"  {'OK ' if ok else 'FAIL'} {name:9s} @{t:6.2f}s  acc {db(acc):6.1f} dB  bed {db(bedw):6.1f} dB  diff {d:+5.1f} dB  (raw win-vs-neigh {draw:+5.1f} dB info)")
print(f"accents audible: {acc_ok}/{len(ACC_QC)} (gate >= +4 dB each)")

# longest VO quiet run (dead air check)
vo_env = np.abs(vo)
quiet = vo_env < 0.005
longest = cur = 0
for q in quiet:
    cur = cur + 1 if q else 0
    longest = max(longest, cur)
print(f"\nlongest VO quiet run: {longest/sr:.2f}s (natural sentence pauses expected)")
print(f"\nFRAMES={FRAMES} — update src/GreenChildren.jsx EP33_FRAMES and src/index-ep33.js if different.")
print("DONE")
