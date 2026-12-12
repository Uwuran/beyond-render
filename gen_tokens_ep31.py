#!/usr/bin/env python3
"""Build src/tokens-ep31.json chunks from the Kokoro wrapper's tokens.json.

The wrapper's alignedWords include the script's numbered-list artifacts:
'1.'..'13.' tokens + a leading '"' on each sentence's first word and a
trailing '"' on each sentence's last word; em-dashes are NOT tokens
(whisper skipped them). This script strips those artifacts so the
composition sees clean caption words, and adds the 2-4-word caption
chunks (same chunk_words logic as gen_tokens_ep29.py).
"""
import json, os

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(BASE, "public", "voice-ep31", "tokens.json")
OUT = os.path.join(BASE, "src", "tokens-ep31.json")

GLUE = {"the", "a", "an", "of", "to", "and", "or", "in", "on", "is", "it", "was", "by", "for", "from", "with"}

SCRIPT = [
    "On August 21, 1986, a lake in Cameroon killed 1,746 people while they slept.",
    "Lake Nyos looked peaceful — blue water in a volcanic crater.",
    "That night, a rumble like thunder rolled through the valley.",
    "By morning, the valley was silent — 1,746 people dead where they fell, no wounds, no struggle.",
    "Two years earlier, Lake Monoun killed 37 the same way.",
    "Some blamed a volcano. But no lava came, no ash fell.",
    "Scientists tested the lake — and found the killer at the bottom.",
    "For centuries, gas had dissolved in the deep water — fizz in a sealed bottle.",
    "That night, the lake turned over — 100,000 tonnes of gas burst out at once.",
    "The cloud slid down the valleys, smothering everything within 25 kilometres.",
    "A limnic eruption — a lake exploding from the inside.",
    "But what tipped the lake over — a landslide, a tremor, or nothing at all?",
    "That quiet lake? It wasn't cursed. It was physics. What do you think happened?",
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
    # expected wrapper tokenization: number token + quoted first/last word
    expected = []
    for i, text in enumerate(SCRIPT, 1):
        ws = script_words(text)
        toks = [f"{i}.", '"' + ws[0]] + ws[1:-1] + [ws[-1] + '"']
        expected.extend(toks)
    assert len(expected) == len(aligned), \
        f"expected tokens {len(expected)} != aligned {len(aligned)}"
    for k, (e, a) in enumerate(zip(expected, aligned)):
        assert e == a["word"], f"token {k}: expected {e!r} got {a['word']!r}"
    # strip artifacts -> clean words with timings
    clean = []
    off = 0
    for i, text in enumerate(SCRIPT, 1):
        ws = script_words(text)
        n = len(ws) + 1  # +1 for the number token
        take = aligned[off:off + n]
        off += n
        assert take[0]["word"] == f"{i}."
        body = take[1:]
        assert body[0]["word"].startswith('"') and body[-1]["word"].endswith('"')
        for j, w in enumerate(body):
            word = w["word"]
            if j == 0:
                word = word[1:]
            if j == len(body) - 1:
                word = word[:-1]
            clean.append({"word": word, "start": w["start"], "end": w["end"]})
    assert len(clean) == sum(len(script_words(t)) for t in SCRIPT), \
        f"clean words {len(clean)} != script words"
    assert [c["word"] for c in clean] == [w for t in SCRIPT for w in script_words(t)], \
        "clean word text mismatch vs script"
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
