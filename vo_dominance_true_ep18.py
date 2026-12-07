#!/usr/bin/env python3
"""TRUE ducked VO dominance for Ep18 (Ep19/Ep20 method): rebuild the music
+murmur bed with the SAME sidechain ducking by the VO, at the SAME shared
gain as the final mix, then per sentence: RMS(mix) - RMS(ducked bed).
Gate: worst sentence >= 20 dB. Accents excluded (they are not music).
Filter chains copied from mix_ep18.py so the ducking matches exactly.
"""
import json, subprocess
import numpy as np

BASE = "/home/hatch/workspace/beyond-render"
VR = f"{BASE}/public/voice-ep18"
D = f"{BASE}/public/sfx-ep18"
tok = json.load(open(f"{BASE}/src/tokens-ep18.json"))
SB = tok["sentenceBounds"]
FRAMES = int(round((SB[-1][1] + 0.9) * 30))
DUR = FRAMES / 30
qc = json.load(open(f"{VR}/mix-qc.json"))
GAIN = qc["_mix"]["gain_db"]


def word_in_sentence(word, sent_idx):
    s0, s1 = SB[sent_idx - 1]
    for w in tok.get("alignedWords", tok["words"]):
        if s0 - 0.05 <= w["start"] <= s1 + 0.05 and w["word"].strip().lower().strip(".,?!'\"") == word.lower():
            return w["start"]
    raise ValueError(word)


POCKETS = [word_in_sentence(w, s) for w, s in
           [("couldn't", 2), ("hundred", 4), ("hot", 5), ("collapsed", 8),
            ("LSD", 9), ("fear", 11), ("terror", 12), ("answer", 13)]]
MURMUR_WIN = [(SB[2][0], SB[3][1]), (SB[6][0], SB[7][1]), (SB[11][0], SB[11][1])]

vo_chain = "aresample=48000"
for c in POCKETS:
    vo_chain += (f",volume='1-0.40*clip((t-{c-0.08:.2f})/0.03\\,0\\,1)"
                 f"*clip(({c+0.08:.2f}-t)/0.03\\,0\\,1)':eval=frame")
vo_chain += ",alimiter=limit=0.75:attack=5:release=50:level=false"
vo_chain += f",apad,atrim=0:{DUR}"
dip0, dip1 = SB[11][0] - 0.2, DUR - 1.0
fc = [f"[0:a]{vo_chain}[vo]"]
fc.append(f"[1:a]aresample=48000,atrim=0:{DUR},volume=0.04,"
          f"volume='1-0.30*clip((t-{dip0:.2f})/0.15\\,0\\,1)*clip(({dip1:.2f}-t)/0.15\\,0\\,1)':eval=frame,"
          f"afade=t=out:st={DUR-1.6}:d=1.6[musraw]")
fc.append("[musraw][vo]sidechaincompress=threshold=0.01:ratio=12:attack=20:release=450[mus]")
gate = "+".join(
    f"clip((t-{a:.2f})/0.5\\,0\\,1)*clip(({b:.2f}-t)/0.5\\,0\\,1)"
    for a, b in MURMUR_WIN)
fc.append(f"[2:a]aresample=48000,aloop=loop=2:size=2000000,atrim=0:{DUR},"
          f"volume='0.07*({gate})':eval=frame,"
          f"afade=t=in:st=0:d=1.0,afade=t=out:st={DUR-1.6}:d=1.6[mur]")
fc.append(f"[mus][mur]amix=inputs=2:normalize=0,volume=0.95,"
          f"alimiter=limit=0.62:attack=5:release=80:level=false,atrim=0:{DUR},volume={GAIN:.2f}dB[bed]")
stem = f"{VR}/bed-only.wav"
cmd = ["ffmpeg", "-y", "-v", "error",
       "-i", f"{VR}/voice.wav", "-i", f"{D}/music-raw.wav", "-i", f"{D}/murmur.wav",
       "-filter_complex", ";".join(fc), "-map", "[bed]", "-ar", "48000", stem]
subprocess.run(cmd, check=True)


def load(path):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "48000",
                        "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype=np.float32)


def rms_db(x, t0, t1, SR=48000):
    a, b = int(t0 * SR), int(t1 * SR)
    return 20 * np.log10(np.sqrt(np.mean(x[a:b] ** 2)) + 1e-9)


mix = load(f"{VR}/mix.wav")
bed = load(stem)
print(f"shared gain {GAIN:.2f} dB; mix RMS {rms_db(mix, 0, DUR):.1f} dB; bed RMS {rms_db(bed, 0, DUR):.1f} dB")
worst = 99.0
for i, (a, b) in enumerate(SB):
    dom = rms_db(mix, a, b) - rms_db(bed, a, b)
    worst = min(worst, dom)
    print(f"S{i+1:2d} {a:5.2f}-{b:5.2f}  mix {rms_db(mix, a, b):6.1f}  bed {rms_db(bed, a, b):6.1f}  dominance {dom:5.1f} dB  {'PASS' if dom >= 20 else 'FAIL'}")
print(f"worst TRUE dominance: {worst:.1f} dB — {'PASS (>=20 dB)' if worst >= 20 else 'FAIL: music gain must drop'}")
