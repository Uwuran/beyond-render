import json, subprocess, os, sys

BASE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(BASE, "public", "voice-ep16", "voice.wav")
OUT = os.path.join(BASE, "src", "tokens-ep16.json")

SCRIPT = [
    "Divers found gears in a lump of bronze, on a ship two thousand years old.",
    "They pulled it up in 1901, off the Greek island of Antikythera.",
    "It looked like rock until it split open \u2014 toothed wheels inside.",
    "Thirty bronze gears survive, cut by hand, meshing like a clock.",
    "One crank-turn, and every gear moves at once.",
    "The front dial tracked the sun, the moon, and a 365-day calendar.",
    "The back dial did something stranger: a spiral of 223 months, engraved with eclipses and the hour they'd strike.",
    "All of it inside a box no bigger than a shoebox.",
    "Modern scans found thousands of Greek letters inside it \u2014 a manual for the machine.",
    "This wasn't a toy. This was a planetarium you could carry in two hands.",
    "But the manual never names the hands that built it.",
    "Nothing like it appears again for a thousand years: one lost genius, or a forgotten school of machine-makers?",
]
GLUE = {"the", "a", "an", "of", "to", "and", "or", "in", "on", "is", "it", "was", "by", "for", "from", "with"}


def script_words(text):
    return [w for w in text.replace("—", " — ").split() if w != "—"]


def chunk_words(words):
    chunks, cur = [], []
    for w in words:
        cur.append(w)
        if len(cur) >= 3 or w[0].endswith((".", ",", "?", "!")):
            if len(cur) >= 2:
                chunks.append(cur)
                cur = []
    if cur:
        if len(cur) == 1 and chunks:
            chunks[-1].extend(cur)
        elif cur:
            chunks.append(cur)
    for i, ch in enumerate(chunks):
        while len(ch) > 2 and ch[-1][0].lower().strip(".,?!'\"") in GLUE and i + 1 < len(chunks):
            chunks[i + 1].insert(0, ch.pop())
    return chunks


def main():
    from faster_whisper import WhisperModel
    import numpy as np
    model = WhisperModel("base.en", device="cpu", compute_type="int8")
    raw = subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", VOICE,
                          "-ar", "16000", "-ac", "1", "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    audio = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    segments, info = model.transcribe(audio, language="en", word_timestamps=True)
    words, transcript = [], []
    for seg in segments:
        transcript.append(seg.text.strip())
        for w in (seg.words or []):
            words.append({"word": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)})
    print("TRANSCRIPT:", " ".join(transcript))
    print(f"whisper words: {len(words)}")
    expected = [script_words(t) for t in SCRIPT]
    print(f"script words: {sum(len(w) for w in expected)}")
    chunks_out, idx = [], 0
    sent_bounds = []
    for si, sw in enumerate(expected):
        n = len(sw)
        take = words[idx:idx + n]
        idx += n
        timed = [(sw[i], take[i]["start"], take[i]["end"]) if i < len(take)
                 else (sw[i], take[-1]["end"] if take else 0, (take[-1]["end"] + 0.2) if take else 0.2)
                 for i in range(n)]
        for ch in chunk_words(timed):
            chunks_out.append({"text": " ".join(w[0] for w in ch), "sentence": si + 1,
                               "startMs": int(round(ch[0][1] * 1000)),
                               "endMs": int(round(ch[-1][2] * 1000))})
        if take:
            sent_bounds.append([take[0]["start"], take[-1]["end"]])
    with open(OUT, "w") as f:
        json.dump({"totalSec": round(info.duration, 3), "transcript": " ".join(transcript),
                   "words": words, "chunks": chunks_out, "sentenceBounds": sent_bounds}, f, indent=1)
    for w in words:
        print(f'{w["start"]:6.2f}-{w["end"]:6.2f} {w["word"]}')
    print(f"tokens: {len(chunks_out)} chunks -> {OUT}")


main()
