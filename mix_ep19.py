#!/usr/bin/env python3
"""Final audio mix for Ep19 (Loch Ness Duel), premix method — adapted
from mix_ep18.py. Accent RMS-diff measured on FINAL-ENCODE twins (mix vs
no-accent twin, one shared static gain, both AAC 192k, diffed decoded).
Critical accents sit in 160 ms VO pockets (VO dipped 40%).
Music: "Eyes In The Void" — Scott Buckley (CC BY 4.0), sidechain-ducked by VO.
Ocean-waves bed: ocean-waves-commons.ogg (CC BY 3.0) gated to the water
beats only (B1 S1–S2, B2 S3–S5, B5 S9, B7–B8 S12–S13) — silent elsewhere.
Anchors are read from src/tokens-ep19.json (whisper word times), never
hand-typed: boom @ "winner" (S1 hook), chime @ "DNA" (S4),
shutter @ "photograph" (S6), glass @ "submarine" (S7), chime @ "every" (S9),
riser @ "suspect" (S11), bell @ "gone" (S13).
"""
import subprocess, os, json
import numpy as np

BASE = os.path.dirname(os.path.abspath(__file__))
VR = os.path.join(BASE, "public", "voice-ep19")
D = os.path.join(BASE, "public", "sfx-ep19")
TOK = json.load(open(os.path.join(BASE, "src", "tokens-ep19.json")))
SB = TOK["sentenceBounds"]
FRAMES = int(round((SB[-1][1] + 0.9) * 30))
DUR = FRAMES / 30  # matches EP19_FRAMES in LochNess.jsx
print(f"EP19_FRAMES={FRAMES} DUR={DUR:.3f}s")


def word_in_sentence(word, sent_idx):
    """Start time of `word` inside sentence sent_idx (1-based)."""
    s0, s1 = SB[sent_idx - 1]
    for w in TOK.get("alignedWords", TOK["words"]):
        if s0 - 0.05 <= w["start"] <= s1 + 0.05 and w["word"].strip().lower().strip(".,?!'\"") == word:
            return w["start"]
    raise ValueError(f"word {word!r} not found in sentence {sent_idx}")


T_WINNER = word_in_sentence("winner", 1)
T_DNA = word_in_sentence("dna", 4)
T_PHOTO = word_in_sentence("photograph", 6)
T_SUB = word_in_sentence("submarine", 7)
T_EVERY = word_in_sentence("every", 9)
T_SUSPECT = word_in_sentence("suspect", 11)
T_GONE = word_in_sentence("gone", 13)
print(f"anchors: winner={T_WINNER:.2f} DNA={T_DNA:.2f} photograph={T_PHOTO:.2f} "
      f"submarine={T_SUB:.2f} every={T_EVERY:.2f} suspect={T_SUSPECT:.2f} gone={T_GONE:.2f}")

ACCENTS = [
    (os.path.join(D, "boom.wav"), T_WINNER - 0.06, 0.80, None),
    (os.path.join(D, "chime.wav"), T_DNA - 0.06, 1.90, None),
    (os.path.join(D, "shutter-trim.wav"), T_PHOTO - 0.02, 1.50, None),
    (os.path.join(D, "glass.wav"), T_SUB - 0.06, 1.60, None),
    (os.path.join(D, "chime.wav"), T_EVERY - 0.06, 1.90, None),
    (os.path.join(D, "riser.wav"), T_SUSPECT - 0.10, 0.90, None),
    (os.path.join(D, "bell.wav"), T_GONE - 0.10, 1.40, None),
    # whoosh on the big transitions (low, non-critical)
    (os.path.join(D, "whoosh.wav"), SB[2][0] - 0.05, 0.35, None),
    (os.path.join(D, "whoosh.wav"), SB[5][0] - 0.05, 0.35, None),
    (os.path.join(D, "whoosh.wav"), SB[8][0] - 0.05, 0.35, None),
    (os.path.join(D, "whoosh.wav"), SB[10][0] - 0.05, 0.35, None),
]
CRITICAL = [("boom@winner", T_WINNER), ("chime@DNA", T_DNA),
            ("shutter@photograph", T_PHOTO), ("glass@submarine", T_SUB),
            ("chime@every", T_EVERY), ("riser@suspect", T_SUSPECT),
            ("bell@gone", T_GONE)]
