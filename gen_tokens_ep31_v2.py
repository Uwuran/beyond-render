#!/usr/bin/env python3
"""Build src/tokens-ep31v2.json from the Kokoro wrapper's tokens.json (v2).

v2 sentences came from a plain sentences file (no numbered-list artifacts),
so the wrapper's alignedWords are expected to be CLEAN words already. This
script tolerates both shapes: it strips leading 'N.' tokens and surrounding
double-quotes IF present (v1 shape), otherwise passes words through, then
asserts the cleaned word sequence equals the v2 script word-for-word.
Adds 2-4-word caption chunks (same chunk_words logic as gen_tokens_ep31.py).

Note: v2 subtitles are STATIC per cue (Visual Investigation), not kinetic
word-by-word — but the composition still needs word timings for the T+
stopwatch anchors and the freeze timing, so alignedWords are kept.
"""
import json, os

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(BASE, "public", "voice-ep31v2", "tokens.json")
OUT = os.path.join(BASE, "src", "tokens-ep31v2.json")

GLUE = {"the", "a", "an", "of", "to", "and", "or", "in", "on", "is", "it", "was", "by", "for", "from", "with"}

SCRIPT = [
    "On August 22, 1986, this photograph was taken at Lake Nyos, in Cameroon.",
    "The water had turned red. 1,746 people were dead.",
    "They died in their sleep. No wounds. No struggle.",
    "Twelve hours earlier, the lake looked peaceful.",
    "Witnesses heard a rumble, like thunder — then nothing.",
    "Two years before, Lake Monoun killed 37 people the same way.",
    "Scientists tested the water. Only one gas was in it: carbon dioxide.",
    "For centuries, gas had dissolved in the deep water, held down by pressure.",
    "That night, the lake turned over. The gas burst out — 100,000 tonnes at once.",
    "The cloud slid down the valleys. Everything within 25 kilometres stopped breathing.",
    "A limnic eruption. A lake exploding from the inside.",
    "What tipped it over — a landslide, a tremor, or nothing at all — is still unknown.",
    "Known, and unknown — on one map. What do you think happened?",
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
    # Strip v1-style artifacts if present (number tokens + quotes).
    words = []
    for a in aligned:
        w = a["word"]
        if w.endswith(".") and w[:-1].isdigit():
            continue  # '1.' .. '13.' number tokens
        if len(words) == 0 or True:
            words.append({"word": w.strip('"'), "start": a["start"], "end": a["end"]})
    # The strip above also strips quotes mid-word in the pathological case;
    # re-assert against the script (quotes only ever wrapped sentence edges).
    expect = [w for t in SCRIPT for w in script_words(t)]
    got = [c["word"] for c in words]
    assert len(got) == len(expect), f"words {len(got)} != script {len(expect)}"
    for k, (e, g) in enumerate(zip(expect, got)):
        assert e == g, f"word {k}: expected {e!r} got {g!r}"
    clean = words
    chunks_out = []
    off = 0
    for si, text in enumerate(SCRIPT):
        sw = script_words(text)
        n = len(sw)
        take = clean[off:off + n]
        off += n
        for ch in chunk_words([(w["word"], w["start"], w["end"]) for w in take]):
            chunks_out.append({"text": " ".join(w[0] for w in ch), "sentence": si + 1,
                               "startMs": int(round(ch[0][1] * 1000)),
                               "endMs": int(round(ch[-1][2] * 1000))})
    out = {"totalSec": src["totalSec"], "transcript": " ".join(w["word"] for w in clean),
           "words": clean, "alignedWords": clean,
           "chunks": chunks_out, "sentenceBounds": sb}
    json.dump(out, open(OUT, "w"), indent=1)
    print(f"clean words: {len(clean)} | chunks: {len(chunks_out)} -> {OUT}")
    for c in chunks_out:
        print(f"  S{c['sentence']:>2} {c['startMs']/1000:6.2f}-{c['endMs']/1000:6.2f}  {c['text']}")
    print("sentenceBounds:")
    for i, (a, b) in enumerate(sb, 1):
        print(f"  S{i}: {a:.2f}-{b:.2f} ({b-a:.2f}s)")
    print("gaps:", [round(sb[i+1][0] - sb[i][1], 2) for i in range(len(sb)-1)])
    print(f"FRAMES = round(({sb[-1][1]:.2f} + 1.8) * 30) = {round((sb[-1][1] + 1.8) * 30)}")

main()
