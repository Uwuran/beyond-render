#!/usr/bin/env python3
"""Build src/tokens-airplane.json from faster-whisper word timings on the
trimmed Kokoro VO (voice-trimmed.wav cut at 103.00s to drop the final
UI-artifact sentence 'Open Tune below and fly it yourself.').

7 clips = 7 scenes. sentenceBounds here are CLIP bounds (one per scene).
Chunks use the same chunk_words logic as gen_tokens_ep29/30.py.
"""
import json, os, re, subprocess

BASE = os.path.dirname(os.path.abspath(__file__))
VR = os.path.join(BASE, "public", "voice-airplane")
W = json.load(open("/home/hatch/workspace/demo-visualize-airplane/rebuild-work/whisper-trim-words.json"))["words"]
# drop last 7 whisper words: Open tune below and fly it yourself.
W = W[:-7]
assert W[-1]["word"].rstrip(".").lower() == "weight", W[-1]
CUT = 103.00

SCRIPT = [
 "A 79-tonne airliner hangs in thin air at 35,000 feet, and nothing visible holds it up. Four forces share the job in balance \u2014 lift all but equals weight, thrust equals drag \u2014 and this wing section is where the first half of that deal is made.",
 "Cut the wing open and you find an airfoil: curved on top, nearly flat below. Air racing over the top speeds up and its pressure drops, while slower air below pushes up \u2014 the wing is a lever that bends a river of air downward.",
 "One equation runs every airplane ever built: lift equals half the air density, times speed squared, times wing area, times a lift coefficient. Double the speed and lift quadruples \u2014 that square is why takeoff speed matters so much.",
 "Tilt the wing and the lift coefficient climbs about a tenth for every degree of angle of attack. At fourteen degrees this wing makes twice the lift it made at six \u2014 same speed, same wing, just a steeper bite of air.",
 "Past about sixteen degrees the air can no longer follow the curve. It breaks away from the top of the wing, lift collapses and drag surges \u2014 the wing stalls. It is never about speed; it is always about the angle.",
 "Landing is the hard part: too slow and the wing stalls. Switch to Landing below and watch the trailing edge fold down \u2014 flaps add camber, the maximum lift coefficient jumps from 1.8 to 2.8, and the stall speed falls to about 107 knots. That is why a 737 crosses the threshold at 135 to 140.",
 "At 145 knots, with takeoff flaps set, the pilot rotates and the wing finally lifts 79 tonnes off the runway. Hours later, at 35,000 feet, the same wing cruises at Mach 0.78 \u2014 thin air, high speed, lift all but equal to weight.",
]
# task's verbatim text uses plain hyphens; em-dash in SCRIPT above is only a
# separator — strip it as a standalone token in script_words.
def script_words(text):
    return [w for w in text.replace("\u2014", " \u2014 ").split() if w != "\u2014"]
def norm(s):
    return re.sub(r"[^a-z0-9']", "", s.lower())

GLUE = {"the", "a", "an", "of", "to", "and", "or", "in", "on", "is", "it", "was", "by", "for", "from", "with"}
def chunk_words(words):
    chunks, cur = [], []
    for w in words:
        cur.append(w)
        if len(cur) >= 3 or w[0].endswith((".", ",", "?", "!")):
            if len(cur) >= 2:
                chunks.append(cur); cur = []
    if cur:
        if len(cur) == 1 and chunks: chunks[-1].extend(cur)
        elif cur: chunks.append(cur)
    for i, ch in enumerate(chunks):
        while len(ch) > 2 and ch[-1][0].lower().strip(".,?!'\"") in GLUE and i + 1 < len(chunks):
            chunks[i + 1].insert(0, ch.pop())
    return chunks

expected = [script_words(t) for t in SCRIPT]
print("expected words per clip:", [len(s) for s in expected], "total", sum(len(s) for s in expected))
print("whisper words:", len(W))

# --- flexible alignment: difflib opcodes on normalized streams, then
# per-block repair (splits/merges/fuzzy drops like "79-ton" for "79-tonne").
import difflib
flat_script = [w for sw in expected for w in sw]
clip_of = [ci for ci, sw in enumerate(expected) for _ in sw]
WORDNUM = {"fourteen": "14", "sixteen": "16", "six": "6"}
sn = [WORDNUM.get(norm(w), norm(w)) for w in flat_script]
SYN = {"tons": "tonnes", "ton": "tonne"}
def wnorm(w):
    return SYN.get(norm(w), norm(w))
