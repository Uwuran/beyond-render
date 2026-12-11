#!/usr/bin/env python3
"""Final audio mix for Ep29 (The Bloop), premix method — adapted
from mix_ep27.py (accents/dominance audit) + mix_ep25.py (gated bed).
Critical accents sit in 160 ms VO pockets (VO dipped 40%).
Music: "Echoes of Time" — Kevin MacLeod (CC BY 4.0), sidechain-ducked by VO.
Ocean bed: ocean-waves-commons.ogg (CC0, Openverse), gated to the surface
beats (S1-S2), the ice/water beats (S7-S10) and the loop-back (S12) only.
VO pockets at accents: dip 0.60, half-width 0.12 s, applied on a separately
decoded VO copy (see pocket_chain) — the Ep23 single-stream layout smears
eval=frame dips when sidechaincompress shares the stream (measured).
Anchors are read from src/tokens-ep29.json (whisper word times), never
hand-typed: deep boom @ "whale" (S1 hook), chime @ "away" (S3),
chime @ "America" (S4, supporting), deep boom @ "loud" (S6),
riser @ "rising" (S7), chime @ "kilometres" (S10), deep boom @
"continent" (S11), bell @ "heard" (S12). NS3 counter ticks @ "thousands"
(S10, 6 decaying steps across 0.8 s).
RS1 punch-in ticks in B5 (icequake macro beat, starts at S7): jumps at +40f, +85f.
Splash SFX at the ice break: S9 "break" (B6 mechanism start).
DRIFT_ATEMPO: if the Actions render drifts, rebuild with the measured drift
factor here (voice.wav atempo'd in the mix; tokens stay valid for captions
because the composition ships mix-final.wav, not voice.wav). NOTE 2026-12-09
(Ep25 run 1): DO NOT USE this VO-only parameter — it desyncs the accents
and VO pockets from the sped VO. The PROVEN method (Ep21, ratio 1.00690)
is whole-mix atempo: `ffmpeg -i mix-orig.wav -af atempo=RATIO
mix-final.wav` (RATIO = final-len/mix-len from the drift check), applied
to the finished mix so VO + accents + music + ocean all scale together.
Ep29 run 1: ratio 1.00680, mix-final.wav 61.767 -> 61.359 s. mix-orig.wav
is the uncompensated reference (kept locally, NOT committed).
J-cut: audio is NOT shifted in this mix — caption sync depends on
voice.wav tokens; the composition implements J-cut via beat boundaries.
VO dominance gate: >=20 dB per sentence, true-bed method (ducked bed rebuilt
with the same sidechain + shared gain, accents excluded). If a sentence
fails, gains step down (music/ocean) and the mix rebuilds automatically.
"""
import subprocess, os, json, sys
import numpy as np

BASE = os.path.dirname(os.path.abspath(__file__))
VR = os.path.join(BASE, "public", "voice-ep29")
D = os.path.join(BASE, "public", "sfx-ep29")
TOK = json.load(open(os.path.join(BASE, "src", "tokens-ep29.json")))
SB = TOK["sentenceBounds"]
FRAMES = int(round((SB[-1][1] + 0.9) * 30))
DUR = FRAMES / 30  # composition EP25_FRAMES
print(f"EP27_FRAMES={FRAMES} DUR={DUR:.3f}s")

# Re-runnable drift compensation: 1.0 = no compensation.
DRIFT_ATEMPO = 1.0

# VO pocket depth at accents: Ep23 used 0.40 (VO to 60%). With the Ep25 VO
# 9.8 dB hotter, a 40% dip leaves the VO ~10 dB hotter in accent windows
# than in Ep23, so chimes/riser cannot clear the >=4 dB gate at any sane
# gain (measured: +10 dB accent gain bought only ~+1 dB net diff — the
# final limiter absorbs the rest). Deepening the pockets to 0.60 (VO to
# 40% at each accent hit) restores Ep23's in-window VO level.
# POCKET_HALF: the volume filter evaluates per audio frame, so the dip is
# delayed/smeared ~40-50 ms — with the Ep23 +/-0.08 s shape the dip only
# reaches -1.3 dB inside the 60 ms chime window (tone-tested). +/-0.12 s
# reaches -4.3 dB in that window, -5.1 dB in the boom window.
POCKET_DIP = 0.60
POCKET_HALF = 0.12

