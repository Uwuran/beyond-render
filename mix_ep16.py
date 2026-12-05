#!/usr/bin/env python3
"""Final audio mix for Ep16 (Antikythera), premix method — adapted from
mix_gaya3d.py. Accent RMS-diff measured on FINAL-ENCODE twins (mix vs
no-accent twin, one shared static gain, both AAC 192k, diffed decoded).
Critical accents sit in 160 ms VO pockets (VO dipped 40%).
Music: "Memories Of Stone" — Scott Buckley (CC BY 4.0), sidechain-
ducked by VO + measured dips at the eclipse shadow and the payoff.
Anchors (whisper tokens of the final VO):
  gears 0.68 | split 11.68 | meshing 18.22 | crank 20.06 | 365 26.22 |
  eclipses 33.84 | shoebox 38.90 | manual 44.14 | planetarium 48.10.
"""
import subprocess, os, json
import numpy as np

BASE = os.path.dirname(os.path.abspath(__file__))
VR = os.path.join(BASE, "public", "voice-ep16")
D = os.path.join(BASE, "public", "sfx-ep16")
DUR = 1871 / 30  # 62.367 s — matches EP16_FRAMES

ACCENTS = [
    (os.path.join(D, "boom.wav"), 0.62, 0.80, None),
    (os.path.join(D, "crack.wav"), 11.62, 2.30, None),
    (os.path.join(D, "boom.wav"), 11.60, 0.50, None),
    (os.path.join(D, "tick.wav"), 18.22, 0.30, None),
    (os.path.join(D, "tick.wav"), 18.50, 0.30, None),
    (os.path.join(D, "tick.wav"), 18.78, 0.30, None),
    (os.path.join(D, "tick.wav"), 19.06, 0.30, None),
    (os.path.join(D, "tick.wav"), 20.06, 0.26, None),
    (os.path.join(D, "tick.wav"), 20.30, 0.26, None),
    (os.path.join(D, "tick.wav"), 20.54, 0.26, None),
    (os.path.join(D, "tick.wav"), 20.78, 0.26, None),
    (os.path.join(D, "chime.wav"), 26.16, 0.85, None),
    (os.path.join(D, "bell.wav"), 33.78, 0.90, None),
    (os.path.join(D, "riser.wav"), 43.30, 0.45, None),
    (os.path.join(D, "shimmer.wav"), 44.08, 0.80, None),
    (os.path.join(D, "shimmer.wav"), 48.04, 0.85, None),
    (os.path.join(D, "boom.wav"), 59.14, 0.38, None),
]
CRITICAL = [("boom@gears", 0.68), ("crack@split", 11.68),
            ("bell@eclipses", 33.84), ("shimmer@planetarium", 48.10)]
ACC_WIN = {"boom@gears": (0.62, 0.86), "crack@split": (11.62, 11.86),
           "bell@eclipses": (33.78, 34.30), "shimmer@planetarium": (48.04, 48.28)}
POCKETS = [0.68, 11.68, 33.84, 48.10]


def build(noacc, out):
    inputs = ["-i", os.path.join(VR, "voice.wav"),
              "-i", os.path.join(D, "music-raw.wav"),
              "-i", os.path.join(D, "waves.wav"),
              "-i", os.path.join(D, "rumble.wav")]
    vo_chain = "aresample=48000"
    for c in POCKETS:
        vo_chain += (f",volume='1-0.40*clip((t-{c-0.08:.2f})/0.03\\,0\\,1)"
                     f"*clip(({c+0.08:.2f}-t)/0.03\\,0\\,1)':eval=frame")
    vo_chain += ",alimiter=limit=0.75:attack=5:release=50:level=false"
    vo_chain += f",apad,atrim=0:{DUR}"
    fc = [f"[0:a]{vo_chain}[vo]"]
    # music: trim, eclipse dip 33.6-35.4 (to 55%), payoff dip 51.5-54.8
    # (to 70%), tail fade, sidechain by VO
    fc.append(f"[1:a]aresample=48000,atrim=0:{DUR},volume=0.44,"
              "volume='1-0.45*clip((t-33.60)/0.15\\,0\\,1)*clip((35.40-t)/0.15\\,0\\,1)':eval=frame,"
              "volume='1-0.30*clip((t-51.50)/0.15\\,0\\,1)*clip((54.80-t)/0.15\\,0\\,1)':eval=frame,"
              f"afade=t=out:st={DUR-1.6}:d=1.6[musraw]")
    fc.append("[musraw][vo]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=300[mus]")
    # waves bed: seabed beats (0-15.5s) and the loop-back beat (44.9-end)
    fc.append(f"[2:a]aresample=48000,atrim=0:15.5,volume=0.14,afade=t=out:st=13.8:d=1.7,"
              f"apad,atrim=0:{DUR}[wav1]")
    fc.append(f"[2:a]aresample=48000,atrim=0:18,volume=0.11,afade=t=in:st=0:d=1.2,"
              f"adelay=44900,apad,atrim=0:{DUR}[wav2]")
    # deep rumble under the interior beats (10.4-44.9)
    fc.append(f"[3:a]aresample=48000,aloop=loop=4:size=200000,atrim=0:34.5,volume=0.07,"
              f"afade=t=in:st=0:d=0.8,afade=t=out:st=33.5:d=1.0,adelay=10400,apad,atrim=0:{DUR}[rum]")
    labels = ["[vo]", "[mus]", "[wav1]", "[wav2]", "[rum]"]
    idx = 4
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


def rms_db(x, t0, t1, SR=48000):
    a, b = int(t0 * SR), int(t1 * SR)
    return 20 * np.log10(np.sqrt(np.mean(x[a:b] ** 2)) + 1e-9)


mix_x, noa_x = load(enc), load(enc_noacc)
res = {}
for name, t in CRITICAL:
    d25 = maxwin(mix_x, t - 0.02, t + 0.30, int(0.025 * 48000)) - \
        maxwin(noa_x, t - 0.02, t + 0.30, int(0.025 * 48000))
    d60 = maxwin(mix_x, t - 0.02, t + 0.30, int(0.06 * 48000)) - \
        maxwin(noa_x, t - 0.02, t + 0.30, int(0.06 * 48000))
    w0, w1 = ACC_WIN[name]
    dfixed = rms_db(mix_x, w0, w1) - rms_db(noa_x, w0, w1)
    res[name] = {"at": t, "diff25_db": round(d25, 1), "diff60_db": round(d60, 1),
                 "diff_fixed_db": round(dfixed, 1),
                 "pass": bool(dfixed >= 4)}
    print(name, res[name])
res["_mix"] = stats
print("final mix:", stats)
with open(os.path.join(VR, "mix-qc.json"), "w") as f:
    json.dump(res, f, indent=1)
# the composition ships mix-final.wav (content swapped for the
# drift-compensated version after the Actions render, if needed)
subprocess.run(["cp", mix, os.path.join(VR, "mix-final.wav")], check=True)
print("mix-final.wav ready")
