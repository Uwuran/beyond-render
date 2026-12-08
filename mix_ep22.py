#!/usr/bin/env python3
"""Final audio mix for Ep22 (Emu War), premix method — adapted from
mix_ep21.py. Accent RMS-diff measured on FINAL-ENCODE twins (mix vs
no-accent twin, one shared static gain, both AAC 192k, diffed decoded).
Critical accents sit in 160 ms VO pockets (VO dipped 40%).
Music: "Penumbra" — Scott Buckley (CC BY 4.0), sidechain-ducked by VO,
dipped to 55% for the silent payoff (S11–S12) so the silence breathes.
Wind bed: wind-commons.wav (CC BY 4.0, Gravity Sound) gated to every
beat EXCEPT the dam beat B4 (S6) for contrast.
RS1 punch-in ticks: clock-tick at the two punch-in jumps ("truck" ->
1.6x, "faster" -> 2.6x). Whooshes follow NS6 anti-machine-gun: two
samples alternating (deep / page) + descending volume ladder.
Anchors are read from src/tokens-ep22.json (whisper word times), never
hand-typed: boom @ "lost" (S1 hook), boom @ "machine" (S3),
deep-hit @ "jammed" (S6), riser @ "faster" (S7), bell @ "dead" (S9),
boom @ "tanks" (S10 quote word).
"""
import subprocess, os, json
import numpy as np

BASE = os.path.dirname(os.path.abspath(__file__))
VR = os.path.join(BASE, "public", "voice-ep22")
D = os.path.join(BASE, "public", "sfx-ep22")
TOK = json.load(open(os.path.join(BASE, "src", "tokens-ep22.json")))
SB = TOK["sentenceBounds"]
FRAMES = int(round((SB[-1][1] + 0.9) * 30))
DUR = FRAMES / 30  # matches EP22_FRAMES in EmuWar.jsx
print(f"EP22_FRAMES={FRAMES} DUR={DUR:.3f}s")


def word_in_sentence(word, sent_idx):
    """Start time of `word` inside sentence sent_idx (1-based)."""
    s0, s1 = SB[sent_idx - 1]
    word = word.lower()
    for w in TOK.get("alignedWords", TOK["words"]):
        if s0 - 0.05 <= w["start"] <= s1 + 0.05 and w["word"].strip().lower().strip(".,?!'\"") == word:
            return w["start"]
    raise ValueError(f"word {word!r} not found in sentence {sent_idx}")


T_LOST = word_in_sentence("lost", 1)
T_MACHINE = word_in_sentence("machine", 3)
T_JAMMED = word_in_sentence("jammed", 6)
T_TRUCK = word_in_sentence("truck", 7)
T_FASTER = word_in_sentence("faster", 7)
T_DEAD = word_in_sentence("dead", 9)
T_TANKS = word_in_sentence("tanks", 10)
print(f"anchors: lost={T_LOST:.2f} machine={T_MACHINE:.2f} jammed={T_JAMMED:.2f} "
      f"truck={T_TRUCK:.2f} faster={T_FASTER:.2f} dead={T_DEAD:.2f} tanks={T_TANKS:.2f}")

ACCENTS = [
    (os.path.join(D, "boom.wav"), T_LOST - 0.06, 0.80, None),
    (os.path.join(D, "boom.wav"), T_MACHINE - 0.06, 0.80, None),
    (os.path.join(D, "boom.wav"), T_JAMMED - 0.06, 0.80, None),
    (os.path.join(D, "riser.wav"), T_FASTER - 0.10, 0.90, None),
    (os.path.join(D, "bell.wav"), T_DEAD - 0.02, 1.90, None),
    (os.path.join(D, "boom.wav"), T_TANKS - 0.06, 0.80, None),
    # RS1 punch-in ticks (two jumps: 1.0->1.6 at "truck", 1.6->2.6 at "faster")
    (os.path.join(D, "tick.wav"), T_TRUCK - 0.02, 1.90, None),
    (os.path.join(D, "tick.wav"), T_FASTER - 0.02, 1.90, None),
    # whooshes on the big transitions (NS6: alternate samples, descending ladder)
    (os.path.join(D, "whoosh-a.wav"), SB[2][0] - 0.05, 0.35, 0.6),
    (os.path.join(D, "whoosh-b.wav"), SB[4][0] - 0.05, 0.32, None),
    (os.path.join(D, "whoosh-a.wav"), SB[5][0] - 0.05, 0.29, 0.6),
    (os.path.join(D, "whoosh-b.wav"), SB[6][0] - 0.05, 0.26, None),
    (os.path.join(D, "whoosh-a.wav"), SB[8][0] - 0.05, 0.23, 0.6),
    (os.path.join(D, "whoosh-b.wav"), SB[9][0] - 0.05, 0.20, None),
]
CRITICAL = [("boom@lost", T_LOST), ("boom@machine", T_MACHINE),
            ("boom@jammed", T_JAMMED), ("riser@faster", T_FASTER),
            ("bell@dead", T_DEAD), ("boom@tanks", T_TANKS)]
ACC_WIN = {
    "boom@lost": (T_LOST - 0.06, T_LOST + 0.18),
    "boom@machine": (T_MACHINE - 0.06, T_MACHINE + 0.18),
    "boom@jammed": (T_JAMMED - 0.06, T_JAMMED + 0.42),
    "riser@faster": (T_FASTER - 0.10, T_FASTER + 0.42),
    "bell@dead": (T_DEAD - 0.02, T_DEAD + 0.80),
    "boom@tanks": (T_TANKS - 0.06, T_TANKS + 0.18),
}
POCKETS = [T_LOST, T_MACHINE, T_JAMMED, T_FASTER, T_DEAD, T_TANKS]
# wind windows: every beat except the dam beat B4 (S6)
MURMUR_WIN = [(SB[0][0], SB[4][1]), (SB[6][0], SB[11][1])]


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
    # music: trim, silent-payoff dip (S11-S12) to 55%, tail fade, sidechain by VO
    dip0, dip1 = SB[10][0] - 0.2, DUR - 1.0
    fc.append(f"[1:a]aresample=48000,atrim=0:{DUR},volume=0.10,"
              f"volume='1-0.45*clip((t-{dip0:.2f})/0.15\\,0\\,1)*clip(({dip1:.2f}-t)/0.15\\,0\\,1)':eval=frame,"
              f"afade=t=out:st={DUR-1.6}:d=1.6[musraw]")
    fc.append("[musraw][vo]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=300[mus]")
    # wind: loop the 14.86 s file, gated to the wind windows only
    gate = "+".join(
        f"clip((t-{a:.2f})/0.5\\,0\\,1)*clip(({b:.2f}-t)/0.5\\,0\\,1)"
        for a, b in MURMUR_WIN)
    fc.append(f"[2:a]aresample=48000,aloop=loop=4:size=4000000,atrim=0:{DUR},"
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
