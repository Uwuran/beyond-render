# Ep33 VO Report — Gemini Charon (2026-12-12)

- Voice: **Gemini Charon** (`Charon`), serving model **`gemini-3.1-flash-tts-preview` for all 14 sentences** — single model, no mixing (contrast Midas, where 3.1/3.8 mixed).
- **Fallback: NOT used.** Zero 429s, zero retries, zero failures across all 14 calls. Kokoro am_adam was never invoked.
- Duration: **70.27 s** total file; speech span 70.06 s (last word ends 70.06 s). **155 words, 132.7 wpm** over the speech span.
- **Over the ~60 s target by ~10 s.** Charon's natural pace averages ~133 wpm; the script's "~61 s at natural pace" estimate assumed ~155 wpm. No atempo was applied to force it faster (hard rule) — the video will be ~72 s (FRAMES 2156 @ 30 fps with the standard 1.8 s tail).
- Scripts: `~/workspace/beyond-render/gen_voice_ep33.py` (synthesis), `assemble_ep33.py` (concat + loudness), `transcribe_ep33.py` (whisper), `gen_tokens_ep33.py` (tokens). Log: `public/voice-ep33/charon-log.json`.
- Run note: the synthesis command exited 1 only because `tee` could not open its log file (directory race at startup) — not a synthesis failure. `charon-log.json` confirms 14/14.

## Processing — natural pace, light processing only

- **No atempo on any sentence. No clamp flags. Nothing hit 0.92 or 1.22.**
- Silence trim only (`silenceremove` −45 dB, leading + trailing) per sentence; 0.26 s silence gaps between sentences. Measured inter-sentence gaps in the final track: 0.40–0.68 s (inserted gap + natural pauses).
- `voice.wav`: loudnorm `I=-14:TP=-1.5:LRA=11:linear=true` (linear gain only, no dynamics). Single pass landed at −15.13 LUFS, so +1.13 dB linear makeup gain was added (same fix as Ep32) → **−13.99 LUFS, TP −0.34, LRA 3.80**. loudnorm upsampled the output to 192 kHz; resampled back to 48 kHz mono s16 (no loudness change).
- `voice-lim.wav`: **ONE alimiter stage only** (`limit=0.7079`, `level=false`) on voice.wav → **−14.95 LUFS, TP −2.98, LRA 3.20**. Use as mix input, like Ep30/Ep32.

## Per-sentence pace (raw trimmed duration; no atempo — hard rule)

| S | dur | wpm | model | verdict |
|---|-----|-----|-------|---------|
| 1 "In a medieval field…" | 6.13 s | 117.4 | 3.1-flash-tts-preview | slow — deliberate hook |
| 2 "Woolpit, Suffolk…" | 3.72 s | 113.0 | 3.1-flash-tts-preview | slow |
| 3 "A brother and sister…" | 5.05 s | 130.8 | 3.1-flash-tts-preview | ok |
| 4 "They were taken to Sir Richard de Calne's manor." | 2.68 s | 201.8 | 3.1-flash-tts-preview | FLAG (fastest; 9 words in 2.48 s of speech) |
| 5 "For days, they refused all food." | 2.79 s | 129.0 | 3.1-flash-tts-preview | ok |
| 6 "Then broad beans arrived…" | 3.68 s | 146.7 | 3.1-flash-tts-preview | ok |
| 7 "Beans were all they would eat." | 2.08 s | 173.2 | 3.1-flash-tts-preview | fast fragment |
| 8 "The boy was sickly…" | 4.87 s | 135.4 | 3.1-flash-tts-preview | ok |
| 9 "She learned to eat, and to speak…" | 5.57 s | 150.9 | 3.1-flash-tts-preview | ok |
| 10 "Then she spoke of home…" | 5.73 s | 157.1 | 3.1-flash-tts-preview | ok |
| 11 "Two medieval chroniclers wrote it down…" | 5.17 s | 116.1 | 3.1-flash-tts-preview | slow |
| 12 "Historians see another answer…" | 9.64 s | 112.1 | 3.1-flash-tts-preview | slowest (longest sentence, 18 words) |
| 13 "Food gave her color back…" | 5.47 s | 142.5 | 3.1-flash-tts-preview | ok |
| 14 "But why did they wander into that field?…" | 4.32 s | 194.4 | 3.1-flash-tts-preview | FLAG (fast closing question) |

