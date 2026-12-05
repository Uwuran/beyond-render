#!/usr/bin/env python3
"""Final audio mix for the gaya-3D grammar demo (iceberg), premix method.

- Accent RMS-diff measured on the FINAL ENCODE twins: mix and no-accent
  twin both get the same single static loudnorm pass, then both are
  encoded to AAC 192k (the deliverable's audio settings) and diffed on
  the decoded encode — narration-sync §6 final-encode SFX audit.
- Critical accents sit in 160 ms VO pockets (VO dipped 40%).
- Music (Aphelion) sidechain-ducked by VO + a measured dip at the B4
  scale reveal (audit fix #10: the mix must react).
Accent anchors (whisper tokens of the final VO):
  boom 1.22 -> 'lying' (1.18-1.52); whoosh 3.02 descent start;
  whoosh 6.60 into the deep; crack 8.46 -> 'sinks' (8.48);
  ticks 8.92-10.10 depth gauge on '200 feet'; riser 11.32 into reveal;
  horn 12.92 -> 'ship' (12.94); shimmer 19.10 -> 'hiding' (19.12).
"""
import subprocess, os, json
import numpy as np

BASE = os.path.dirname(os.path.abspath(__file__))
VR = os.path.join(BASE, "public", "voice-gaya3d")
D = os.path.join(BASE, "public", "sfx-gaya3d")
SFX = os.path.join(BASE, "public", "sfx")
DUR = 20.8

ACCENTS = [
    (os.path.join(D, "boom.wav"), 1.22, 0.95, None),
    (os.path.join(D, "whoosh.wav"), 3.02, 0.50, None),
    (os.path.join(D, "whoosh.wav"), 6.60, 0.42, None),
    (os.path.join(D, "crack.wav"), 8.46, 1.30, None),
    (os.path.join(D, "tick.wav"), 8.92, 0.35, None),
    (os.path.join(D, "tick.wav"), 9.30, 0.35, None),
    (os.path.join(D, "tick.wav"), 9.70, 0.35, None),
    (os.path.join(D, "tick.wav"), 10.10, 0.40, None),
    (os.path.join(D, "riser.wav"), 11.32, 0.50, None),
    (os.path.join(D, "horn.wav"), 12.92, 1.00, None),
    (os.path.join(D, "chime.wav"), 19.10, 1.15, None),
    (os.path.join(SFX, "shimmer.wav"), 19.10, 0.90, None),
]
CRITICAL = [("boom@lying", 1.30), ("crack@sinks", 8.55),
            ("horn@ship", 12.98), ("shimmer@hiding", 19.15)]
# fixed measurement windows anchored at each accent's attack (same window
# in both twins — an independent-max scan lets the VO peak mask a short
# accent entirely, which measured a +12.8 dB chime as 0.0)
ACC_WIN = {"boom@lying": (1.22, 1.40), "crack@sinks": (8.46, 8.64),
           "horn@ship": (12.92, 13.30), "shimmer@hiding": (19.10, 19.28)}
POCKETS = [1.30, 8.55, 12.98, 19.15]


def build(noacc, out):
    inputs = ["-i", os.path.join(VR, "voice.wav"),
              "-i", os.path.join(D, "music-raw.wav"),
              "-i", os.path.join(D, "waves.wav"),
              "-i", os.path.join(SFX, "rumble.wav"),
              "-i", os.path.join(D, "bubbles.wav")]
    vo_chain = "aresample=48000"
    for c in POCKETS:
        vo_chain += (f",volume='1-0.40*clip((t-{c-0.08:.2f})/0.03\\,0\\,1)"
                     f"*clip(({c+0.08:.2f}-t)/0.03\\,0\\,1)':eval=frame")
    vo_chain += ",alimiter=limit=0.75:attack=5:release=50:level=false"
    vo_chain += f",apad,atrim=0:{DUR}"
    fc = [f"[0:a]{vo_chain}[vo]"]
    # music: trim, reveal dip 11.30-12.40 (to 55%), tail fade, sidechain by VO
    fc.append(f"[1:a]aresample=48000,atrim=0:{DUR},volume=0.46,"
              "volume='1-0.45*clip((t-11.30)/0.15\\,0\\,1)*clip((12.40-t)/0.15\\,0\\,1)':eval=frame,"
              f"afade=t=out:st={DUR-1.3}:d=1.3[musraw]")
    fc.append("[musraw][vo]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=300[mus]")
    # waves bed: surface beats only, fades as we submerge
    fc.append(f"[2:a]aresample=48000,atrim=0:8.2,volume=0.15,afade=t=out:st=6.6:d=1.4,"
              f"apad,atrim=0:{DUR}[wav]")
    # deep rumble bed for the descent/deep beats
    fc.append(f"[3:a]aresample=48000,aloop=loop=4:size=200000,atrim=0:9.4,volume=0.085,"
              f"afade=t=in:st=0:d=0.8,afade=t=out:st=8.6:d=0.8,adelay=6600,apad,atrim=0:{DUR}[rum]")
    # bubble texture under the deep beat
    fc.append(f"[4:a]aresample=48000,aloop=loop=2:size=288000,atrim=0:4.4,volume=0.055,"
              f"afade=t=in:st=0:d=0.5,afade=t=out:st=3.8:d=0.6,adelay=6900,apad,atrim=0:{DUR}[bub]")
    labels = ["[vo]", "[mus]", "[wav]", "[rum]", "[bub]"]
    idx = 5
    for path, at, gain, trim in ACCENTS:
        inputs += ["-i", path]
        g = 0.0 if noacc else gain
        tr = f"atrim=0:{trim}," if trim else ""
        fc.append(f"[{idx}:a]aresample=48000,{tr}volume={g},adelay={int(at*1000)}:all=1,"
                  f"apad,atrim=0:{DUR}[a{idx}]")
        labels.append(f"[a{idx}]")
        idx += 1
    fc.append("".join(labels) + f"amix=inputs={len(labels)}:normalize=0,volume=0.8,"
              f"alimiter=limit=0.55:attack=5:release=80:level=false,atrim=0:{DUR}[out]")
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
    """One linear gain measured on the with-accent mix, applied IDENTICALLY
    to both twins — a per-file loudnorm pass was measured to destroy the
    accent diffs (boom +11.0 dB premix -> +1.5 dB), so the deliverable
    uses a single static gain capped by the true-peak ceiling."""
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
# FINAL-ENCODE audit: encode both twins to AAC 192k (deliverable settings)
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
