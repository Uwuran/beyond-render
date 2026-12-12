#!/usr/bin/env python3
"""Build src/tokens-ep30.json from the ElevenLabs v3 take-1 word timings.

ElevenLabs returned word-level timestamps for the full narration
(/tmp/ep30-take1-words.json, 135 words). This script aligns the script
sentences to those words (1:1, verified: 135/135 consumed), builds
sentenceBounds + alignedWords + the 2-4-word caption chunks with the
same chunk_words logic as gen_tokens_ep29.py, so Tacoma.jsx's Captions
component (copied from Bloop.jsx) works unchanged.
"""
import json, os, re

BASE = os.path.dirname(os.path.abspath(__file__))
WORDS_JSON = "/tmp/ep30-take1-words.json"
OUT = os.path.join(BASE, "src", "tokens-ep30.json")

GLUE = {"the", "a", "an", "of", "to", "and", "or", "in", "on", "is", "it", "was", "by", "for", "from", "with"}

SCRIPT = [
    "A bridge twisted like a ribbon.",
    "On November 7, 1940, the Tacoma Narrows Bridge, nicknamed Galloping Gertie, came crashing down into Puget Sound.",
    "It had only opened in July, just four months earlier.",
    "But people had already noticed something strange: the bridge swayed in the wind.",
    "Then came the bigger warning.",
    "Winds reached 40 miles per hour, and the roadway started twisting violently.",
    "Some blamed weak construction, but that didn't explain the strange twisting.",
    "Others blamed the wind alone, but ordinary wind pressure couldn't explain why the movement kept growing.",
    "Here's the most likely answer: aeroelastic flutter.",
    "The wind and bridge fed off each other's movement until the twisting tore the structure apart.",
    "Nobody died, but a dog named Tubby did.",
    "That ribbon-like bridge? It wasn't magic. It was physics.",
    "What do you think happened?",
]

def script_words(text):
    return [w for w in text.replace("\u2014", " \u2014 ").split() if w != "\u2014"]

def norm(s):
    return re.sub(r"[^a-z0-9']", "", s.lower())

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
    el_words = json.load(open(WORDS_JSON))
    expected = [script_words(t) for t in SCRIPT]
    assert sum(len(s) for s in expected) == len(el_words), \
        f"script words {sum(len(s) for s in expected)} != elevenlabs {len(el_words)}"
    aligned, sb, off = [], [], 0
    for si, sw in enumerate(expected):
        n = len(sw)
        take = el_words[off:off + n]
        off += n
        for w, tw in zip(sw, take):
            assert norm(w) == norm(tw["text"]) or norm(w).startswith(norm(tw["text"])) or norm(tw["text"]).startswith(norm(w)), \
                f"S{si+1}: script {w!r} != elevenlabs {tw['text']!r}"
            aligned.append({"word": w, "start": round(tw["start"], 3), "end": round(tw["end"], 3)})
        sb.append([round(take[0]["start"], 3), round(take[-1]["end"], 3)])
    chunks_out = []
    off = 0
    for si, sw in enumerate(expected):
        n = len(sw)
        take = aligned[off:off + n]
        off += n
        for ch in chunk_words([(w["word"], w["start"], w["end"]) for w in take]):
            chunks_out.append({"text": " ".join(w[0] for w in ch), "sentence": si + 1,
                               "startMs": int(round(ch[0][1] * 1000)),
                               "endMs": int(round(ch[-1][2] * 1000))})
    total_sec = round(aligned[-1]["end"], 3)
    out = {"totalSec": total_sec, "transcript": " ".join(w["word"] for w in aligned),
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
    print("FRAMES =", int(round((sb[-1][1] + 0.9) * 30)))

main()
