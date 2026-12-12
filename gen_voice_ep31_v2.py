#!/usr/bin/env python3
"""Ep31 v2 Lake Nyos — Gemini Charon VO (Visual Investigation ASLI).

Adapted from gen_voice_ep31.py (v1). Per-sentence synthesis, voice Charon,
model fallback chain. FAIL FAST: sentence 1 is attempted ONCE with the first
model; on HTTP 429 the script exits code 2 (FALLBACK_KOKORO) immediately so
the Kokoro am_michael path can take over without burning quota/time.

Writes sent_N.mp3 + sentences.json (with serving model per sentence) +
voice.mp3 to ~/workspace/beyond-render/public/voice-ep31v2/.
GAP 0.18 s between sentences (vo-lab recipe).
"""
import base64, json, os, subprocess, sys, time
import urllib.request
import urllib.error

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import dynamic_credential_entry

KEY = str(dynamic_credential_entry("custom.gemini-api")["surrogate"]).strip()
MODELS = ["gemini-3.1-flash-tts-preview", "gemini-3.8-flash-tts", "gemini-2.5-flash-preview-tts"]
VOICE = "Charon"
OUT = "/home/hatch/workspace/beyond-render/public/voice-ep31v2"
os.makedirs(OUT, exist_ok=True)

SENTENCES = [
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
GAP = 0.18


def tts_pcm(text, model):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    body = json.dumps({
        "contents": [{"parts": [{"text": text}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": VOICE}}},
        },
    }).encode()
    req = urllib.request.Request(url, data=body, headers={
        "Content-Type": "application/json", "x-goog-api-key": KEY})
    with urllib.request.urlopen(req, timeout=90) as r:
        data = json.load(r)
    part = data["candidates"][0]["content"]["parts"][0]["inlineData"]
    return base64.b64decode(part["data"]), part.get("mimeType", "")


def is_429(e):
    s = str(e)
    return "429" in s or "RESOURCE_EXHAUSTED" in s or "quota" in s.lower()


def main():
    # Fail-fast probe: sentence 1, first model, one attempt.
    try:
        pcm, mime = tts_pcm(SENTENCES[0], MODELS[0])
        print(f"PROBE OK: {MODELS[0]} returned audio for s1 — quota available, continuing.")
    except Exception as e:
        if is_429(e):
            print(f"PROBE 429 on {MODELS[0]}: {str(e)[:150]}")
            print("FALLBACK_KOKORO")
            sys.exit(2)
        print(f"PROBE non-429 error: {str(e)[:200]} — continuing with full chain anyway.")
        pcm, mime = None, None

    entries, spans, cursor = [], [], 0.0
    first = True
    for i, text in enumerate(SENTENCES):
        if i > 0:
            gapfile = os.path.join(OUT, f"sgap_{i}.mp3")
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i",
                            "anullsrc=r=48000:cl=mono", "-t", str(GAP), "-b:a", "64k", gapfile], check=True)
            entries.append(gapfile)
            cursor += GAP
        if first and pcm:
            used_model = MODELS[0]
            first = False
        else:
            pcm, mime, used_model = None, "", ""
            last = None
            for model in MODELS:
                for a in range(3):
                    try:
                        pcm, mime = tts_pcm(text, model)
                        used_model = model
                        break
                    except Exception as e:
                        last = e
                        print(f"  s{i+1} {model} attempt {a+1} failed: {str(e)[:120]}")
                        time.sleep(4 + a * 5)
                if pcm:
                    break
            if not pcm:
                print(f"FAILED sentence {i + 1}: {last}")
                sys.exit(1)
        rate = int(mime.split("rate=")[1].split(";")[0]) if "rate=" in mime else 24000
        dur = len(pcm) / 2 / rate
        words = len(text.split())
        wpm = words / dur * 60 if dur > 0 else 0
        raw = os.path.join(OUT, f"sent_{i}.pcm")
        mp3 = os.path.join(OUT, f"sent_{i}.mp3")
        with open(raw, "wb") as f:
            f.write(pcm)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(rate),
                        "-ac", "1", "-i", raw, "-ar", "48000", "-b:a", "64k", mp3], check=True)
        os.remove(raw)
        spans.append({"sentence": i + 1, "startSec": round(cursor, 3), "durSec": round(dur, 3),
                      "words": words, "wpm": round(wpm, 1), "model": used_model, "text": text})
        print(f"s{i+1} start={cursor:.2f} dur={dur:.2f} wpm={wpm:.0f} model={used_model} '{text[:40]}'")
        entries.append(mp3)
        cursor += dur
        time.sleep(0.3)
    listfile = os.path.join(OUT, "sconcat.txt")
    with open(listfile, "w") as f:
        for p in entries:
            f.write(f"file '{p}'\n")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0",
                    "-i", listfile, "-c:a", "libmp3lame", "-b:a", "96k",
                    os.path.join(OUT, "voice.mp3")], check=True)
    with open(os.path.join(OUT, "sentences.json"), "w") as f:
        json.dump({"totalSec": cursor, "sentences": spans}, f, indent=1)
    print(f"TOTAL {cursor:.2f}s — voice.mp3 (sentence-level) written")


main()