MUSIC_VOL = 0.06   # starting gains; stepped down automatically on a dominance fail
WIND_VOL = 0.05
# ocean bed windows: surface beats S1-S2, ice/water beats S7-S10, loop-back S12
OCEAN_WIN = [(SB[0][0], SB[1][1]), (SB[6][0], SB[9][1]), (SB[11][0], SB[11][1])]


def word_in_sentence(word, sent_idx):
    """Start time of `word` inside sentence sent_idx (1-based)."""
    s0, s1 = SB[sent_idx - 1]
    word = word.lower()
    for w in TOK.get("alignedWords", TOK["words"]):
        if s0 - 0.05 <= w["start"] <= s1 + 0.05 and w["word"].strip().lower().strip(".,?!'\"") == word:
            return w["start"]
    raise ValueError(f"word {word!r} not found in sentence {sent_idx}")


T_WHALE = word_in_sentence("whale", 1)
T_AWAY = word_in_sentence("away", 3)
T_AMER = word_in_sentence("America", 4)
T_LOUD = word_in_sentence("loud", 6)
T_RISE = word_in_sentence("rising", 7)
T_KM = word_in_sentence("kilometres", 10)
T_CONT = word_in_sentence("continent", 11)
T_HEARD = word_in_sentence("heard", 12)
T_THOU = word_in_sentence("thousands", 10)
T_BREAK = word_in_sentence("break", 9)
print(f"anchors: whale={T_WHALE:.2f} away={T_AWAY:.2f} America={T_AMER:.2f} loud={T_LOUD:.2f} "
      f"rising={T_RISE:.2f} kilometres={T_KM:.2f} continent={T_CONT:.2f} heard={T_HEARD:.2f} "
      f"thousands={T_THOU:.2f} break={T_BREAK:.2f}")
# RS1 punch-in jumps in B5: B5 starts at S7; jumps at +40f, +85f
B5_START = SB[6][0]
T_PUNCH1 = B5_START + 40 / 30
T_PUNCH2 = B5_START + 85 / 30
# NS3 counter: 6 decaying steps across 0.8 s starting at "thousands"
TICKS = [(T_THOU + k * 0.16, 0.9 - k * 0.12) for k in range(6)]

# Accent gain scale: same as Ep25 (VO loudnormed to -14 LUFS). Base scale
# 3.16 (=10^(9.8/20)) restores the Ep23 accent/VO balance; per-accent
# multipliers below were calibrated from the WAV-twin diagnostic (AAC audit
# costs ~1.3-2 dB vs WAV, and the final limiter differentially squashes loud
# accents, so the weakest accents need extra). Verified by the AAC-twin
# audit, not assumed.
ACCENT_SCALE = 3.16
BOOM_GAIN = 0.80 * ACCENT_SCALE * 1.15   # 2.90 (shoulders was the weakest boom)
CHIME_GAIN = 1.90 * ACCENT_SCALE * 1.50  # 9.01
RISER_GAIN = 0.90 * ACCENT_SCALE * 2.60  # 7.39 (raised from 5.40: Ep27's log warned the riser was the thinnest accent at +4.9 dB; Ep29 first attempt measured +3.6 dB, FAIL)
BELL_GAIN = 1.90 * ACCENT_SCALE * 1.25   # 7.51

