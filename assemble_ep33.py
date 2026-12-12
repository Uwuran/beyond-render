#!/usr/bin/env python3
"""Assemble Ep33 VO: concat sentence wavs with 0.26 s gaps, loudnorm to
-14 LUFS (linear gain only, no dynamics), then ONE alimiter stage for the
mix input. No atempo anywhere.
"""
import json, os, subprocess, sys

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "public", "voice-ep33")
GAP = 0.26

def run(cmd, **kw):
    subprocess.run(cmd, check=True, **kw)

def measure(path):
    r = subprocess.run(["ffmpeg", "-i", path, "-vn", "-af",
                        "loudnorm=print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    out = r.stderr + r.stdout
    j = out[out.index("{"):out.rindex("}") + 1]
    return json.loads(j)

def main():
    log = json.load(open(os.path.join(OUT, "charon-log.json")))
    sents = [s for s in log["sentences"] if "model" in s]
    assert len(sents) == 14, f"only {len(sents)} sentences"
    # silence gap file
    gap = os.path.join(OUT, "gap.wav")
    run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i",
         "anullsrc=r=48000:cl=mono", "-t", str(GAP), gap])
    entries = []
    for i, s in enumerate(sents, 1):
        if i > 1:
            entries.append(gap)
        entries.append(os.path.join(OUT, f"sent_{i}.wav"))
    lst = os.path.join(OUT, "concat.txt")
    with open(lst, "w") as f:
        for p in entries:
            f.write(f"file '{p}'\n")
    raw = os.path.join(OUT, "voice-raw.wav")
    run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0",
         "-i", lst, "-c:a", "pcm_s16le", raw])
    # loudnorm, linear gain only (no internal dynamics/limiting)
    voice = os.path.join(OUT, "voice.wav")
    run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af",
         "loudnorm=I=-14:TP=-1.5:LRA=11:linear=true", voice])
    m = measure(voice)
    print("voice.wav:", {k: m[k] for k in ("input_i", "input_tp", "input_lra")})
    # single-pass loudnorm under-shoots (Ep32: capped at -15.08); apply
    # linear makeup gain to land exactly -14.00. No extra dynamics stage.
    gap_db = -14.0 - float(m["input_i"])
    if abs(gap_db) > 0.05:
        print(f"loudnorm landed {float(m['input_i']):.2f} LUFS — applying {gap_db:+.2f} dB linear makeup gain")
        tmp = os.path.join(OUT, "voice-tmp.wav")
        run(["ffmpeg", "-y", "-v", "error", "-i", voice, "-af",
             f"volume={gap_db:.2f}dB", tmp])
        os.replace(tmp, voice)
        m = measure(voice)
        print("voice.wav after makeup:", {k: m[k] for k in ("input_i", "input_tp", "input_lra")})
    # ONE alimiter stage only — mix input
    lim = os.path.join(OUT, "voice-lim.wav")
    run(["ffmpeg", "-y", "-v", "error", "-i", voice, "-af",
         "alimiter=limit=0.7079:level=false", lim])
    ml = measure(lim)
    print("voice-lim.wav:", {k: ml[k] for k in ("input_i", "input_tp", "input_lra")})
    # sentence schedule (start times in the concatenated track)
    cursor, sched = 0.0, []
    for i, s in enumerate(sents, 1):
        if i > 1:
            cursor += GAP
        sched.append({"id": i, "start": round(cursor, 3), "dur": s["raw_dur"],
                      "wpm": s["raw_wpm"], "model": s["model"], "text": s["text"]})
        cursor += s["raw_dur"]
    json.dump({"gap": GAP, "totalSec": round(cursor, 3), "sentences": sched},
              open(os.path.join(OUT, "schedule.json"), "w"), indent=1)
    print(f"TOTAL {cursor:.2f}s  gap={GAP}s")
    for s in sched:
        print(f"  S{s['id']:>2} start={s['start']:6.2f} dur={s['dur']:.2f} wpm={s['wpm']}")

if __name__ == "__main__":
    main()
