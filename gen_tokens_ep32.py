#!/usr/bin/env python3
"""Build src/tokens-ep32.json from the ElevenLabs Jay take-1 word timings.

words.json (faster-whisper base, 130 words) is aligned POSITIONALLY to the
verbatim ChatGPT script (16 sentences, 130 words — the script file's
"14 sentences, 139 words" count was wrong: "A portal to hell? / No
evidence." and "A secret weapon? / No proof." are two sentences each).
Positional mapping also fixes ASR spellings by construction: "meters" ->
"metres", "Kharakum" -> "Karakum", "Corunus" -> "Kourounis", "here" ->
"year" (S14). Caption chunks use the same chunk_words logic as Ep30.
"""
import json, os, re

BASE = os.path.dirname(os.path.abspath(__file__))
WORDS_JSON = os.path.join(BASE, "public", "voice-ep32", "words.json")
OUT = os.path.join(BASE, "src", "tokens-ep32.json")

GLUE = {"the", "a", "an", "of", "to", "and", "or", "in", "on", "is", "it", "was", "by", "for", "from", "with"}

SCRIPT = [
    "A crater burning for decades.",
    "Deep in Turkmenistan's Karakum Desert, a giant hole glows like an open furnace.",
    "It's 69 metres wide and 30 metres deep.",
    "In 1971, Soviet geologists drilling for natural gas caused the ground to collapse.",
    "A massive underground pocket was exposed.",
    "They set the escaping gas on fire, expecting it to burn out in weeks.",
    "But more than 50 years later, it's still burning.",
    "A portal to hell?",
    "No evidence.",
    "A secret weapon?",
    "No proof.",
    "The real explanation is methane leaking from an underground reservoir, continuously feeding the flames.",
    "But in 2013, explorer George Kourounis discovered something strange: microbes living at the bottom.",
    "Even the crater's exact collapse year remains disputed.",
    "What do you think happened?",
    "Because somewhere in the desert, that crater is still burning.",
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
    timed = json.load(open(WORDS_JSON))
    expected = [script_words(t) for t in SCRIPT]
    total = sum(len(s) for s in expected)
    assert total == len(timed), f"script words {total} != timed {len(timed)}"
    # sanity: most positions must match on normalized form (ASR variants
    # differ only on: meters/metres, Kharakum/Karakum, Corunus/Kourounis,
    # here/year, Explorer/explorer)
    mism = [(i, expected[i // 1] if False else None) for i in range(0)]
    flat_exp = [w for s in expected for w in s]
    bad = []
    for i, (sw, tw) in enumerate(zip(flat_exp, timed)):
        if norm(sw) != norm(tw["word"]) and not (
            norm(sw) in ("metres", "karakum", "kourounis", "year", "explorer")
            and norm(tw["word"]) in ("meters", "kharakum", "corunus", "here", "explorer")
        ):
            bad.append((i, sw, tw["word"]))
    assert not bad, f"alignment mismatches: {bad[:10]}"
    aligned, sb, off = [], [], 0
    for si, sw in enumerate(expected):
        n = len(sw)
        take = timed[off:off + n]
        off += n
        for w, tw in zip(sw, take):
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
    print(f"words: {len(aligned)} chunks: {len(chunks_out)} -> {OUT}")
    for c in chunks_out:
        print(f"  S{c['sentence']:>2} {c['startMs']/1000:6.2f}-{c['endMs']/1000:6.2f}  {c['text']}")
    print("sentenceBounds:")
    for i, (a, b) in enumerate(sb, 1):
        print(f"  S{i}: {a:.2f}-{b:.2f} ({b-a:.2f}s)")
    print("gaps:", [round(sb[i+1][0] - sb[i][1], 2) for i in range(len(sb)-1)])
    print("FRAMES =", int(round((sb[-1][1] + 1.8) * 30)))

main()
