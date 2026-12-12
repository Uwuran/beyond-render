#!/usr/bin/env python3
"""Ep31 Lake Nyos — Gemini Charon VO (adapted from demo-gaya-petani/gen_voice3.py).

Per-sentence synthesis, voice Charon, model fallback chain.
Writes sent_N.mp3 + sentences.json (with serving model per sentence) + voice.mp3
to ~/workspace/beyond-render/public/voice-ep31/.
GAP 0.18 s between sentences (vo-lab recipe).
"""
import base64, json, os, subprocess, sys, time
import urllib.request

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import dynamic_credential_entry

KEY = str(dynamic_credential_entry("custom.gemini-api")["surrogate"]).strip()
MODELS = ["gemini-3.1-flash-tts-preview", "gemini-3.8-flash-tts", "gemini-2.5-flash-preview-tts"]
VOICE = "Charon"
OUT = "/home/hatch/workspace/beyond-render/public/voice-ep31"
os.makedirs(OUT, exist_ok=True)

SENTENCES = [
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

def main():
    entries, spans, cursor = [], [], 0.0
    for i, text in enumerate(SENTENCES):
        if i > 0:
            gapfile = os.path.join(OUT, f"sgap_{i}.mp3")
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i",
                            "anullsrc=r=48000:cl=mono", "-t", str(GAP), "-b:a", "64k", gapfile], check=True)
            entries.append(gapfile)
            cursor += GAP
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
