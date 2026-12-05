import json, subprocess, os, sys, re, difflib

BASE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(BASE, "public", "voice-ep17", "voice.wav")
OUT = os.path.join(BASE, "src", "tokens-ep17.json")

SCRIPT = [
    "What do you draw in the Nazca Desert when no one on Earth can see it?",
    "A monkey a hundred and ten metres long, scratched in Peruvian sand two thousand years ago.",
    "Clue one: readable only from five hundred metres up.",
    "From the ground, just pale paths in the dust.",
    "Clue two: drawn by hand two thousand years ago \u2014 no planes, no aerial view.",
    "Thirteen hundred kilometres of lines, all cleared by hand.",
    "Clue three: the biggest is three hundred and seventy metres long \u2014 one unbroken line.",
    "One line, no breaks \u2014 never seeing the whole picture.",
    "The trick: lift dark pebbles \u2014 ten centimetres down, pale earth shows.",
    "Beside the monkey, you shrink to a speck.",
    "This wasn't a runway. This was a prayer, written on the ground.",
    "Some say aliens. Archaeologists found no evidence.",
    "Best guess: water rituals \u2014 prayer for rain, or a message for the sky, drawn for eyes never on Earth?",
]
GLUE = {"the", "a", "an", "of", "to", "and", "or", "in", "on", "is", "it", "was", "by", "for", "from", "with"}

# Whisper normalises spelled-out numbers to digits ("a hundred and ten"
# -> "110") and US spellings ("metres" -> "meters"), so a naive
# sequential word alignment drifts and collapses the 2 s pause gaps
# (first attempt: gaps measured 0.02/0.0/0.0). Align on a NORMALISED
# stream instead, with difflib opcodes, and split a merged digit token's
# span across its script words by character length.
NUM_PHRASES = [
    ("three hundred and seventy", "370"),
    ("a hundred and ten", "110"),
    ("thirteen hundred", "1300"),
    ("five hundred", "500"),
    ("two thousand", "2000"),
]
NUM_WORDS = {"one": "1", "two": "2", "three": "3", "ten": "10"}
SPELL = {"metres": "meters", "kilometres": "kilometers", "centimetres": "centimeters"}


def clean(s):
    return re.sub(r"[^a-z0-9']", "", s.lower())


def script_words(text):
    return [w for w in text.replace("\u2014", " \u2014 ").split() if w != "\u2014"]


def norm_entries(words):
    """Collapse number phrases; each entry: (norm_token, [script-word idx])."""
    entries, i = [], 0
    low = [clean(w) for w in words]
    while i < len(words):
        matched = False
        for phrase, digit in NUM_PHRASES:
            pw = phrase.split()
            if low[i:i + len(pw)] == pw:
                entries.append((digit, list(range(i, i + len(pw)))))
                i += len(pw)
                matched = True
                break
        if matched:
            continue
        w = low[i]
        if w in NUM_WORDS:
            entries.append((NUM_WORDS[w], [i]))
        elif w in SPELL:
            entries.append((SPELL[w], [i]))
        else:
            entries.append((w, [i]))
        i += 1
    return entries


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


def split_span(timed, idxs, start, end):
    """Split [start,end] across script words idxs by character length."""
    total = sum(len(timed[i][0]) for i in idxs) or 1
    cursor = start
    for k, i in enumerate(idxs):
        if k == len(idxs) - 1:
            timed[i] = (timed[i][0], round(cursor, 3), round(end, 3))
        else:
            dur = (end - start) * (len(timed[i][0]) / total)
            timed[i] = (timed[i][0], round(cursor, 3), round(cursor + dur, 3))
            cursor += dur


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
    all_words = [w for sw in expected for w in sw]
    print(f"script words: {len(all_words)}")
    entries = norm_entries(all_words)
    norm_seq = [e[0] for e in entries]
    wh_seq = [clean(w["word"].replace(",", "")) for w in words]
    sm = difflib.SequenceMatcher(None, norm_seq, wh_seq, autojunk=False)
    print("normalised diff ratio:", round(sm.ratio(), 4))
    for op, a0, a1, b0, b1 in sm.get_opcodes():
        if op != "equal":
            print(f"  {op}: norm {norm_seq[a0:a1]} <-> whisper {wh_seq[b0:b1]}")
    timed = [(w, 0.0, 0.0) for w in all_words]
    for op, a0, a1, b0, b1 in sm.get_opcodes():
        if op == "equal":
            for k in range(a1 - a0):
                split_span(timed, entries[a0 + k][1], words[b0 + k]["start"], words[b0 + k]["end"])
        elif op == "replace":
            n_span = (words[b0]["start"], words[b1 - 1]["end"]) if b1 > b0 else (0.0, 0.0)
            idxs = [i for e in entries[a0:a1] for i in e[1]]
            if n_span != (0.0, 0.0):
                split_span(timed, idxs, n_span[0], n_span[1])
        elif op == "delete":
            pass  # filled from neighbours below
        # insert: extra whisper words are skipped
    # fill un-timed words (deletes) from neighbours
    for i, (w, s, e) in enumerate(timed):
        if e <= s:
            prev_end = timed[i - 1][2] if i > 0 else 0.0
            nxt_start = next((timed[j][1] for j in range(i + 1, len(timed)) if timed[j][2] > timed[j][1]), prev_end + 0.2)
            timed[i] = (w, round(prev_end, 3), round(max(prev_end + 0.15, min(nxt_start, prev_end + 0.3)), 3))
    # zero-duration guard (whisper emitted e.g. 'archaeologists' 60.00-60.00)
    for i, (w, s, e) in enumerate(timed):
        if e <= s:
            timed[i] = (w, s, round(s + 0.15, 3))
    chunks_out = []
    sent_bounds = []
    off = 0
    for si, sw in enumerate(expected):
        n = len(sw)
        take = timed[off:off + n]
        off += n
        for ch in chunk_words(take):
            chunks_out.append({"text": " ".join(w[0] for w in ch), "sentence": si + 1,
                               "startMs": int(round(ch[0][1] * 1000)),
                               "endMs": int(round(ch[-1][2] * 1000))})
        sent_bounds.append([take[0][1], take[-1][2]])
    with open(OUT, "w") as f:
        json.dump({"totalSec": round(info.duration, 3), "transcript": " ".join(transcript),
                   "words": words, "alignedWords": [{"word": w, "start": s, "end": e} for (w, s, e) in timed],
                   "chunks": chunks_out, "sentenceBounds": sent_bounds}, f, indent=1)
    print("sentenceBounds:")
    for i, (a, b) in enumerate(sent_bounds, 1):
        print(f"  S{i}: {a:.2f}–{b:.2f} ({b-a:.2f}s)")
    print("gaps after S3/S5/S7:",
          round(sent_bounds[3][0] - sent_bounds[2][1], 2),
          round(sent_bounds[5][0] - sent_bounds[4][1], 2),
          round(sent_bounds[7][0] - sent_bounds[6][1], 2))
    for w in words:
        print(f'{w["start"]:6.2f}-{w["end"]:6.2f} {w["word"]}')
    print(f"tokens: {len(chunks_out)} chunks -> {OUT}")


main()