ACCENTS = [
    (os.path.join(D, "boom.wav"), T_WHALE - 0.06, BOOM_GAIN, None),
    (os.path.join(D, "chime.wav"), T_AWAY - 0.06, CHIME_GAIN, None),
    (os.path.join(D, "chime.wav"), T_AMER - 0.06, CHIME_GAIN, None),
    (os.path.join(D, "boom.wav"), T_LOUD - 0.06, BOOM_GAIN, None),
    (os.path.join(D, "riser.wav"), T_RISE - 0.10, RISER_GAIN, None),
    (os.path.join(D, "chime.wav"), T_KM - 0.06, CHIME_GAIN, None),
    (os.path.join(D, "boom.wav"), T_CONT - 0.06, BOOM_GAIN, None),
    (os.path.join(D, "bell.wav"), T_HEARD - 0.02, BELL_GAIN, None),
    # NS3 counter ticks: alternate two samples, descending volume ladder
    *[(os.path.join(D, "tick1.wav" if k % 2 == 0 else "tick2.wav"), t, g, None)
      for k, (t, g) in enumerate(TICKS)],
    # RS1 punch-in ticks (B5 jumps)
    (os.path.join(D, "tick2.wav"), T_PUNCH1, 0.90, None),
    (os.path.join(D, "tick1.wav"), T_PUNCH2, 0.90, None),
    # splash SFX on the ice break (S9 "break", B6 mechanism start)
    (os.path.join(D, "splash.wav"), T_BREAK - 0.05, 0.60, None),
    # whoosh on the big transitions (low, non-critical)
    (os.path.join(D, "whoosh.wav"), SB[2][0] - 0.05, 0.35, None),
    (os.path.join(D, "whoosh.wav"), SB[8][0] - 0.05, 0.35, None),
    (os.path.join(D, "whoosh.wav"), SB[9][0] - 0.05, 0.35, None),
]
CRITICAL = [("boom@whale", T_WHALE), ("chime@away", T_AWAY),
            ("chime@America", T_AMER), ("boom@loud", T_LOUD),
            ("riser@rising", T_RISE), ("chime@kilometres", T_KM),
            ("boom@continent", T_CONT), ("bell@heard", T_HEARD)]
ACC_WIN = {
    "boom@whale": (T_WHALE - 0.06, T_WHALE + 0.18),
    "chime@away": (T_AWAY - 0.06, T_AWAY + 0.00),
    "chime@America": (T_AMER - 0.06, T_AMER + 0.00),
    "boom@loud": (T_LOUD - 0.06, T_LOUD + 0.18),
    "riser@rising": (T_RISE - 0.10, T_RISE + 0.42),
    "chime@kilometres": (T_KM - 0.06, T_KM + 0.00),
    "boom@continent": (T_CONT - 0.06, T_CONT + 0.18),
    "bell@heard": (T_HEARD - 0.02, T_HEARD + 0.80),
}
POCKETS = [T_WHALE, T_AWAY, T_AMER, T_LOUD, T_RISE, T_KM, T_CONT, T_HEARD]
# Riser-tail pocket: the riser is a 0.52 s sweep whose energy sits 0.10-0.40 s
# after its start, i.e. past the standard +/-0.12 s pocket, where full VO
# drowns it (measured: fixed-window diff only +3.9 dB at gain 7.39 — the
# limiter squashes any further gain). One extra 0.30 s pocket centred just
# after the standard pocket lets the sweep's tail through without touching
# the "rising" onset (first 0.12 s keeps the standard pocket only).
RISER_TAIL = (T_RISE + 0.27, 0.15, 0.60)


def vo_chain():
    """Clean VO (no pockets): resample + optional drift atempo + limiter.
    This stream is the sidechain KEY. The pockets live on a SEPARATELY
    DECODED copy (pocket_chain, second -i of voice.wav) — measured
    2026-12-09: when the pocket volume filters sit on the same stream the
    sidechaincompress consumes, the sidechain pulls large frames through
    the shared chain and the eval=frame volume dips smear ~50 ms, so the
    pocket only reached -1.3 dB inside the 60 ms chime window instead of
    -4.3 dB (tone-tested) and the accent gate failed. A separate decode
    pulled only by amix resolves the pockets correctly."""
    chain = "aresample=48000"
    if DRIFT_ATEMPO != 1.0:
        chain += f",atempo={DRIFT_ATEMPO:.4f}"
    chain += ",alimiter=limit=0.75:attack=5:release=50:level=false"
    chain += f",apad,atrim=0:{DUR}"
    return chain


