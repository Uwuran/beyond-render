#!/usr/bin/env python3
"""Build src/tokens-ep33.json from faster-whisper base word timings.

Positional alignment to the verbatim 14-sentence script (155 words —
the script file's "164 words" header count is wrong; recount it:
12+7+11+9+6+9+6+11+14+15+10+18+13+14 = 155).

Whisper gave 156 tokens: it split "Woolpit," into "wool"+"pit," — those
two are MERGED back into one aligned word "Woolpit," spanning both.
All other diffs are ASR spelling variants only (suffoc/Suffolk,
Calney's/Calne's, manner/manor, Newberg/Newburgh, Cogashal/Coggeshall,
Fornum/Fornham, turned/turns, St./St) — fixed by construction, like Ep32.

Caption chunks are SHORT by design (Ep32's weakness was 3-long-word
chunks wrapping to two lines): max 2 words, a 3rd word only if the whole
chunk is <=16 chars, and 1-word leftovers merged into a neighbour when
the result stays <=3 words and <=20 chars.
"""
import json, os, re

BASE = os.path.dirname(os.path.abspath(__file__))
WORDS_JSON = os.path.join(BASE, "public", "voice-ep33-el", "words.json")
OUT = os.path.join(BASE, "src", "tokens-ep33.json")

SCRIPT = [
    "In a medieval field, harvesters found two children. Their skin was green.",
    "Woolpit, Suffolk \u2014 named for its wolf traps.",
    "A brother and sister. Strange clothes. A language no one knew.",
    "They were taken to Sir Richard de Calne's manor.",
    "For days, they refused all food.",
    "Then broad beans arrived \u2014 and they ate with joy.",
    "Beans were all they would eat.",
    "The boy was sickly. He died soon after. The girl survived.",
    "She learned to eat, and to speak \u2014 and the green slowly left her skin.",
    "Then she spoke of home: a land where the sun never shone \u2014 St Martin's Land.",
    "Two medieval chroniclers wrote it down, independently \u2014 Newburgh and Coggeshall.",
    "Historians see another answer: Fornham St Martin, two miles away \u2014 and chlorosis, where iron deficiency turns skin green.",
    "Food gave her color back. The green was never magic. It was starvation.",
    "But why did they wander into that field? What do you think they were?",
]

# (script word, whisper tokens it maps to) for known ASR variants
# (ElevenLabs Jay take 1: Wolpet/Woolpit, Decalne's = de+Calne's merged,
# Kogershawl/Coggeshall; Fornum/Newberg/manner as in the Charon take)
VARIANTS = {
    "woolpit": ("wolpet",),
    "suffolk": ("suffoc",),
    "calne's": ("calney's",),
    "manor": ("manner",),
    "newburgh": ("newberg",),
    "coggeshall": ("cogashal", "kogershawl"),
    "fornham": ("fornum",),
    "turns": ("turned",),
}

def script_words(text):
    return [w for w in text.replace("\u2014", " \u2014 ").split() if w != "\u2014"]

def norm(s):
    return re.sub(r"[^a-z0-9']", "", s.lower())

def chunk_words(words):
    """words: list of (text, start, end). Max 2 words; 3rd only if <=16 chars."""
    PUNCT = (".", ",", "?", "!", ":")
    chunks, i, n = [], 0, len(words)
    while i < n:
        cur = [words[i]]
        i += 1
        if i < n and not cur[-1][0].endswith(PUNCT):
            cur.append(words[i])
            i += 1
        if (i < n and len(cur) == 2 and not cur[-1][0].endswith(PUNCT)
                and len(" ".join(w[0] for w in cur) + " " + words[i][0]) <= 16):
            cur.append(words[i])
            i += 1
        chunks.append(cur)
    # merge 1-word leftovers into a neighbour when it stays short
    out = []
    for ch in chunks:
        if len(ch) == 1 and out:
            merged = out[-1] + ch
            if len(merged) <= 3 and len(" ".join(w[0] for w in merged)) <= 20:
                out[-1] = merged
                continue
        out.append(ch)
    # any remaining leading 1-word chunk merges forward
    fixed = []
    for j, ch in enumerate(out):
        if len(ch) == 1 and j + 1 < len(out):
            merged = ch + out[j + 1]
            if len(merged) <= 3 and len(" ".join(w[0] for w in merged)) <= 20:
                fixed.append(merged)
                out[j + 1] = None
                continue
        if ch is not None:
            fixed.append(ch)
    return [c for c in fixed if c]

