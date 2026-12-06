#!/usr/bin/env python3
"""Final audio mix for Ep20 (Lake Baikal), premix method — adapted
from mix_ep18.py. Accent RMS-diff measured on FINAL-ENCODE twins (mix vs
no-accent twin, one shared static gain, both AAC 192k, diffed decoded).
Critical accents sit in 160 ms VO pockets (VO dipped 40%).
Music: "Aphelion" — Scott Buckley (CC BY 4.0), sidechain-ducked by VO.
Ocean-waves bed: ocean-waves-commons.ogg (CC BY 3.0, Luftrum) gated to the
descent beats only (B1 S1–S2, B4 S6, B6 S8–S9, B7 S10–S11) — silent elsewhere.
Splash accent on the B1 dive (word "seals", S1).
Anchors are read from src/tokens-ep20.json (whisper word times), never
hand-typed: boom @ "1,642" (S1 hook), splash @ "seals" (S1 dive),
chime @ "Great" (S4), deep-hit @ "cracked" (S5), chime @ "forty" (S6),
chime @ "filters" (S7), deep-hit @ "melts" (S9), riser @ "oxygen" (S10),
bell @ "there" (S12).
"""
import subprocess, os, json
import numpy as np

BASE = os.path.dirname(os.path.abspath(__file__))
VR = os.path.join(BASE, "public", "voice-ep20")
D = os.path.join(BASE, "public", "sfx-ep20")
TOK = json.load(open(os.path.join(BASE, "src", "tokens-ep20.json")))
SB = TOK["sentenceBounds"]
FRAMES = int(round((SB[-1][1] + 0.9) * 30))
DUR = FRAMES / 30  # matches EP20_FRAMES in Baikal.jsx
print(f"EP20_FRAMES={FRAMES} DUR={DUR:.3f}s")


def word_in_sentence(word, sent_idx):
    """Start time of `word` inside sentence sent_idx (1-based)."""
    s0, s1 = SB[sent_idx - 1]
    word = word.lower()
    for w in TOK.get("alignedWords", TOK["words"]):
        if s0 - 0.05 <= w["start"] <= s1 + 0.05 and w["word"].strip().lower().strip(".,?!'\"") == word:
            return w["start"]
    raise ValueError(f"word {word!r} not found in sentence {sent_idx}")


T_1642 = word_in_sentence("1,642", 1)
T_SEALS = word_in_sentence("seals", 1)
T_GREAT = word_in_sentence("Great", 4)
T_CRACKED = word_in_sentence("cracked", 5)
T_FORTY = word_in_sentence("forty", 6)
T_FILTERS = word_in_sentence("filters", 7)
T_MELTS = word_in_sentence("melts", 9)
T_OXYGEN = word_in_sentence("oxygen", 10)
T_THERE = word_in_sentence("there", 12)
print(f"anchors: 1642={T_1642:.2f} seals={T_SEALS:.2f} Great={T_GREAT:.2f} "
      f"cracked={T_CRACKED:.2f} forty={T_FORTY:.2f} filters={T_FILTERS:.2f} "
      f"melts={T_MELTS:.2f} oxygen={T_OXYGEN:.2f} there={T_THERE:.2f}")

ACCENTS = [
    (os.path.join(D, "boom.wav"), T_1642 - 0.06, 0.80, None),
    (os.path.join(D, "splash-hit.wav"), T_SEALS - 0.05, 1.30, 1.5),  # splash.wav's transient sits at ~3.7s; pre-trimmed to 3.55-5.05s so the hit lands ON "seals" (its 0-2s head is near-silent, diff was 0.0). Gain 1.30: a water splash is noise-like, so it needs ~+8.3 dB to clear the +4 dB fixed-window bar over the VO in that window (diff was 1.3 dB at 0.50, 3.96 dB at 1.20).
    (os.path.join(D, "chime.wav"), T_GREAT - 0.06, 1.90, None),
    (os.path.join(D, "boom.wav"), T_CRACKED - 0.06, 0.80, None),
    (os.path.join(D, "chime.wav"), T_FORTY - 0.06, 1.90, None),
    (os.path.join(D, "chime.wav"), T_FILTERS - 0.06, 1.90, None),
    (os.path.join(D, "boom.wav"), T_MELTS - 0.06, 0.80, None),
    (os.path.join(D, "riser.wav"), T_OXYGEN - 0.10, 0.90, None),
    (os.path.join(D, "bell.wav"), T_THERE - 0.10, 0.70, None),
    # whoosh on the big transitions (low, non-critical)
    (os.path.join(D, "whoosh.wav"), SB[2][0] - 0.05, 0.35, None),
    (os.path.join(D, "whoosh.wav"), SB[6][0] - 0.05, 0.35, None),
    (os.path.join(D, "whoosh.wav"), SB[10][0] - 0.05, 0.35, None),
]
CRITICAL = [("boom@1642", T_1642), ("splash@seals", T_SEALS),
            ("chime@Great", T_GREAT), ("boom@cracked", T_CRACKED),
            ("chime@forty", T_FORTY), ("chime@filters", T_FILTERS),
            ("boom@melts", T_MELTS), ("riser@oxygen", T_OXYGEN),
            ("bell@there", T_THERE)]
ACC_WIN = {
    "boom@1642": (T_1642 - 0.06, T_1642 + 0.18),
    "splash@seals": (T_SEALS - 0.05, T_SEALS + 0.42),
    "chime@Great": (T_GREAT - 0.06, T_GREAT + 0.00),
    "boom@cracked": (T_CRACKED - 0.06, T_CRACKED + 0.42),
    "chime@forty": (T_FORTY - 0.06, T_FORTY + 0.00),
    "chime@filters": (T_FILTERS - 0.06, T_FILTERS + 0.00),
    "boom@melts": (T_MELTS - 0.06, T_MELTS + 0.42),
    "riser@oxygen": (T_OXYGEN - 0.10, T_OXYGEN + 0.42),
    "bell@there": (T_THERE - 0.10, T_THERE + 0.80),
}
POCKETS = [T_1642, T_SEALS, T_GREAT, T_CRACKED, T_FORTY, T_FILTERS, T_MELTS, T_OXYGEN, T_THERE]
# ocean-waves windows: B1 (S1–S2), B4 (S6), B6 (S8–S9), B7 (S10–S11)
MURMUR_WIN = [(SB[0][0], SB[1][1]), (SB[5][0], SB[5][1]), (SB[7][0], SB[8][1]), (SB[9][0], SB[10][1])]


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
    fc.append(f"[1:a]aresample=48000,atrim=0:{DUR},volume=0.20,"
              f"volume='1-0.30*clip((t-{dip0:.2f})/0.15\\,0\\,1)*clip(({dip1:.2f}-t)/0.15\\,0\\,1)':eval=frame,"
              f"afade=t=out:st={DUR-1.6}:d=1.6[musraw]")
    fc.append("[musraw][vo]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=300[mus]")
    # ocean waves: loop the 30 s file, gated to descent beats only
    gate = "+".join(
        f"clip((t-{a:.2f})/0.5\\,0\\,1)*clip(({b:.2f}-t)/0.5\\,0\\,1)"
        for a, b in MURMUR_WIN)
    fc.append(f"[2:a]aresample=48000,aloop=loop=2:size=2000000,atrim=0:{DUR},"
              f"volume='0.08*({gate})':eval=frame,"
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
    w0 = max(0.0, w0)  # boom@1642's window starts at -0.06 (first word at t=0); an unclamped start wraps the slice and yields nan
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