wn = [wnorm(w["word"]) for w in W]
aligned = [None] * len(flat_script)
sm = difflib.SequenceMatcher(a=sn, b=wn, autojunk=False)
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == "equal":
        for k in range(i2 - i1):
            aligned[i1 + k] = {"word": flat_script[i1 + k],
                "start": round(float(W[j1 + k]["start"]), 3),
                "end": round(float(W[j1 + k]["end"]), 3)}
    elif tag in ("replace", "delete", "insert"):
        # repair within the block with the accumulator
        si, sj = i1, j1
        while si < i2:
            target = sn[si]
            acc, t0, t1 = "", None, None
            while sj < j2 and acc != target:
                if acc and target.startswith(acc) and len(target) - len(acc) <= 2:
                    nxt = wn[sj] if sj < j2 else ""
                    if not target.startswith(acc + nxt):
                        print(f"  [fuzzy] clip{clip_of[si]+1} {flat_script[si]!r} <- whisper {acc!r}")
                        break
                if t0 is None: t0 = float(W[sj]["start"])
                acc += wn[sj]; t1 = float(W[sj]["end"]); sj += 1
                if len(acc) > len(target) + 2 and not target.startswith(acc):
                    break
            import difflib as _dl
            near = acc and _dl.SequenceMatcher(None, acc, target).ratio() >= 0.8
            if near and acc != target:
                print(f"  [fuzzy] clip{clip_of[si]+1} {flat_script[si]!r} <- whisper {acc!r}")
            if acc == target or near or (target.startswith(acc) and len(target) - len(acc) <= 2 and acc):
                aligned[si] = {"word": flat_script[si], "start": round(t0, 3), "end": round(t1, 3)}
            else:
                # script word whisper dropped: zero-width at next known time
                tref = float(W[sj]["start"]) if sj < len(W) else (float(W[-1]["end"]))
                aligned[si] = {"word": flat_script[si], "start": round(tref, 3), "end": round(tref, 3)}
                print(f"  [dropped] clip{clip_of[si]+1} {flat_script[si]!r} @ {tref:.2f}s (zero-width)")
            si += 1
        # leftover whisper tokens in the block are extras (e.g. "and" for "in") — ignored
assert all(a is not None for a in aligned), "unfilled alignment slots"
sb = []
for ci, sw in enumerate(expected):
    take = aligned[sum(len(s) for s in expected[:ci]): sum(len(s) for s in expected[:ci+1])]
    sb.append([take[0]["start"], take[-1]["end"]])
print("aligned:", len(aligned), "of", len(W), "whisper words")
print("clip bounds:")
for i,(a,b) in enumerate(sb,1): print(f"  clip{i}: {a:.2f}-{b:.2f} ({b-a:.2f}s)")
print("gaps between clips:", [round(sb[i+1][0]-sb[i][1],2) for i in range(6)])

chunks_out, off = [], 0
for ci, sw in enumerate(expected):
    take = aligned[off:off+len(sw)]; off += len(sw)
    for ch in chunk_words([(w["word"], w["start"], w["end"]) for w in take]):
        chunks_out.append({"text": " ".join(w[0] for w in ch), "sentence": ci+1,
                           "startMs": int(round(ch[0][1]*1000)), "endMs": int(round(ch[-1][2]*1000))})
total_sec = round(aligned[-1]["end"],3)
out = {"totalSec": total_sec, "transcript": " ".join(w["word"] for w in aligned),
       "words": aligned, "alignedWords": aligned, "chunks": chunks_out,
       "sentenceBounds": sb, "clipBounds": sb, "cutAt": CUT,
       "cutSentence": "Open Tune below and fly it yourself."}
json.dump(out, open(os.path.join(BASE,"src","tokens-airplane.json"),"w"), indent=1)
print(f"chunks: {len(chunks_out)}  totalSec(last word end)={total_sec}")
print("FRAMES (last word + 1.5s tail) =", int(round((total_sec+1.5)*30)))
for c in chunks_out: print(f"  S{c['sentence']} {c['startMs']/1000:6.2f}-{c['endMs']/1000:6.2f}  {c['text']}")
