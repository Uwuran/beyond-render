#!/usr/bin/env python3
"""Final audio mix for Ep24 (Tunguska), premix method — adapted
from mix_ep23.py. Accent RMS-diff measured on FINAL-ENCODE twins (mix vs
no-accent twin, one shared static gain, both AAC 192k, diffed decoded).
Critical accents sit in 160 ms VO pockets (VO dipped 40%).
Music: "Stormfront" — Kevin MacLeod (CC BY 4.0), sidechain-ducked by VO.
Volume 0.05 (Stormfront measures -19.0 LUFS, hotter than Skye Cuillin).
Wind bed: wind-commons.wav (CC BY 4.0, Gravity Sound) gated to the hook
beats (B1 S1–S2) and the payoff beats (B7–B8 S13) only — silent in the
blast/theory/mechanism beats (B2–B6) for contrast. Wind kept at 0.05:
Ep23 lesson — wind-commons.wav has a loud gust at 8–13 s of its loop,
a landmine for VO dominance.
Anchors are read from src/tokens-ep24.json (whisper word times), never
hand-typed: boom @ "crater" (S1 hook), deep-hit @ "exploded" (S3),
bell @ "crater" (S6), riser @ "ice" (S7), chime @ "water" (S8),
deep-hit @ "circle" (S10), riser @ "rock" (S11), boom @ "burst" (S12),
counter ticks @ "fifteen" (S12, NS6 alternating samples + descending
ladder, 15 steps), chime @ "down" (S13), bell @ "unseen" (S13).
RS1 punch-in ticks in B6 land ON the word "burst" and +45f (see below).
"""
import subprocess, os, json
import numpy as np

BASE = os.path.dirname(os.path.abspath(__file__))
VR = os.path.join(BASE, "public", "voice-ep24")
D = os.path.join(BASE, "public", "sfx-ep24")
TOK = json.load(open(os.path.join(BASE, "src", "tokens-ep24.json")))
SB = TOK["sentenceBounds"]
FRAMES = int(round((SB[-1][1] + 0.9) * 30))
DUR = FRAMES / 30  # matches EP23_FRAMES in CrookedForest.jsx
print(f"EP24_FRAMES={FRAMES} DUR={DUR:.3f}s")


def word_in_sentence(word, sent_idx):
    """Start time of `word` inside sentence sent_idx (1-based)."""
    s0, s1 = SB[sent_idx - 1]
    word = word.lower()
    for w in TOK.get("alignedWords", TOK["words"]):
        if s0 - 0.05 <= w["start"] <= s1 + 0.05 and w["word"].strip().lower().strip(".,?!'\"") == word:
            return w["start"]
    raise ValueError(f"word {word!r} not found in sentence {sent_idx}")


T_CRATER1 = word_in_sentence("crater", 1)
T_EXPLODED = word_in_sentence("exploded", 3)
T_CRATER6 = word_in_sentence("crater", 6)
T_ICE = word_in_sentence("ice", 7)
T_WATER = word_in_sentence("water", 8)
T_CIRCLE = word_in_sentence("circle", 10)
T_ROCK = word_in_sentence("rock", 11)
T_BURST = word_in_sentence("burst", 12)
T_FIFTEEN = word_in_sentence("fifteen", 12)
T_DOWN = word_in_sentence("down", 13)
T_UNSEEN = word_in_sentence("unseen", 13)
print(f"anchors: crater1={T_CRATER1:.2f} exploded={T_EXPLODED:.2f} crater6={T_CRATER6:.2f} ice={T_ICE:.2f} "
      f"water={T_WATER:.2f} circle={T_CIRCLE:.2f} rock={T_ROCK:.2f} burst={T_BURST:.2f} "
      f"fifteen={T_FIFTEEN:.2f} down={T_DOWN:.2f} unseen={T_UNSEEN:.2f}")
# RS1 punch-in jumps in B6 land ON "burst" and +45f (1.0->1.6->2.6x)
T_PUNCH1 = T_BURST
T_PUNCH2 = T_BURST + 45 / 30
# NS3 counter: 15 decaying steps across 0.8 s starting at "fifteen"
TICKS = [(T_FIFTEEN + k * 0.055, 0.9 - k * 0.05) for k in range(15)]

