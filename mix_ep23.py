#!/usr/bin/env python3
"""Final audio mix for Ep23 (Kelimutu), premix method — adapted
from mix_ep20.py. Accent RMS-diff measured on FINAL-ENCODE twins (mix vs
no-accent twin, one shared static gain, both AAC 192k, diffed decoded).
Critical accents sit in 160 ms VO pockets (VO dipped 40%).
Music: "Skye Cuillin" — Kevin MacLeod (CC BY 4.0), sidechain-ducked by VO.
Wind bed: wind-commons.wav (CC BY 4.0, Gravity Sound) gated to the summit
beats only (B1 S1–S2, B7–B8 S9–S13) — silent in the lake/mechanism beats
(B2–B6) for contrast.
Anchors are read from src/tokens-ep23.json (whisper word times), never
hand-typed: boom @ "Zero" (S1 hook), chime @ "blue" (S3),
chime @ "green" (S4), deep-hit @ "red" (S5), counter ticks @ "six" (S6,
NS6 alternating samples + descending ladder), riser @ "vents" (S7),
chime @ "iron" (S8), chime @ "green" (S10), bell @ "chemistry" (S13).
RS1 punch-in ticks in B6 land at fixed frames after S7 starts (see below).
"""
import subprocess, os, json
import numpy as np

BASE = os.path.dirname(os.path.abspath(__file__))
VR = os.path.join(BASE, "public", "voice-ep23")
D = os.path.join(BASE, "public", "sfx-ep23")
TOK = json.load(open(os.path.join(BASE, "src", "tokens-ep23.json")))
SB = TOK["sentenceBounds"]
FRAMES = int(round((SB[-1][1] + 0.9) * 30))
DUR = FRAMES / 30  # matches EP23_FRAMES in CrookedForest.jsx
print(f"EP23_FRAMES={FRAMES} DUR={DUR:.3f}s")


def word_in_sentence(word, sent_idx):
    """Start time of `word` inside sentence sent_idx (1-based)."""
    s0, s1 = SB[sent_idx - 1]
    word = word.lower()
    for w in TOK.get("alignedWords", TOK["words"]):
        if s0 - 0.05 <= w["start"] <= s1 + 0.05 and w["word"].strip().lower().strip(".,?!'\"") == word:
            return w["start"]
    raise ValueError(f"word {word!r} not found in sentence {sent_idx}")


T_ZERO = word_in_sentence("Zero", 1)
T_BLUE = word_in_sentence("blue", 3)
T_GREEN4 = word_in_sentence("green", 4)
T_RED = word_in_sentence("red", 5)
T_SIX = word_in_sentence("six", 6)
T_VENTS = word_in_sentence("vents", 7)
T_IRON = word_in_sentence("iron", 8)
T_GREEN10 = word_in_sentence("green", 10)
T_CHEM = word_in_sentence("chemistry", 13)
print(f"anchors: Zero={T_ZERO:.2f} blue={T_BLUE:.2f} green4={T_GREEN4:.2f} red={T_RED:.2f} "
      f"six={T_SIX:.2f} vents={T_VENTS:.2f} iron={T_IRON:.2f} green10={T_GREEN10:.2f} chem={T_CHEM:.2f}")
# RS1 punch-in jumps in B6: B6 starts at S7; jumps at +40f, +85f (1.0->1.6->2.6x)
B6_START = SB[6][0]
T_PUNCH1 = B6_START + 40 / 30
T_PUNCH2 = B6_START + 85 / 30
# NS3 counter: 6 decaying steps across 0.8 s starting at "six"
TICKS = [(T_SIX + k * 0.13, 0.9 - k * 0.12) for k in range(6)]

