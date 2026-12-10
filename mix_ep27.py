#!/usr/bin/env python3
"""Final audio mix for Ep27 (Voynich manuscript), premix method — adapted
from mix_ep25.py. Accent RMS-diff measured on FINAL-ENCODE twins (mix vs
no-accent twin, one shared static gain, both AAC 192k, diffed decoded).
Critical accents sit in 160 ms VO pockets (VO dipped 40%).
Music: "Long Note Three" — Kevin MacLeod (CC BY 4.0), sidechain-ducked by VO.
NO wind bed this episode: a library/book interior needs no wind; the bed is
music only, and the page-turn SFX carry the rewind beats.
VO pockets at accents: dip 0.60, half-width 0.12 s, applied on a separately
decoded VO copy (see pocket_chain) — the Ep23 single-stream layout smears
eval=frame dips when sidechaincompress shares the stream (measured).
Anchors are read from src/tokens-ep27.json (whisper word times), never
hand-typed: deep boom @ "word" (S1 hook), chime @ "free" (S3),
deep boom @ "ducats" (S5), chime @ "1438" (S6), riser @ "understood" (S8),
deep boom @ "failed" (S9), chime @ "patterns" (S10, supporting),
bell @ "speaks" (S12). NS3 counter ticks @ "thirty-eight" (S10, 6 decaying
steps across 0.8 s).
RS1 punch-in ticks in B5 (herbal macro beat, starts at S7): jumps at +40f, +85f.
Page-flip SFX at the rewind cuts: S4 (B2->B3), S5 (B3->B4), S7 (B4->B5).
DRIFT_ATEMPO: if the Actions render drifts, rebuild with the measured drift
factor here (voice.wav atempo'd in the mix; tokens stay valid for captions
because the composition ships mix-final.wav, not voice.wav). NOTE 2026-12-09
(Ep25 run 1): DO NOT USE this VO-only parameter — it desyncs the accents
and VO pockets from the sped VO. The PROVEN method (Ep21, ratio 1.00690)
is whole-mix atempo: `ffmpeg -i mix-orig.wav -af atempo=RATIO
mix-final.wav` (RATIO = final-len/mix-len from the drift check), applied
to the finished mix so VO + accents + music + wind all scale together.
Ep25 run 1: ratio 1.00807, mix-final.wav 62.133 -> 61.647 s. mix-orig.wav
is the uncompensated reference (kept locally, NOT committed).
J-cut: audio is NOT shifted in this mix — caption sync depends on
voice.wav tokens; the composition implements J-cut via beat boundaries.
VO dominance gate: >=20 dB per sentence, true-bed method (ducked bed rebuilt
with the same sidechain + shared gain, accents excluded). If a sentence
fails, gains step down (music/wind) and the mix rebuilds automatically.
"""
import subprocess, os, json, sys
import numpy as np

BASE = os.path.dirname(os.path.abspath(__file__))
VR = os.path.join(BASE, "public", "voice-ep27")
D = os.path.join(BASE, "public", "sfx-ep27")
TOK = json.load(open(os.path.join(BASE, "src", "tokens-ep27.json")))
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


def word_in_sentence(word, sent_idx):
    """Start time of `word` inside sentence sent_idx (1-based)."""
    s0, s1 = SB[sent_idx - 1]
    word = word.lower()
    for w in TOK.get("alignedWords", TOK["words"]):
        if s0 - 0.05 <= w["start"] <= s1 + 0.05 and w["word"].strip().lower().strip(".,?!'\"") == word:
            return w["start"]
    raise ValueError(f"word {word!r} not found in sentence {sent_idx}")


T_WORD = word_in_sentence("word", 1)
T_FREE = word_in_sentence("free", 3)
T_DUC = word_in_sentence("ducats", 5)
T_1438 = word_in_sentence("1438", 6)
T_UND = word_in_sentence("understood", 8)
T_FAIL = word_in_sentence("failed", 9)
T_PAT = word_in_sentence("patterns", 10)
T_THIRTY = word_in_sentence("thirty-eight", 10)
T_SPEAKS = word_in_sentence("speaks", 12)
print(f"anchors: word={T_WORD:.2f} free={T_FREE:.2f} ducats={T_DUC:.2f} 1438={T_1438:.2f} "
      f"understood={T_UND:.2f} failed={T_FAIL:.2f} patterns={T_PAT:.2f} thirty-eight={T_THIRTY:.2f} speaks={T_SPEAKS:.2f}")
# RS1 punch-in jumps in B5: B5 starts at S7; jumps at +40f, +85f
B5_START = SB[6][0]
T_PUNCH1 = B5_START + 40 / 30
T_PUNCH2 = B5_START + 85 / 30
# NS3 counter: 6 decaying steps across 0.8 s starting at "thirty-eight"
TICKS = [(T_THIRTY + k * 0.16, 0.9 - k * 0.12) for k in range(6)]

# Accent gain scale: same as Ep25 (VO loudnormed to -14 LUFS). Base scale
# 3.16 (=10^(9.8/20)) restores the Ep23 accent/VO balance; per-accent
# multipliers below were calibrated from the WAV-twin diagnostic (AAC audit
# costs ~1.3-2 dB vs WAV, and the final limiter differentially squashes loud
# accents, so the weakest accents need extra). Verified by the AAC-twin
# audit, not assumed.
ACCENT_SCALE = 3.16
BOOM_GAIN = 0.80 * ACCENT_SCALE * 1.15   # 2.90 (shoulders was the weakest boom)
CHIME_GAIN = 1.90 * ACCENT_SCALE * 1.50  # 9.01
RISER_GAIN = 0.90 * ACCENT_SCALE * 1.90  # 5.40
BELL_GAIN = 1.90 * ACCENT_SCALE * 1.25   # 7.51

