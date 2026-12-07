#!/usr/bin/env python3
"""Ep18 VO retry driver — quota-exhausted wait loop.

All three Gemini TTS models 429'd with the key idle (2026-12-07 ~11:27 WITA),
so this is daily-quota exhaustion, not per-minute rate limiting. Expected
reset ~16:00 WITA (00:00 PST). This driver probes 3.8 every 20 min; when a
probe serves, it runs gen_voice_ep18.py (resume-safe) to completion. If the
run dies on 429 again, it waits and retries. Max ~5 h. Logs to
vo-ep18-retry-driver.log. Run in background; exit 0 only when VO is complete.
"""
import json, subprocess, sys, time, base64, urllib.request, os

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import dynamic_credential_entry

KEY = str(dynamic_credential_entry("custom.gemini-api")["surrogate"]).strip()
BASE = os.path.dirname(os.path.abspath(__file__))
LOG = open(os.path.join(BASE, "vo-ep18-retry-driver.log"), "a", buffering=1)


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)
    LOG.write(time.strftime("%H:%M:%S") + " " + " ".join(str(x) for x in a) + "\n")


def probe(model="gemini-3.8-flash-tts"):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    body = json.dumps({"contents": [{"parts": [{"text": "Probe test."}]}],
                       "generationConfig": {"responseModalities": ["AUDIO"],
                        "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": "Charon"}}}}}).encode()
    req = urllib.request.Request(url, data=body,
                                 headers={"Content-Type": "application/json", "x-goog-api-key": KEY})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            d = json.load(r)
        n = len(base64.b64decode(d["candidates"][0]["content"]["parts"][0]["inlineData"]["data"]))
        return n > 1000
    except Exception as e:
        return False


def vo_complete():
    try:
        l = json.load(open(os.path.join(BASE, "public", "voice-ep18", "takes-log.json")))
        return len(l.get("sentences", [])) == 13 and os.path.exists(os.path.join(BASE, "public", "voice-ep18", "voice.wav"))
    except Exception:
        return False


for attempt in range(16):
    if vo_complete():
        log("VO already complete — exiting")
        sys.exit(0)
    if probe():
        log(f"attempt {attempt}: probe SERVED — running gen_voice_ep18.py")
        r = subprocess.run([sys.executable, os.path.join(BASE, "gen_voice_ep18.py")],
                           stdout=open(os.path.join(BASE, "vo-ep18.log"), "a"),
                           stderr=subprocess.STDOUT)
        log(f"gen_voice_ep18.py exit={r.returncode}")
        if r.returncode == 0 and vo_complete():
            log("VO COMPLETE 13/13")
            sys.exit(0)
        log("run died (quota?) — waiting 20 min before next probe")
    else:
        log(f"attempt {attempt}: probe 429 — waiting 20 min")
    time.sleep(1200)

log("driver exhausted 16 attempts (~5h20m) — giving up")
sys.exit(1)