def pocket_chain():
    """Pocketed VO for the mix: clean chain + VO pockets at accent times."""
    chain = "aresample=48000"
    if DRIFT_ATEMPO != 1.0:
        chain += f",atempo={DRIFT_ATEMPO:.4f}"
    for c in POCKETS:
        chain += (f",volume='1-{POCKET_DIP:.2f}*clip((t-{c-POCKET_HALF:.2f})/0.03\\,0\\,1)"
                  f"*clip(({c+POCKET_HALF:.2f}-t)/0.03\\,0\\,1)':eval=frame")
    _rc, _rh, _rd = RISER_TAIL
    chain += (f",volume='1-{_rd:.2f}*clip((t-{_rc-_rh:.2f})/0.03\\,0\\,1)"
              f"*clip(({_rc+_rh:.2f}-t)/0.03\\,0\\,1)':eval=frame")
    chain += ",alimiter=limit=0.75:attack=5:release=50:level=false"
    chain += f",apad,atrim=0:{DUR}"
    return chain


def music_chain(music_vol):
    dip0, dip1 = SB[-1][0] - 0.2, DUR - 1.0
    return (f"[1:a]aresample=48000,atrim=0:{DUR},volume={music_vol},"
            f"volume='1-0.30*clip((t-{dip0:.2f})/0.15\\,0\\,1)*clip(({dip1:.2f}-t)/0.15\\,0\\,1)':eval=frame,"
            f"afade=t=out:st={DUR-1.6}:d=1.6[musraw]")


def ocean_chain(wind_vol):
    gate = "+".join(
        f"clip((t-{a:.2f})/0.5\\,0\\,1)*clip(({b:.2f}-t)/0.5\\,0\\,1)"
        for a, b in OCEAN_WIN)
    return (f"[2:a]aresample=48000,aloop=loop=4:size=4000000,atrim=0:{DUR},"
            f"volume='{wind_vol}*({gate})':eval=frame,"
            f"afade=t=in:st=0:d=1.0,afade=t=out:st={DUR-1.6}:d=1.6[mur]")


def build(noacc, out, music_vol, wind_vol):
    inputs = ["-i", os.path.join(VR, "voice.wav"),
              "-i", os.path.join(D, "music-raw.wav"),
              "-i", os.path.join(D, "ocean.wav"),
              "-i", os.path.join(VR, "voice.wav")]  # 2nd decode: pocketed VO for the mix
    fc = [f"[0:a]{vo_chain()}[vo]"]
    fc.append(f"[3:a]{pocket_chain()}[vom]")
    fc.append(music_chain(music_vol))
    fc.append("[musraw][vo]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=300[mus]")
    fc.append(ocean_chain(wind_vol))
    labels = ["[vom]", "[mus]", "[mur]"]
    idx = 4  # Ep29: 4 base inputs (0=voice,1=music,2=ocean,3=voice-pocket)
    for path, at, gain, trim in ACCENTS:
        inputs += ["-i", path]
        g = 0.0 if noacc else gain
        tr = f"atrim=0:{trim}," if trim else ""
        fc.append(f"[{idx}:a]aresample=48000,{tr}volume={g},adelay={max(0, int(at*1000))}:all=1,"
                  f"apad,atrim=0:{DUR}[a{idx}]")
        labels.append(f"[a{idx}]")
        idx += 1
    fc.append("".join(labels) + f"amix=inputs={len(labels)}:normalize=0,volume=0.95,"
              # Limiter raised 0.62 -> 0.85 for Ep25: at 0.62 the limiter
              # differentially squashed loud accents in the mix twin (vs the
              # no-accent twin), eating up to ~2 dB of accent diff. Final TP
              # stays capped by the shared-gain stage (peak_cap), so this is
              # safe for the -1.5 dBTP target.
              f"alimiter=limit=0.85:attack=5:release=80:level=false,atrim=0:{DUR}[out]")
    cmd = ["ffmpeg", "-y", "-v", "error"] + inputs + ["-filter_complex", ";".join(fc),
                                                      "-map", "[out]", "-ar", "48000", out]
    subprocess.run(cmd, check=True)
    print("built", out)