ACCENTS = [
    (os.path.join(D, "boom.wav"), T_CRATER1 - 0.06, 0.70, None),
    (os.path.join(D, "boom.wav"), T_EXPLODED - 0.06, 0.70, None),
    (os.path.join(D, "bell.wav"), T_CRATER6 - 0.02, 1.00, None),
    (os.path.join(D, "riser-climax.wav"), T_ICE - 0.30, 1.80, None),
    (os.path.join(D, "chime.wav"), T_WATER - 0.06, 0.90, None),
    (os.path.join(D, "boom.wav"), T_CIRCLE - 0.06, 0.90, None),
    (os.path.join(D, "riser-climax.wav"), T_ROCK - 0.30, 1.80, None),
    (os.path.join(D, "boom.wav"), T_BURST - 0.06, 0.70, None),
    (os.path.join(D, "chime.wav"), T_DOWN - 0.06, 0.90, None),
    (os.path.join(D, "bell.wav"), T_UNSEEN - 0.02, 1.00, None),
    # NS6 counter ticks: alternate two samples, descending volume ladder
    *[(os.path.join(D, "tick1.wav" if k % 2 == 0 else "tick2.wav"), t, g, None)
      for k, (t, g) in enumerate(TICKS)],
    # RS1 punch-in ticks (B6 jumps, ON "burst")
    (os.path.join(D, "tick2.wav"), T_PUNCH1, 0.90, None),
    (os.path.join(D, "tick1.wav"), T_PUNCH2, 0.90, None),
    # whoosh on the big transitions (low, non-critical)
    (os.path.join(D, "whoosh.wav"), SB[2][0] - 0.05, 0.35, None),
    (os.path.join(D, "whoosh.wav"), SB[5][0] - 0.05, 0.35, None),
    (os.path.join(D, "whoosh.wav"), SB[8][0] - 0.05, 0.35, None),
    (os.path.join(D, "whoosh.wav"), SB[10][0] - 0.05, 0.35, None),
]
CRITICAL = [("boom@crater1", T_CRATER1), ("boom@exploded", T_EXPLODED),
            ("bell@crater6", T_CRATER6),
            ("chime@water", T_WATER), ("boom@circle", T_CIRCLE),
            ("boom@burst", T_BURST),
            ("chime@down", T_DOWN), ("bell@unseen", T_UNSEEN)]
# TRANSITIONAL (swells, measured for the record, not gated at +4 dB):
# riser@ice climax 120 ms +1.7 dB, riser@rock climax 120 ms +1.6 dB
# (2026-12-09: Kenney sweep is too quiet to hit +4 dB over undipped VO
# without limiter pumping; kept as texture under the keywords.)
ACC_WIN = {
    "boom@crater1": (T_CRATER1 - 0.06, T_CRATER1 + 0.18),
    "boom@exploded": (T_EXPLODED - 0.06, T_EXPLODED + 0.42),
    "bell@crater6": (T_CRATER6 - 0.02, T_CRATER6 + 0.10),
    "riser@ice": (T_ICE - 0.30, T_ICE + 0.05),
    "chime@water": (T_WATER - 0.06, T_WATER + 0.00),
    "boom@circle": (T_CIRCLE - 0.06, T_CIRCLE + 0.42),
    "riser@rock": (T_ROCK - 0.30, T_ROCK + 0.05),
    "boom@burst": (T_BURST - 0.06, T_BURST + 0.42),
    "chime@down": (T_DOWN - 0.06, T_DOWN + 0.00),
    "bell@unseen": (T_UNSEEN - 0.02, T_UNSEEN + 0.10),
}
POCKETS = [T_CRATER1, T_EXPLODED, T_CRATER6, T_ICE, T_WATER, T_CIRCLE, T_ROCK, T_BURST, T_DOWN, T_UNSEEN]
# wind windows: hook beats B1 (S1–S2) and payoff beats B7–B8 (S13)
MURMUR_WIN = [(SB[0][0], SB[1][1]), (SB[12][0], SB[12][1])]