Reading: the long narration sentences (S9, S10, S13) sit 143–157 wpm. The flags are the fast S4 + closing S14 and the slow S1/S2/S11/S12. Under the old recipe these would have hit the atempo clamp; none was applied. The take is usable as-is; the pace spread is a delivery characteristic, not a defect.

## Word-count correction — script header is wrong

The script file says "14 sentences, 164 words". The actual verbatim text is **14 sentences, 155 words** (12+7+11+9+6+9+6+11+14+15+10+18+13+14). Same class of error as Ep32's header ("14 sentences, 139 words" for a 16-sentence, 130-word script). All counts below use the true 155.

## Whisper word-count check — PASS, 155/155

faster-whisper `base` (venv, numpy-array workaround per Ep32 note) transcribed **156 tokens**; the extra token is Whisper splitting "Woolpit," into "wool"+"pit," — merged back into one aligned word spanning both. Positional alignment verified: **all 155 script words aligned, none dropped or added**. `words.json` (156 raw tokens) and `tokens-ep33.json` (155 aligned words) both in `public/voice-ep33/` / `src/`.

## Pronunciation — ASR-uncertain, needs a human listen

faster-whisper (base) transcribed these spots differently from the script. These are classic base-model ASR errors on proper nouns and are NOT evidence of a VO mispronunciation — but they cannot be ruled out from ASR alone:

- **S12 "turns" → heard "turned" (57.7–58.8 s)** — the one spot that could be a real delivery difference rather than an ASR artifact: "where iron deficiency *turned* skin green" vs script "turns". Listen before locking captions.
- **S2 "Woolpit" → heard "wool pit" (6.5–6.9 s)** — ASR split a proper noun; listen to confirm it is one word, "Woolpit", not "wool pit".
- "Suffolk" → "suffoc" (7.5–7.8 s); "de Calne's" → "Calney's" (17.4–18.0 s); "manor" → "manner" (17.4–18.2 s — homophone, almost certainly fine); "Newburgh" → "Newberg" (47.5–49.0 s); "Coggeshall" → "Cogashal" (49.0–49.9 s); "Fornham" → "Fornum" (52.9–54.0 s).
- Transcribed correctly: "chlorosis", "St Martin's Land", "St Martin", "Coggeshall" region aside. No re-take ordered — a re-take is a fresh Gemini call per sentence; ask Ricky first if a listen confirms a real mispronunciation.

## Tokens — `~/workspace/beyond-render/src/tokens-ep33.json`

Same keys as Ep32 (`totalSec`, `transcript`, `words`, `alignedWords`, `chunks`, `sentenceBounds`). 155 words, 14 sentenceBounds, **66 caption chunks, max 22 chars** ("independently Newburgh"). Chunk rule (new, fixes Ep32's wrapping weakness): max 2 words, a 3rd word only if the whole chunk is ≤16 chars, 1-word leftovers merged into a neighbour when the result stays ≤3 words and ≤20 chars. Chunk word counts are 1–3; the 1-word chunks are all clause breaks ("field,", "Woolpit,", "eat,", "skin.", "sickly.", "after.", "food.", "traps.").

## Files in `~/workspace/beyond-render/public/voice-ep33/`

- `voice.wav` — 48 kHz mono s16, 70.27 s, **−13.99 LUFS, TP −0.34, LRA 3.80**
- `voice-lim.wav` — ONE alimiter stage, 48 kHz mono s16, 70.27 s, **−14.95 LUFS, TP −2.98, LRA 3.20** — mix input
- `words.json` — 156 raw faster-whisper tokens {word, start, end}
- `voice-raw.wav` — pre-loudnorm concat (48 kHz mono s16)
- `sent_1.wav` … `sent_14.wav` — per-sentence Charon takes (48 kHz mono, silence-trimmed)
- `charon-log.json` — per-sentence serving model / duration / wpm
- `schedule.json` — sentence start times in the concatenated track
- `VO-REPORT.md` — this file
- Intermediates: `gap.wav`, `concat.txt`, `voice-16k.wav` (whisper input)
