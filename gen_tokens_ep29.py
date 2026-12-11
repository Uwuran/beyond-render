#!/usr/bin/env python3
"""Build src/tokens-ep29.json chunks from the Kokoro wrapper's tokens.json.

The wrapper (gen_episode_kokoro.py --whisper) already produced alignedWords
(script words with whisper timings) + sentenceBounds. This script only adds
the 2-4-word caption chunks, using the same chunk_words logic as
gen_tokens_ep27.py, so the Bloop.jsx Captions component (copied from
Voynich.jsx) works unchanged.
"""
import json, os

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(BASE, "public", "voice-ep29", "tokens.json")
OUT = os.path.join(BASE, "src", "tokens-ep29.json")

GLUE = {"the", "a", "an", "of", "to", "and", "or", "in", "on", "is", "it", "was", "by", "for", "from", "with"}

SCRIPT = [
    "A sound louder than a blue whale rose from an empty ocean — no mouth was ever found.",
    "In the summer of 1997, Navy hydrophones heard it — the Bloop.",
    "Louder than any animal recorded — heard five thousand kilometres away.",
    "Scientists triangulated the source — to empty water, south of South America.",
    "Some said a monster — an animal bigger than any whale, still unknown.",
    "But no animal can make a sound that loud — not even the blue whale.",
    "They listened closer — and the sound was rising, like something tearing apart.",
    "The pattern matched no animal — it matched ice, cracking under its own weight.",
    "In Antarctica, glaciers calve — great walls of ice break off.",
    "When a wall that size breaks, the sea rings — for thousands of kilometres.",
    "The Bloop was no monster calling — it was a continent, cracking apart.",
    "But the hydrophones are still listening — what else is down there, waiting to be heard?",
]

def script_words(text):
    return [w for w in text.replace("\u2014", " \u2014 ").split() if w != "\u2014"]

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
    src = json.load(open(SRC))
    aligned = src["alignedWords"]
    sb = src["sentenceBounds"]
    expected = [script_words(t) for t in SCRIPT]
    assert sum(len(s) for s in expected) == len(aligned), \
        f"script words {sum(len(s) for s in expected)} != aligned {len(aligned)}"
    chunks_out = []
    off = 0
    for si, sw in enumerate(expected):
        n = len(sw)
        take = aligned[off:off + n]
        off += n
        # sentence bounds from wrapper should match aligned span
        for ch in chunk_words([(w["word"], w["start"], w["end"]) for w in take]):
            chunks_out.append({"text": " ".join(w[0] for w in ch), "sentence": si + 1,
                               "startMs": int(round(ch[0][1] * 1000)),
                               "endMs": int(round(ch[-1][2] * 1000))})
    out = {"totalSec": src["totalSec"], "transcript": " ".join(w["word"] for w in aligned),
           "words": aligned, "alignedWords": aligned,
           "chunks": chunks_out, "sentenceBounds": sb}
    json.dump(out, open(OUT, "w"), indent=1)
    print(f"chunks: {len(chunks_out)} -> {OUT}")
    for c in chunks_out:
        print(f"  S{c['sentence']:>2} {c['startMs']/1000:6.2f}-{c['endMs']/1000:6.2f}  {c['text']}")
    print("sentenceBounds:")
    for i, (a, b) in enumerate(sb, 1):
        print(f"  S{i}: {a:.2f}-{b:.2f} ({b-a:.2f}s)")
    print("gaps:", [round(sb[i+1][0] - sb[i][1], 2) for i in range(len(sb)-1)])

main()