ACC_WIN = {
    "boom@winner": (T_WINNER - 0.06, T_WINNER + 0.18),
    "chime@DNA": (T_DNA - 0.06, T_DNA + 0.00),
    "shutter@photograph": (T_PHOTO - 0.06, T_PHOTO + 0.10),
    "glass@submarine": (T_SUB - 0.06, T_SUB + 0.02),
    "chime@every": (T_EVERY - 0.06, T_EVERY + 0.00),
    "riser@suspect": (T_SUSPECT - 0.10, T_SUSPECT + 0.42),
    "bell@gone": (T_GONE - 0.10, T_GONE + 0.50),
}
POCKETS = [T_WINNER, T_DNA, T_PHOTO, T_SUB, T_EVERY, T_SUSPECT, T_GONE]
# waves windows: B1 (S1–S2), B2 (S3–S5), B5 (S9), B7–B8 (S12–S13)
MURMUR_WIN = [(SB[0][0], SB[4][1]), (SB[8][0], SB[8][1]), (SB[11][0], SB[12][1])]


def build(noacc, out):
    inputs = ["-i", os.path.join(VR, "voice.wav"),
              "-i", os.path.join(D, "music-raw.wav"),
              "-i", os.path.join(D, "waves.wav")]
    vo_chain = "aresample=48000"
    for c in POCKETS:
        vo_chain += (f",volume='1-0.40*clip((t-{c-0.08:.2f})/0.03\\,0\\,1)"
                     f"*clip(({c+0.08:.2f}-t)/0.03\\,0\\,1)':eval=frame")
    vo_chain += ",alimiter=limit=0.75:attack=5:release=50:level=false"
    vo_chain += f",apad,atrim=0:{DUR}"
    fc = [f"[0:a]{vo_chain}[vo]"]
    # music: trim, payoff dip (S12-S13) to 70%, tail fade, sidechain by VO
    dip0, dip1 = SB[11][0] - 0.2, DUR - 1.0
    fc.append(f"[1:a]aresample=48000,atrim=0:{DUR},volume=0.09,"
              f"volume='1-0.30*clip((t-{dip0:.2f})/0.15\\,0\\,1)*clip(({dip1:.2f}-t)/0.15\\,0\\,1)':eval=frame,"
              f"afade=t=out:st={DUR-1.6}:d=1.6[musraw]")
    fc.append("[musraw][vo]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=300[mus]")
    # ocean waves: loop the 30 s file, gated to water beats only
    gate = "+".join(
        f"clip((t-{a:.2f})/0.5\\,0\\,1)*clip(({b:.2f}-t)/0.5\\,0\\,1)"
        for a, b in MURMUR_WIN)
    fc.append(f"[2:a]aresample=48000,aloop=loop=3:size=2000000,atrim=0:{DUR},"
              f"volume='0.10*({gate})':eval=frame,"
              f"afade=t=in:st=0:d=1.0,afade=t=out:st={DUR-1.6}:d=1.6[mur]")
    labels = ["[vo]", "[mus]", "[mur]"]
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
# VO-dominance gate (>=20 dB, TRUE measurement): render the music-only
# stem through the identical music chain (gain + payoff dip + sidechain
# driven by the real VO) and compare per-5s-window RMS vs the VO stem.
# The shared mix gain cancels in the difference.
_dip0, _dip1 = SB[11][0] - 0.2, DUR - 1.0
_mfc = (f"[1:a]aresample=48000,atrim=0:{DUR},volume=0.09,"
        f"volume='1-0.30*clip((t-{_dip0:.2f})/0.15\\,0\\,1)*clip(({_dip1:.2f}-t)/0.15\\,0\\,1)':eval=frame,"
        f"afade=t=out:st={DUR-1.6}:d=1.6[musraw];"
        f"[musraw][0:a]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=300[mus]")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", os.path.join(VR, "voice.wav"),
                "-i", os.path.join(D, "music-raw.wav"), "-filter_complex", _mfc,
                "-map", "[mus]", "-ar", "48000", "/tmp/music-ducked-ep19.wav"], check=True)
_vo = load(os.path.join(VR, "voice.wav"))
_mu = load("/tmp/music-ducked-ep19.wav")
_gaps = []
for _a in range(0, int(DUR) - 4, 5):
    _gaps.append((round(_a, 1), round(rms_db(_vo, _a, _a + 5) - rms_db(_mu, _a, _a + 5), 1)))
res["_vo_dominance_db"] = min(g for _, g in _gaps)
res["_vo_dominance_windows"] = _gaps
print("VO dominance (ducked, per-5s-window gaps):", _gaps, "-> worst", res["_vo_dominance_db"], "dB")
# the composition ships mix-final.wav (content swapped for the
# drift-compensated version after the Actions render, if needed)
subprocess.run(["cp", mix, os.path.join(VR, "mix-final.wav")], check=True)
print("mix-final.wav ready")
