#!/usr/bin/env python3
"""Midas replica — VO via Gemini Charon (voice Charon), fallback Kokoro.

Sentences = the 8 subtitle lines observed in the reference frames
(1fps map in REPORT.md). Each sentence is synthesized separately and saved
as sent_N.wav (48 kHz mono). No atempo is applied here — pacing is decided
after measuring raw durations (NEW VO RULE: no forced 155 wpm, no clamp).
"""
import base64, json, os, subprocess, sys, time
import urllib.request

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import dynamic_credential_entry

KEY = str(dynamic_credential_entry("custom.gemini-api")["surrogate"]).strip()
MODELS = ["gemini-3.1-flash-tts-preview", "gemini-3.8-flash-tts", "gemini-2.5-flash-preview-tts"]
VOICE = "Charon"
BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "public", "voice-midas")
os.makedirs(OUT, exist_ok=True)

# (id, text, window_start_sec) — windows from the 1fps reference map.
SENTENCES = [
    (1, "King Midas turned everything he touched into gold.", 0.0),
    (2, "A branch.", 4.0),
    (3, "A stone.", 5.0),
    (4, "He thought it was a blessing.", 6.0),
    (5, "Then came dinner.", 8.0),
    (6, "The bread hardened.", 9.0),
    (7, "The wine turned to metal.", 11.0),
    (8, "He had all the gold in the world...", 13.0),
    (9, "and nothing he could eat.", 15.0),
]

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

def wav_dur(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                          "format=duration", "-of", "csv=p=0", path],
                         capture_output=True, text=True).stdout.strip()
    return float(out)

def main():
    log = {"voice": "gemini:Charon", "sentences": []}
    for sid, text, win in SENTENCES:
        pcm, mime = None, ""
        last = None
        served = None
        for model in MODELS:
            for a in range(3):
                try:
                    pcm, mime = tts_pcm(text, model)
                    served = model
                    break
                except Exception as e:
                    last = e
                    time.sleep(4 + a * 5)
            if pcm:
                break
        if not pcm:
            print(f"S{sid} FAILED: {last}", flush=True)
            log["sentences"].append({"id": sid, "text": text, "error": str(last)})
            continue
        raw = os.path.join(OUT, f"sent_{sid}_raw.pcm")
        open(raw, "wb").write(pcm)
        wav = os.path.join(OUT, f"sent_{sid}.wav")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", "24000",
                        "-ac", "1", "-i", raw, "-ar", "48000", wav], check=True)
        dur = wav_dur(wav)
        words = len(text.split())
        wpm = words / dur * 60 if dur else 0
        print(f"S{sid} {served} dur={dur:.2f}s raw_wpm={wpm:.0f} window={win}", flush=True)
        log["sentences"].append({"id": sid, "text": text, "model": served,
                                 "raw_dur": round(dur, 3), "raw_wpm": round(wpm, 1),
                                 "window": win})
    json.dump(log, open(os.path.join(OUT, "charon-log.json"), "w"), indent=1)
    print("DONE", flush=True)

if __name__ == "__main__":
    main()