ACCENTS = [
    (os.path.join(D, "boom.wav"), T_ZERO - 0.06, 0.80, None),
    (os.path.join(D, "chime.wav"), T_BLUE - 0.06, 1.90, None),
    (os.path.join(D, "chime.wav"), T_GREEN4 - 0.06, 1.90, None),
    (os.path.join(D, "boom.wav"), T_RED - 0.06, 0.80, None),
    (os.path.join(D, "riser.wav"), T_VENTS - 0.10, 0.90, None),
    (os.path.join(D, "chime.wav"), T_IRON - 0.06, 1.90, None),
    (os.path.join(D, "chime.wav"), T_GREEN10 - 0.06, 1.90, None),
    (os.path.join(D, "bell.wav"), T_CHEM - 0.02, 1.90, None),
    # NS6 counter ticks: alternate two samples, descending volume ladder
    *[(os.path.join(D, "tick1.wav" if k % 2 == 0 else "tick2.wav"), t, g, None)
      for k, (t, g) in enumerate(TICKS)],
    # RS1 punch-in ticks (B6 jumps)
    (os.path.join(D, "tick2.wav"), T_PUNCH1, 0.90, None),
    (os.path.join(D, "tick1.wav"), T_PUNCH2, 0.90, None),
    # whoosh on the big transitions (low, non-critical)
    (os.path.join(D, "whoosh.wav"), SB[2][0] - 0.05, 0.35, None),
    (os.path.join(D, "whoosh.wav"), SB[5][0] - 0.05, 0.35, None),
    (os.path.join(D, "whoosh.wav"), SB[8][0] - 0.05, 0.35, None),
]
CRITICAL = [("boom@Zero", T_ZERO), ("chime@blue", T_BLUE),
            ("chime@green4", T_GREEN4), ("boom@red", T_RED),
            ("riser@vents", T_VENTS), ("chime@iron", T_IRON),
            ("chime@green10", T_GREEN10), ("bell@chemistry", T_CHEM)]
ACC_WIN = {
    "boom@Zero": (T_ZERO - 0.06, T_ZERO + 0.18),
    "chime@blue": (T_BLUE - 0.06, T_BLUE + 0.00),
    "chime@green4": (T_GREEN4 - 0.06, T_GREEN4 + 0.00),
    "boom@red": (T_RED - 0.06, T_RED + 0.42),
    "riser@vents": (T_VENTS - 0.10, T_VENTS + 0.42),
    "chime@iron": (T_IRON - 0.06, T_IRON + 0.00),
    "chime@green10": (T_GREEN10 - 0.06, T_GREEN10 + 0.00),
    "bell@chemistry": (T_CHEM - 0.02, T_CHEM + 0.80),
}
POCKETS = [T_ZERO, T_BLUE, T_GREEN4, T_RED, T_VENTS, T_IRON, T_GREEN10, T_CHEM]
# wind windows: summit beats B1 (S1–S2) and B7–B8 (S9–S13)
MURMUR_WIN = [(SB[0][0], SB[1][1]), (SB[8][0], SB[12][1])]


def build(noacc, out):
    inputs = ["-i", os.path.join(VR, "voice.wav"),
              "-i", os.path.join(D, "music-raw.wav"),
              "-i", os.path.join(D, "wind.wav")]
    vo_chain = "aresample=48000"
    for c in POCKETS:
        vo_chain += (f",volume='1-0.40*clip((t-{c-0.08:.2f})/0.03\\,0\\,1)"
                     f"*clip(({c+0.08:.2f}-t)/0.03\\,0\\,1)':eval=frame")
    vo_chain += ",alimiter=limit=0.75:attack=5:release=50:level=false"
    vo_chain += f",apad,atrim=0:{DUR}"
    fc = [f"[0:a]{vo_chain}[vo]"]
    # music: trim, payoff dip (S12-S13) to 70%, tail fade, sidechain by VO
    dip0, dip1 = SB[12][0] - 0.2, DUR - 1.0
    fc.append(f"[1:a]aresample=48000,atrim=0:{DUR},volume=0.06,"
              f"volume='1-0.30*clip((t-{dip0:.2f})/0.15\\,0\\,1)*clip(({dip1:.2f}-t)/0.15\\,0\\,1)':eval=frame,"
              f"afade=t=out:st={DUR-1.6}:d=1.6[musraw]")
    fc.append("[musraw][vo]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=300[mus]")
    # wind: loop the 14.86 s file, gated to forest beats only
    gate = "+".join(
        f"clip((t-{a:.2f})/0.5\\,0\\,1)*clip(({b:.2f}-t)/0.5\\,0\\,1)"
        for a, b in MURMUR_WIN)
    fc.append(f"[2:a]aresample=48000,aloop=loop=4:size=4000000,atrim=0:{DUR},"
              f"volume='0.05*({gate})':eval=frame,"
              f"afade=t=in:st=0:d=1.0,afade=t=out:st={DUR-1.6}:d=1.6[mur]")
    labels = ["[vo]", "[mus]", "[mur]"]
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
              f"alimiter=limit=0.62:attack=5:release=80:level=false,atrim=0:{DUR}[out]")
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
