#!/usr/bin/env python3
"""Patch Ep18 tokens: sentence-initial word starts corrected to takes-log
truth (whisper misses quiet onsets — Ep19/Ep20 same fix). Only the FIRST
word of a sentence is patched, start only; ends kept (whisper ends are
reliable). sentenceBounds + chunk windows recomputed from patched words.
Corrections applied where |whisper_start - true_start| >= 0.15 s:
  S2 Her 5.76->5.613, S3 Within 9.74->9.583, S4 By 13.18->12.915,
  S8 Some 28.06->28.583, S12 This 48.46->48.300.
"""
import json

BASE = "/home/hatch/workspace/beyond-render"
tok = json.load(open(f"{BASE}/src/tokens-ep18.json"))
log = json.load(open(f"{BASE}/public/voice-ep18/takes-log.json"))
SCRIPT = [
    "In July 1518, a woman in Strasbourg stepped into the street and started dancing.",
    "Her name was Frau Troffea \u2014 and she couldn't stop.",
    "Within a week, thirty people danced beside her.",
    "By August, four hundred \u2014 dancing day and night, no music.",
    "The doctors had an answer: her blood was too hot.",
    "The cure? Dance it out. The city opened its guild halls.",
    "But the music didn't cure them \u2014 it fed them.",
    "Some collapsed where they stood. The dancing went on.",
    "One theory: poisoned bread \u2014 a fungus on the rye, close cousin to LSD.",
    "But poisoned people can't dance for days \u2014 the fungus fails the test.",
    "The other theory: fear itself \u2014 famine, plague, and a saint who could curse you to dance.",
    "This wasn't a party. This was a city dancing its terror out loud.",
    "By September, it stopped \u2014 as suddenly as it started. Five hundred years on, still no answer.",
]
words = tok["alignedWords"]
off = 0
for si, text in enumerate(SCRIPT):
    n = len([w for w in text.replace("\u2014", " \u2014 ").split() if w != "\u2014"])
    take = words[off:off + n]
    off += n
    true_start = log["sentences"][si]["start_sec"]
    w0 = take[0]
    if abs(w0["start"] - true_start) >= 0.15:
        print(f"S{si+1} {w0['word']!r} start {w0['start']:.3f} -> {true_start:.3f}")
        w0["start"] = round(true_start, 3)
        if w0["end"] <= w0["start"]:
            w0["end"] = round(w0["start"] + 0.10, 3)
# recompute sentenceBounds + chunk windows from patched words
off = 0
bounds = []
for si, text in enumerate(SCRIPT):
    n = len([w for w in text.replace("\u2014", " \u2014 ").split() if w != "\u2014"])
    take = words[off:off + n]
    off += n
    bounds.append([take[0]["start"], take[-1]["end"]])
tok["sentenceBounds"] = bounds
# chunks carry sentence index; rebuild start/end from the words they contain
# (chunk text order matches alignedWords order)
wi = 0
for c in tok["chunks"]:
    nw = len(c["text"].split(" "))
    span = words[wi:wi + nw]
    c["startMs"] = int(round(span[0]["start"] * 1000))
    c["endMs"] = int(round(span[-1]["end"] * 1000))
    wi += nw
assert wi == len(words), (wi, len(words))
with open(f"{BASE}/src/tokens-ep18.json", "w") as f:
    json.dump(tok, f, indent=1)
print("patched sentenceBounds:")
for i, (a, b) in enumerate(bounds, 1):
    print(f"  S{i}: {a:.2f}-{b:.2f}")
print("gaps:", [round(bounds[i + 1][0] - bounds[i][1], 2) for i in range(12)])
print(f"EP18_FRAMES = {round((bounds[-1][1] + 0.9) * 30)}  ({(bounds[-1][1] + 0.9):.2f}s)")