def build_bed(out, gain_db, music_vol, wind_vol):
    """Ducked music+ocean bed only (no VO, no accents), same shared gain."""
    fc = [f"[0:a]{vo_chain()}[vo]"]
    fc.append(music_chain(music_vol))
    fc.append("[musraw][vo]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=300[mus]")
    fc.append(ocean_chain(wind_vol))
    fc.append(f"[mus][mur]amix=inputs=2:normalize=0,volume=0.95,"
              f"alimiter=limit=0.85:attack=5:release=80:level=false,atrim=0:{DUR},"
              f"volume={gain_db:.2f}dB[bed]")
    cmd = ["ffmpeg", "-y", "-v", "error",
           "-i", os.path.join(VR, "voice.wav"),
           "-i", os.path.join(D, "music-raw.wav"),
           "-i", os.path.join(D, "ocean.wav"),
           "-filter_complex", ";".join(fc), "-map", "[bed]", "-ar", "48000", out]
    subprocess.run(cmd, check=True)
    print("built", out)


def load(path):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "48000",
                        "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype=np.float32)


def maxwin(x, t0, t1, W, SR=48000):
    a, b = int(t0 * SR), int(t1 * SR)
    best = -99.0
    for i in range(a, max(a + 1, b - W), int(0.005 * SR)):
        r = 20 * np.log10(np.sqrt(np.mean(x[i:i + W] ** 2)) + 1e-9)
        best = max(best, r)
    return best


def loudnorm_json(stderr):
    i = stderr.rindex("[Parsed_loudnorm")
    j = stderr.index("{", i)
    obj, _ = json.JSONDecoder().raw_decode(stderr[j:])
    return obj


def shared_gain(src):
    meas = subprocess.run(["ffmpeg", "-i", src, "-af", "loudnorm=print_format=json",
                           "-f", "null", "-"], capture_output=True, text=True)
    j = loudnorm_json(meas.stderr)
    gain = -14.0 - float(j["input_i"])
    peak_cap = -1.5 - float(j["input_tp"])
    return min(gain, peak_cap), j


def apply_gain(src, dst, gain_db):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-af",
                    f"volume={gain_db:.2f}dB", "-ar", "48000", dst], check=True)
    chk = subprocess.run(["ffmpeg", "-i", dst, "-af", "loudnorm=print_format=json",
                          "-f", "null", "-"], capture_output=True, text=True)
    j2 = loudnorm_json(chk.stderr)
    return {"lufs": float(j2["input_i"]), "tp": float(j2["input_tp"]),
            "gain_db": round(gain_db, 2)}


def rms_db(x, t0, t1, SR=48000):
    a, b = int(t0 * SR), int(t1 * SR)
    return 20 * np.log10(np.sqrt(np.mean(x[a:b] ** 2)) + 1e-9)


