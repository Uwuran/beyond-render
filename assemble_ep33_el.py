#!/usr/bin/env python3
"""Assemble Ep33 VO — ElevenLabs Jay take 1 (Ricky's order 2026-12-12 ~18:52 WITA,
overriding Charon). Single-file TTS: no concat, no gaps to insert.
Same audio recipe as Ep32: loudnorm to -14 LUFS (linear gain only), then
ONE alimiter stage for the mix input. No atempo anywhere (hard rule).
"""
import json, os, subprocess

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "public", "voice-ep33-el")
RAW = os.path.join(OUT, "voice-raw.mp3")

def run(cmd):
    subprocess.run(cmd, check=True)

def measure(path):
    r = subprocess.run(["ffmpeg", "-i", path, "-vn", "-af",
                        "loudnorm=print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    out = r.stderr + r.stdout
    j = out[out.index("{"):out.rindex("}") + 1]
    return json.loads(j)

def main():
    voice = os.path.join(OUT, "voice.wav")
    # decode mp3 -> 48 kHz mono, loudnorm linear (no dynamics)
    run(["ffmpeg", "-y", "-v", "error", "-i", RAW, "-ar", "48000", "-ac", "1",
         "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:linear=true", voice])
    m = measure(voice)
    print("voice.wav:", {k: m[k] for k in ("input_i", "input_tp", "input_lra")})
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
    print("voice.wav duration:")
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                        "format=duration", "-of", "csv=p=0", voice],
                       capture_output=True, text=True)
    print(" ", r.stdout.strip(), "s")

if __name__ == "__main__":
    main()