def main():
    timed = json.load(open(WORDS_JSON))
    expected = [script_words(t) for t in SCRIPT]
    total = sum(len(s) for s in expected)
    print(f"script words: {total}  whisper tokens: {len(timed)}")
    # positional alignment with the Woolpit merge (Charon) and the
    # de+Calne's merge (ElevenLabs: one token "Decalne's" for two words —
    # both script words share the token span; chunk timing is unaffected)
    flat_exp = [w for s in expected for w in s]
    aligned, ti = [], 0
    i = 0
    while i < len(flat_exp):
        sw = flat_exp[i]
        if (norm(sw) == "de" and i + 1 < len(flat_exp)
                and norm(flat_exp[i + 1]) == "calne's"
                and norm(timed[ti]["word"]) == "decalne's"):
            aligned.append({"word": sw, "start": round(timed[ti]["start"], 3),
                            "end": round(timed[ti]["end"], 3)})
            aligned.append({"word": flat_exp[i + 1], "start": round(timed[ti]["start"], 3),
                            "end": round(timed[ti]["end"], 3)})
            ti += 1
            i += 2
            continue
        if norm(sw) == "woolpit" and norm(timed[ti]["word"]) == "wool":
            assert norm(timed[ti + 1]["word"]) == "pit", timed[ti + 1]
            aligned.append({"word": sw, "start": round(timed[ti]["start"], 3),
                            "end": round(timed[ti + 1]["end"], 3)})
            ti += 2
            i += 1
            continue
        tw = timed[ti]
        ok = norm(sw) == norm(tw["word"]) or norm(tw["word"]) in VARIANTS.get(norm(sw), ())
        assert ok, f"pos {ti}: script {sw!r} vs whisper {tw['word']!r}"
        aligned.append({"word": sw, "start": round(tw["start"], 3),
                        "end": round(tw["end"], 3)})
        ti += 1
        i += 1
    assert ti == len(timed), f"consumed {ti} of {len(timed)} whisper tokens"
    assert len(aligned) == total == 155
    sb, off = [], 0
    for sw in expected:
        take = aligned[off:off + len(sw)]
        off += len(sw)
        sb.append([round(take[0]["start"], 3), round(take[-1]["end"], 3)])
    chunks_out, off = [], 0
    for si, sw in enumerate(expected):
        take = aligned[off:off + len(sw)]
        off += len(sw)
        for ch in chunk_words([(w["word"], w["start"], w["end"]) for w in take]):
            chunks_out.append({"text": " ".join(w[0] for w in ch), "sentence": si + 1,
                               "startMs": int(round(ch[0][1] * 1000)),
                               "endMs": int(round(ch[-1][2] * 1000))})
    total_sec = round(aligned[-1]["end"], 3)
    out = {"totalSec": total_sec, "transcript": " ".join(w["word"] for w in aligned),
           "words": aligned, "alignedWords": aligned,
           "chunks": chunks_out, "sentenceBounds": sb}
    json.dump(out, open(OUT, "w"), indent=1)
    print(f"words: {len(aligned)} chunks: {len(chunks_out)} max_chunk_chars: "
          f"{max(len(c['text']) for c in chunks_out)} -> {OUT}")
    for c in chunks_out:
        print(f"  S{c['sentence']:>2} {c['startMs']/1000:6.2f}-{c['endMs']/1000:6.2f}  {c['text']!r}")
    print("sentenceBounds:")
    for i, (a, b) in enumerate(sb, 1):
        print(f"  S{i}: {a:.2f}-{b:.2f} ({b-a:.2f}s)")
    print("gaps:", [round(sb[i+1][0] - sb[i][1], 2) for i in range(len(sb)-1)])
    print("FRAMES =", int(round((sb[-1][1] + 1.8) * 30)))

main()
