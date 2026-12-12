#!/usr/bin/env python3
"""Transcribe Ep33 voice.wav with faster-whisper (base), word timestamps.

Ep32 note: this venv's faster-whisper 1.2.1 fails on file input (PyAV
metadata_errors kwarg mismatch) — decode to 16 kHz wav with ffmpeg and
pass a numpy array instead.
"""
import json, os, subprocess, sys

import numpy as np
from faster_whisper import WhisperModel

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "public", "voice-ep33-el")
SRC = os.path.join(OUT, "voice.wav")
W16 = os.path.join(OUT, "voice-16k.wav")
WORDS = os.path.join(OUT, "words.json")

subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", SRC, "-ar", "16000",
                "-ac", "1", W16], check=True)

import wave
with wave.open(W16, "rb") as w:
    n = w.getnframes()
    raw = w.readframes(n)
audio = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0

model = WhisperModel("base", device="cpu", compute_type="int8")
segments, info = model.transcribe(audio, language="en", word_timestamps=True)
words = []
for seg in segments:
    for w in seg.words:
        words.append({"word": w.word.strip(), "start": round(w.start, 3),
                      "end": round(w.end, 3)})
json.dump(words, open(WORDS, "w"), indent=1)
print(f"words: {len(words)}  detected_lang={info.language} prob={info.language_probability:.2f}")
print("transcript:", " ".join(w["word"] for w in words))