ACCENTS = [
    (os.path.join(D, "boom.wav"), T_WORD - 0.06, BOOM_GAIN, None),
    (os.path.join(D, "chime.wav"), T_FREE - 0.06, CHIME_GAIN, None),
    (os.path.join(D, "boom.wav"), T_DUC - 0.06, BOOM_GAIN, None),
    (os.path.join(D, "chime.wav"), T_1438 - 0.06, CHIME_GAIN, None),
    (os.path.join(D, "riser.wav"), T_UND - 0.10, RISER_GAIN, None),
    (os.path.join(D, "boom.wav"), T_FAIL - 0.06, BOOM_GAIN, None),
    (os.path.join(D, "chime.wav"), T_PAT - 0.06, CHIME_GAIN, None),
    (os.path.join(D, "bell.wav"), T_SPEAKS - 0.02, BELL_GAIN, None),
    # NS3 counter ticks: alternate two samples, descending volume ladder
    *[(os.path.join(D, "tick1.wav" if k % 2 == 0 else "tick2.wav"), t, g, None)
      for k, (t, g) in enumerate(TICKS)],
    # RS1 punch-in ticks (B5 jumps)
    (os.path.join(D, "tick2.wav"), T_PUNCH1, 0.90, None),
    (os.path.join(D, "tick1.wav"), T_PUNCH2, 0.90, None),
    # page-flip SFX on the rewind cuts (S4, S5, S7 — low, non-critical)
    (os.path.join(D, "page.wav"), SB[3][0] - 0.05, 0.50, None),
    (os.path.join(D, "page.wav"), SB[4][0] - 0.05, 0.50, None),
    (os.path.join(D, "page.wav"), SB[6][0] - 0.05, 0.50, None),
    # whoosh on the big transitions (low, non-critical)
    (os.path.join(D, "whoosh.wav"), SB[2][0] - 0.05, 0.35, None),
    (os.path.join(D, "whoosh.wav"), SB[8][0] - 0.05, 0.35, None),
    (os.path.join(D, "whoosh.wav"), SB[9][0] - 0.05, 0.35, None),
]
CRITICAL = [("boom@word", T_WORD), ("chime@free", T_FREE),
            ("boom@ducats", T_DUC), ("chime@1438", T_1438),
            ("riser@understood", T_UND), ("boom@failed", T_FAIL),
            ("chime@patterns", T_PAT), ("bell@speaks", T_SPEAKS)]
ACC_WIN = {
    "boom@word": (T_WORD - 0.06, T_WORD + 0.18),
    "chime@free": (T_FREE - 0.06, T_FREE + 0.00),
    "boom@ducats": (T_DUC - 0.06, T_DUC + 0.18),
    "chime@1438": (T_1438 - 0.06, T_1438 + 0.00),
    "riser@understood": (T_UND - 0.10, T_UND + 0.42),
    "boom@failed": (T_FAIL - 0.06, T_FAIL + 0.18),
    "chime@patterns": (T_PAT - 0.06, T_PAT + 0.00),
    "bell@speaks": (T_SPEAKS - 0.02, T_SPEAKS + 0.80),
}
POCKETS = [T_WORD, T_FREE, T_DUC, T_1438, T_UND, T_FAIL, T_PAT, T_SPEAKS]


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
    chain += ",alimiter=limit=0.75:attack=5:release=50:level=false"
    chain += f",apad,atrim=0:{DUR}"
    return chain


def music_chain(music_vol):
    dip0, dip1 = SB[-1][0] - 0.2, DUR - 1.0
    return (f"[1:a]aresample=48000,atrim=0:{DUR},volume={music_vol},"
            f"volume='1-0.30*clip((t-{dip0:.2f})/0.15\\,0\\,1)*clip(({dip1:.2f}-t)/0.15\\,0\\,1)':eval=frame,"
            f"afade=t=out:st={DUR-1.6}:d=1.6[musraw]")


def build(noacc, out, music_vol, wind_vol):
    inputs = ["-i", os.path.join(VR, "voice.wav"),
              "-i", os.path.join(D, "music-raw.wav"),
              "-i", os.path.join(VR, "voice.wav")]  # 2nd decode: pocketed VO for the mix
    # NOTE Ep27: no wind bed (library interior); music-only bed.
    fc = [f"[0:a]{vo_chain()}[vo]"]
    fc.append(f"[2:a]{pocket_chain()}[vom]")
    fc.append(music_chain(music_vol))
    fc.append("[musraw][vo]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=300[mus]")
    labels = ["[vom]", "[mus]"]
    idx = 3  # Ep27: 3 base inputs (0=voice,1=music,2=voice-pocket) — no wind input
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
    """Ducked music bed only (no VO, no accents), same shared gain.
    Ep27: no wind bed — music only."""
    fc = [f"[0:a]{vo_chain()}[vo]"]
    fc.append(music_chain(music_vol))
    fc.append("[musraw][vo]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=300[mus]")
    fc.append(f"[mus]volume=0.95,"
              f"alimiter=limit=0.85:attack=5:release=80:level=false,atrim=0:{DUR},"
              f"volume={gain_db:.2f}dB[bed]")
    cmd = ["ffmpeg", "-y", "-v", "error",
           "-i", os.path.join(VR, "voice.wav"),
           "-i", os.path.join(D, "music-raw.wav"),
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