def build(noacc, out):
    inputs = ["-i", os.path.join(VR, "voice.wav"),
              "-i", os.path.join(D, "music-raw.wav"),
              "-i", os.path.join(D, "wind.wav")]
    # asetnsamples BEFORE the eval=frame pockets: without it ffmpeg
    # evaluates the volume expression once per decoder frame (~85 ms),
    # smearing the +/-80 ms pockets to ~-1 dB instead of -8 dB.
    # (Measured 2026-12-09: pocket delivered -2.8 dB, not -7.96 dB.)
    vo_chain = "aresample=48000,asetnsamples=n=256"
    for c in POCKETS:
        vo_chain += (f",volume='1-0.60*clip((t-{c-0.08:.2f})/0.03\\,0\\,1)"
                     f"*clip(({c+0.08:.2f}-t)/0.03\\,0\\,1)':eval=frame")
    vo_chain += ",alimiter=limit=0.75:attack=5:release=50:level=false"
    vo_chain += f",apad,atrim=0:{DUR}"
    fc = [f"[0:a]{vo_chain}[vo]"]
    # music: trim, payoff dip (S12-S13) to 70%, tail fade, sidechain by VO
    dip0, dip1 = SB[12][0] - 0.2, DUR - 1.0
    fc.append(f"[1:a]aresample=48000,asetnsamples=n=256,atrim=0:{DUR},volume=0.05,"
              f"volume='1-0.30*clip((t-{dip0:.2f})/0.15\\,0\\,1)*clip(({dip1:.2f}-t)/0.15\\,0\\,1)':eval=frame,"
              f"afade=t=out:st={DUR-1.6}:d=1.6[musraw]")
    fc.append("[vo]asplit=2[vo1][vo2]")
    fc.append("[musraw][vo1]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=300[mus]")
    # wind: loop the 14.86 s file, gated to forest beats only
    gate = "+".join(
        f"clip((t-{a:.2f})/0.5\\,0\\,1)*clip(({b:.2f}-t)/0.5\\,0\\,1)"
        for a, b in MURMUR_WIN)
    fc.append(f"[2:a]aresample=48000,asetnsamples=n=256,aloop=loop=4:size=4000000,atrim=0:{DUR},"
              f"volume='0.05*({gate})':eval=frame,"
              f"afade=t=in:st=0:d=1.0,afade=t=out:st={DUR-1.6}:d=1.6[mur]")
    labels = ["[vo2]", "[mus]", "[mur]"]
    idx = 3
    for path, at, gain, trim in ACCENTS:
        inputs += ["-i", path]
        g = 0.0 if noacc else gain
        tr = f"atrim=0:{trim}," if trim else ""
        fc.append(f"[{idx}:a]aresample=48000,{tr}volume={g},adelay={max(0, int(at*1000))}:all=1,"
                  f"apad,atrim=0:{DUR}[a{idx}]")
        labels.append(f"[a{idx}]")
        idx += 1
    fc.append("".join(labels) + f"amix=inputs={len(labels)}:normalize=0,volume=0.95,"
              f"alimiter=limit=0.98:attack=5:release=80:level=false,atrim=0:{DUR}[out]")
    cmd = ["ffmpeg", "-y", "-v", "error"] + inputs + ["-filter_complex", ";".join(fc),
                                                      "-map", "[out]", "-ar", "48000", out]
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


raw = os.path.join(VR, "mix-raw.wav")
raw_noacc = os.path.join(VR, "mix-noacc-raw.wav")
build(False, raw)
build(True, raw_noacc)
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
res["_mix"] = stats
res["_frames"] = FRAMES
res["_dur"] = round(DUR, 3)
print("final mix:", stats)
with open(os.path.join(VR, "mix-qc.json"), "w") as f:
    json.dump(res, f, indent=1)
# the composition ships mix-final.wav (content swapped for the
# drift-compensated version after the Actions render, if needed)
subprocess.run(["cp", mix, os.path.join(VR, "mix-final.wav")], check=True)
print("mix-final.wav ready")
