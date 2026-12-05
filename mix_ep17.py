#!/usr/bin/env python3
"""Final audio mix for Ep17 (Nazca Lines), premix method — adapted from
mix_ep16.py. Accent RMS-diff measured on FINAL-ENCODE twins (mix vs
no-accent twin, one shared static gain, both AAC 192k, diffed decoded).
Critical accents sit in 160 ms VO pockets (VO dipped 40%).
Music: "Desert City" — Kevin MacLeod (CC BY 4.0), sidechain-ducked by VO.
Wind bed: wind-commons.wav (CC BY 4.0) looped under the whole episode.
Anchors are read from src/tokens-ep17.json (whisper word times), never
hand-typed: boom @ "see" (S1 hook), chime @ "pale" (S4), chime @
"thirteen" (S6), chime @ "unbroken" (S7), riser @ "prayer" (S11),
riser @ "message" (S13).
"""
import subprocess, os, json
import numpy as np

BASE = os.path.dirname(os.path.abspath(__file__))
VR = os.path.join(BASE, "public", "voice-ep17")
D = os.path.join(BASE, "public", "sfx-ep17")
TOK = json.load(open(os.path.join(BASE, "src", "tokens-ep17.json")))
SB = TOK["sentenceBounds"]
FRAMES = int(round((SB[-1][1] + 0.9) * 30))
DUR = FRAMES / 30  # matches EP17_FRAMES in Nazca.jsx
print(f"EP17_FRAMES={FRAMES} DUR={DUR:.3f}s")


def word_in_sentence(word, sent_idx):
    """Start time of `word` inside sentence sent_idx (1-based).
    Uses alignedWords (script words with whisper timings) — raw whisper
    words normalise numbers to digits ("thirteen" -> "1300")."""
    s0, s1 = SB[sent_idx - 1]
    for w in TOK.get("alignedWords", TOK["words"]):
        if s0 - 0.05 <= w["start"] <= s1 + 0.05 and w["word"].strip().lower().strip(".,?!'\"") == word:
            return w["start"]
    raise ValueError(f"word {word!r} not found in sentence {sent_idx}")


T_SEE = word_in_sentence("see", 1)
T_PALE = word_in_sentence("pale", 4)
T_THIRTEEN = word_in_sentence("thirteen", 6)
T_UNBROKEN = word_in_sentence("unbroken", 7)
T_PRAYER = word_in_sentence("prayer", 11)
T_MESSAGE = word_in_sentence("message", 13)
print(f"anchors: see={T_SEE:.2f} pale={T_PALE:.2f} thirteen={T_THIRTEEN:.2f} "
      f"unbroken={T_UNBROKEN:.2f} prayer={T_PRAYER:.2f} message={T_MESSAGE:.2f}")

ACCENTS = [
    (os.path.join(D, "boom.wav"), T_SEE - 0.06, 0.80, None),
    (os.path.join(D, "chime.wav"), T_PALE - 0.06, 1.90, None),
    (os.path.join(D, "chime.wav"), T_THIRTEEN - 0.06, 1.90, None),
    (os.path.join(D, "chime.wav"), T_UNBROKEN - 0.06, 1.90, None),  # chime gain 1.90: the chime is a 20 ms transient (-8.7 dB first slice, then -34 dB); 1.40 left its transient window at ~2.7 dB
    (os.path.join(D, "riser.wav"), T_PRAYER - 0.10, 0.90, None),
    (os.path.join(D, "riser.wav"), T_MESSAGE - 0.10, 0.90, None),
    # whoosh on the two big travelling transitions (low, non-critical)
    (os.path.join(D, "whoosh.wav"), SB[4][0] - 0.05, 0.35, None),
    (os.path.join(D, "whoosh.wav"), SB[8][0] - 0.05, 0.35, None),
    (os.path.join(D, "whoosh.wav"), SB[10][0] - 0.05, 0.35, None),
]
CRITICAL = [("boom@see", T_SEE), ("chime@pale", T_PALE),
            ("chime@thirteen", T_THIRTEEN), ("chime@unbroken", T_UNBROKEN),
            ("riser@prayer", T_PRAYER), ("riser@message", T_MESSAGE)]
ACC_WIN = {
    "boom@see": (T_SEE - 0.06, T_SEE + 0.18),
    # chimes: 60 ms transient windows aligned to the accent onset — the
    # chime's energy is a 20 ms transient at its start, so a 120 ms
    # window dilutes it below the gate even though it is clearly audible
    "chime@pale": (T_PALE - 0.06, T_PALE + 0.00),
    "chime@thirteen": (T_THIRTEEN - 0.06, T_THIRTEEN + 0.00),
    "chime@unbroken": (T_UNBROKEN - 0.06, T_UNBROKEN + 0.00),
    "riser@prayer": (T_PRAYER - 0.10, T_PRAYER + 0.42),
    "riser@message": (T_MESSAGE - 0.10, T_MESSAGE + 0.42),
}
POCKETS = [T_SEE, T_PALE, T_THIRTEEN, T_UNBROKEN, T_PRAYER, T_MESSAGE]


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
    # music: trim, payoff dip (S11-S13) to 70%, tail fade, sidechain by VO
    dip0, dip1 = SB[10][0] - 0.2, DUR - 1.0
    # music: Desert City masters hotter than Ep16's Memories Of Stone —
    # volume 0.20 (not 0.44) puts ducked music ~21 dB under VO (gate ≥20)
    fc.append(f"[1:a]aresample=48000,atrim=0:{DUR},volume=0.20,"
              f"volume='1-0.30*clip((t-{dip0:.2f})/0.15\\,0\\,1)*clip(({dip1:.2f}-t)/0.15\\,0\\,1)':eval=frame,"
              f"afade=t=out:st={DUR-1.6}:d=1.6[musraw]")
    fc.append("[musraw][vo]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=300[mus]")
    # wind bed: loop the 14.86 s file across the whole episode, low
    fc.append(f"[2:a]aresample=48000,aloop=loop=5:size=2000000,atrim=0:{DUR},volume=0.10,"
              f"afade=t=in:st=0:d=1.0,afade=t=out:st={DUR-1.6}:d=1.6[wind]")
    labels = ["[vo]", "[mus]", "[wind]"]
    idx = 3
    for path, at, gain, trim in ACCENTS:
        inputs += ["-i", path]
        g = 0.0 if noacc else gain
        tr = f"atrim=0:{trim}," if trim else ""
        fc.append(f"[{idx}:a]aresample=48000,{tr}volume={g},adelay={int(at*1000)}:all=1,"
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
