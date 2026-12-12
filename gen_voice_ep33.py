#!/usr/bin/env python3
"""Ep33 Green Children of Woolpit — VO via Gemini Charon (voice Charon).

14 sentences verbatim from
~/workspace/goals/beyond-unexplained-youtube-channel/files/beyond-unexplained-ep33-green-children-script.md
(word count NOTE: script header says 164 words; whitespace count is 155.
S7 "Beans were all they would eat." is 6 words, not 7.)

No atempo, no forced pace. Leading/trailing silence trimmed only
(silenceremove -45 dB). Serving model logged per sentence. If ALL Gemini
models fail with 429/quota, exit non-zero so the caller can fall back to
Kokoro per the task — never silently substitute another voice.
"""
import base64, json, os, subprocess, sys, time
import urllib.request
import urllib.error

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import dynamic_credential_entry

KEY = str(dynamic_credential_entry("custom.gemini-api")["surrogate"]).strip()
MODELS = ["gemini-3.1-flash-tts-preview", "gemini-3.8-flash-tts", "gemini-2.5-flash-preview-tts"]
VOICE = "Charon"
BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "public", "voice-ep33")
os.makedirs(OUT, exist_ok=True)

SENTENCES = [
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
    all_failed_429 = True
    for i, text in enumerate(SENTENCES, 1):
        pcm, mime = None, ""
        last, last_code = None, None
        served = None
        for model in MODELS:
            for a in range(3):
                try:
                    pcm, mime = tts_pcm(text, model)
                    served = model
                    break
                except urllib.error.HTTPError as e:
                    last, last_code = e, e.code
                    time.sleep(4 + a * 5)
                except Exception as e:
                    last, last_code = e, None
                    time.sleep(4 + a * 5)
            if pcm:
                break
        if not pcm:
            print(f"S{i} FAILED: {last} (http={last_code})", flush=True)
            log["sentences"].append({"id": i, "text": text,
                                     "error": str(last), "http_code": last_code})
            if last_code != 429:
                all_failed_429 = False
            continue
        raw = os.path.join(OUT, f"sent_{i}_raw.pcm")
        open(raw, "wb").write(pcm)
        wav = os.path.join(OUT, f"sent_{i}.wav")
        # trim leading + trailing silence only; no atempo, no gain
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", "24000",
                        "-ac", "1", "-i", raw, "-ar", "48000",
                        "-af", "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,"
                               "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse",
                        wav], check=True)
        os.remove(raw)
        dur = wav_dur(wav)
        words = len([w for w in text.replace("\u2014", " ").split()])
        wpm = words / dur * 60 if dur else 0
        print(f"S{i} {served} dur={dur:.2f}s raw_wpm={wpm:.0f} '{text[:44]}'", flush=True)
        log["sentences"].append({"id": i, "text": text, "model": served,
                                 "raw_dur": round(dur, 3), "raw_wpm": round(wpm, 1),
                                 "words": words})
        time.sleep(0.3)
    log["all_failed_429"] = all_failed_429 and all(
        "error" in s for s in log["sentences"])
    json.dump(log, open(os.path.join(OUT, "charon-log.json"), "w"), indent=1)
    n_ok = sum(1 for s in log["sentences"] if "model" in s)
    print(f"DONE {n_ok}/14 ok", flush=True)
    if n_ok < 14:
        sys.exit(2)

if __name__ == "__main__":
    main()
