# Ep32 VO Report — ElevenLabs Jay, take 1 (2026-12-12)

- Voice: "Jay - Warm Ads and Storytelling" (`IcGWfsv24ofPmXy6yhQ6`), model `eleven_v4`
- Flow `VIhDWzdGEdr0VrRRaP7Q`, session `sZNroNa8e0gPSHJBw2hi`, generation `LRDZey2l3DS2Usiz5LeV`
- Credits: estimated 803, actually spent 803 (1 take). December running total: Ep30 3,384 + Ep32 803 = 4,187 of 10,000 Free-plan credits.
- Duration: 52.72 s (raw mp3 861,864 B, mono 44.1 kHz). Real speech confirmed: raw −19.44 LUFS, TP −1.35, LRA 2.90; longest sub-−40 dB gap 0.68 s (normal sentence pause). No dead gap.
- Script count correction: the script file says "14 sentences, 139 words" — the actual prompt text is **16 sentences, 130 words** ("A portal to hell? / No evidence." and "A secret weapon? / No proof." are two sentences each). Whisper transcribed all 130 words, none dropped or added.
- Files in `~/workspace/beyond-render/public/voice-ep32/`:
  - `voice-raw.mp3` — ElevenLabs download (signed full_res_url)
  - `voice.wav` — 48 kHz mono, −14.00 LUFS, TP −0.41, LRA 2.50 (loudnorm single pass + 1.08 dB linear makeup gain; see note)
  - `voice-lim.wav` — ONE alimiter stage (`limit=0.7079`, level=false) on voice.wav: −14.95 LUFS, TP −1.69, LRA 2.20 — use as mix input, like Ep30
  - `words.json` — 130 words {word, start, end} from faster-whisper base (ElevenLabs flow result carries no alignment)
- Loudnorm note: a single loudnorm pass capped at −15.08 LUFS (its internal TP limiter binds: +5.44 dB gain would push peaks to +4 dBFS). Added +1.08 dB linear gain to land exactly −14.00; no extra compression stage. First alimiter attempt used default level=true (auto makeup gain, TP +1.31 — wrong); redone with level=false.
- faster-whisper note: the venv's faster-whisper 1.2.1 fails on file input (PyAV `metadata_errors` kwarg mismatch); worked around by decoding to 16 kHz wav with ffmpeg and passing a numpy array.

## Per-sentence pace (pause-inclusive wpm; no atempo applied — hard rule)

Overall 148.8 wpm over the 52.42 s speech span. Clamp band for a 155 wpm target is 127–168 wpm.

| S | wpm | verdict |
|---|-----|---------|
| 1 "A crater burning for decades." | 116.3 | FLAG (slow — deliberate hook) |
| 2 "Deep in Turkmenistan's…" | 139.3 | ok |
| 3 "It's 69 metres wide…" | 137.9 | ok |
| 4 "In 1971, Soviet geologists…" | 142.9 | ok |
| 5 "A massive underground pocket…" | 124.1 | FLAG (just below band) |
| 6 "They set the escaping gas on fire…" | 211.1 | FLAG (fastest stretch; 14 words in 3.3 s of speech) |
| 7 "But more than 50 years later…" | 161.7 | ok |
| 8 "A portal to hell?" | 190.5 | FLAG (4-word fragment; pause-dominated metric) |
| 9 "No evidence." | 90.9 | FLAG (2-word fragment; pause-dominated metric) |
| 10 "A secret weapon?" | 136.4 | ok |
| 11 "No proof." | 117.6 | FLAG (2-word fragment) |
| 12 "The real explanation is methane…" | 143.8 | ok |
| 13 "But in 2013, explorer George Kourounis…" | 126.1 | FLAG (just below band) |
| 14 "Even the crater's exact collapse year…" | 148.1 | ok |
| 15 "What do you think happened?" | 205.5 | FLAG (fast closing question) |
| 16 "Because somewhere in the desert…" | 184.0 | FLAG (fast closing line) |

Reading: the four long narration sentences (S2, S4, S12, S14) all sit 139–148 wpm — inside the band. The flags are concentrated in short fragments (where the pause dominates the metric) and in the fast S6 + closing S15–S16. Under the old recipe these would have hit the atempo clamp; none was applied. The take is usable as-is; the fast closing is a delivery choice, not a defect.

## Pronunciation — ASR-uncertain, needs a human listen

faster-whisper (base) transcribed three spots differently from the script: "Karakum" → "Kharakum", "Kourounis" → "Corunus", "collapse year remains" → "collapse here remains". These are classic base-model ASR errors on proper nouns and are NOT evidence of a VO mispronunciation — but they cannot be ruled out from ASR alone. Recommend a human listen to 2.6–7.5 s (Karakum), 38–44 s (Kourounis), 44.8–47.6 s (collapse year) before locking captions. No re-take ordered: a re-take costs another ~803 credits — ask Ricky first if a listen confirms a real mispronunciation.
