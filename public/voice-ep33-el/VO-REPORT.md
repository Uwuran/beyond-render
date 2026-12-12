# Ep33 VO Report — ElevenLabs Jay, take 1 (2026-12-12)

- Voice: "Jay - Warm Ads and Storytelling" (`IcGWfsv24ofPmXy6yhQ6`), model `eleven_v4`
- Flow `coRncvD2mXsdz3jkjfdx`, session `pjlb4hR9RTOWLwyVgxNM`, generation `FZ5vxrE38vCr4OL2G0aA`, node `3qxBiTW6lmEPA13iSr8g`
- Ordered by Ricky 2026-12-12 ~18:52 WITA ("Pakai elevenlabs"), overriding the earlier Charon decision. The Charon take (70.27 s, 14 sentence files, `public/voice-ep33/`) is superseded but kept on disk for the record; it was never rendered into a final video (Charon render run 3 cancelled).
- Credits: estimated 896, actually spent **896** (1 take, 896 characters = 896 credits, 1 credit/char). December running total: Ep30 3,384 + Ep32 803 + Ep33 896 = **5,083 of 10,000** Free-plan credits (4,917 remaining). Balance checked before generating: 10,000 − 4,187 used = 5,813 available vs 896 estimated — sufficient.
- Duration: **61.04 s** (raw mp3 994,775 B, mono 44.1 kHz). **155/155 words** transcribed by faster-whisper base, none dropped or added (154 raw tokens: Whisper merged "de Calne's" into one token "Decalne's"; alignment splits the span back to both words — see `gen_tokens_ep33_el.py`).
- Files in `~/workspace/beyond-render/public/voice-ep33-el/`:
  - `voice-raw.mp3` — ElevenLabs download (signed content URL)
  - `voice.wav` — 48 kHz mono, **−14.00 LUFS**, TP −0.12, LRA 2.90 (loudnorm single pass landed −15.37, +1.37 dB linear makeup; same pattern as Ep32)
  - `voice-lim.wav` — ONE alimiter stage (`limit=0.7079`, level=false) on voice.wav: −14.84 LUFS, TP −1.80, LRA 2.80 — mix input
  - `words.json` — 154 words {word, start, end} from faster-whisper base
- **NO atempo applied** (hard rule, as Ep32). Overall pace **153.2 wpm** over the 60.70 s speech span — right on target.

## Per-sentence pace (pause-inclusive wpm; no atempo applied)

| S | wpm | verdict |
|---|-----|---------|
| 1 "In a medieval field…" | 151.3 | ok |
| 2 "Woolpit, Suffolk…" | 148.9 | ok |
| 3 "A brother and sister…" | 152.8 | ok |
| 4 "They were taken to Sir Richard de Calne's manor." | 259.6 | FLAG (fast — 9 words in 2.08 s) |
| 5 "For days, they refused all food." | 189.5 | FLAG (fast) |
| 6 "Then broad beans arrived…" | 201.5 | FLAG (fast) |
| 7 "Beans were all they would eat." | 300.0 | FLAG (fastest — 6 words in 1.20 s) |
| 8 "The boy was sickly…" | 162.6 | ok |
| 9 "She learned to eat, and to speak…" | 222.2 | FLAG (fast) |
| 10 "Then she spoke of home…" | 190.7 | FLAG (fast) |
| 11 "Two medieval chroniclers wrote it down…" | 135.1 | ok |
| 12 "Historians see another answer…" | 139.9 | ok |
| 13 "Food gave her color back…" | 178.1 | ok |
| 14 "But why did they wander into that field?…" | 238.6 | FLAG (fast closing) |

Reading: the long narration sentences (S1–S3, S8, S11–S12) sit 135–163 wpm — on target. Jay rushes the short sentences (S4–S7, S9–S10, S14), same delivery pattern as Ep32 (S6 211 wpm, closing 205/184 wpm). Under the old recipe these would have hit the atempo clamp; none was applied — the fast stretches are delivery choices, not defects. A re-take would cost another ~896 credits; Ricky's call if a listen finds a real problem.

## Pronunciation — ASR-uncertain, needs a human listen

faster-whisper (base) transcribed these spots differently from the script: "Woolpit" → "Wolpet", "de Calne's" → "Decalne's", "manor" → "manner" (homophone, almost certainly fine), "Newburgh" → "Newberg", "Coggeshall" → "Kogershawl", "Fornham" → "Fornum". These are classic base-model ASR errors on proper nouns and are NOT evidence of mispronunciation — but they cannot be ruled out from ASR alone. "Chlorosis" transcribed correctly; "turns" transcribed correctly (Charon take heard "turned"). Recommend a human listen to 5.7–8.5 s (Woolpit/Suffolk), 14.3–16.4 s (de Calne/manor), 37.6–38.3 s (St Martin's), 42.3–43.6 s (Newburgh/Coggeshall), 46.1–47.0 s (Fornham St Martin) before locking.

## Plan-tier blocker (unchanged)

Free-plan ElevenLabs audio has no commercial use; Ricky's plan tier is unverified. **Ep33 must NOT be uploaded until the tier is resolved** — same blocker as Ep30/Ep32. Deliver for verdict only.