def attempt(music_vol, wind_vol):
    raw = os.path.join(VR, "mix-raw.wav")
    raw_noacc = os.path.join(VR, "mix-noacc-raw.wav")
    build(False, raw, music_vol, wind_vol)
    build(True, raw_noacc, music_vol, wind_vol)
    mix = os.path.join(VR, "mix.wav")
    mix_noacc = os.path.join(VR, "mix-noacc.wav")
    gain, _meas = shared_gain(raw)
    stats = apply_gain(raw, mix, gain)
    apply_gain(raw_noacc, mix_noacc, gain)
    enc = os.path.join(VR, "mix-enc.m4a")
    enc_noacc = os.path.join(VR, "mix-noacc-enc.m4a")
    for s, d in ((mix, enc), (mix_noacc, enc_noacc)):
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", s, "-c:a", "aac", "-b:a", "192k", d],
                       check=True)
    mix_x, noa_x = load(enc), load(enc_noacc)
    res = {}
    for name, t in CRITICAL:
        d25 = maxwin(mix_x, t - 0.02, t + 0.30, int(0.025 * 48000)) - \
            maxwin(noa_x, t - 0.02, t + 0.30, int(0.025 * 48000))
        d60 = maxwin(mix_x, t - 0.02, t + 0.30, int(0.06 * 48000)) - \
            maxwin(noa_x, t - 0.02, t + 0.30, int(0.06 * 48000))
        w0, w1 = ACC_WIN[name]
        w0 = max(0.0, w0)  # an unclamped negative window start wraps the slice and yields nan
        dfixed = rms_db(mix_x, w0, w1) - rms_db(noa_x, w0, w1)
        res[name] = {"at": round(t, 2), "diff25_db": round(d25, 1), "diff60_db": round(d60, 1),
                     "diff_fixed_db": round(dfixed, 1),
                     "pass": bool(dfixed >= 4)}
        print(name, res[name])
    # VO dominance, true-bed method
    bed_path = os.path.join(VR, "bed-only.wav")
    build_bed(bed_path, gain, music_vol, wind_vol)
    mix_f = load(mix)
    bed_f = load(bed_path)
    dom = {}
    worst = 99.0
    worst_s = None
    for i, (a, b) in enumerate(SB):
        d = rms_db(mix_f, a, b) - rms_db(bed_f, a, b)
        dom[f"S{i+1}"] = round(d, 1)
        if d < worst:
            worst, worst_s = d, i + 1
        print(f"S{i+1:2d} {a:5.2f}-{b:5.2f}  mix {rms_db(mix_f, a, b):6.1f}  "
              f"bed {rms_db(bed_f, a, b):6.1f}  dominance {d:5.1f} dB  "
              f"{'PASS' if d >= 20 else 'FAIL'}")
    res["_mix"] = stats
    res["_mix"]["music_vol"] = music_vol
    res["_mix"]["wind_vol"] = wind_vol
    res["_mix"]["accent_scale"] = ACCENT_SCALE
    res["_mix"]["pocket_dip"] = POCKET_DIP
    res["_mix"]["pocket_half"] = POCKET_HALF
    res["_frames"] = FRAMES
    res["_dur"] = round(DUR, 3)
    res["_vo_dominance_db"] = round(worst, 1)
    res["_vo_dominance_worst_sentence"] = worst_s
    res["_vo_dominance_windows"] = dom
    res["_vo_dominance_pass"] = bool(worst >= 20)
    res["_accents_pass"] = bool(all(v["pass"] for v in res.values() if isinstance(v, dict) and "pass" in v))
    print(f"attempt music={music_vol} wind={wind_vol}: mix {stats}, "
          f"dominance worst {worst:.1f} dB (S{worst_s}), accents pass={res['_accents_pass']}")
    return res


res = None
for mv, wv in [(0.06, 0.05), (0.04, 0.03), (0.025, 0.02)]:
    res = attempt(mv, wv)
    if res["_vo_dominance_pass"] and res["_accents_pass"]:
        break
    if res["_vo_dominance_pass"]:
        # Dominance passes: lowering music/wind cannot fix accents.
        print("ACCENTS FAIL with dominance passing — gains, not bed, need work; stopping", flush=True)
        break
    print(f"DOMINANCE FAIL at music={mv} wind={wv} — stepping gains down and rebuilding", flush=True)

print("final mix:", res["_mix"])
with open(os.path.join(VR, "mix-qc.json"), "w") as f:
    json.dump(res, f, indent=1)
# the composition ships mix-final.wav (content swapped for the
# drift-compensated version after the Actions render, if needed)
subprocess.run(["cp", os.path.join(VR, "mix.wav"), os.path.join(VR, "mix-final.wav")], check=True)
print("mix-final.wav ready")
if not (res["_vo_dominance_pass"] and res["_accents_pass"]):
    print("MIX GATES FAILED — see mix-qc.json", flush=True)
    sys.exit(1)
