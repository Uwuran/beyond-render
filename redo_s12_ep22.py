#!/usr/bin/env python3
"""One-off re-synth of Ep22 S12 (closing line) — slop-smell item (v):
the old line opened with 'Almost a century on', Ep21's closing fragment
verbatim. New line: 'Ninety-four years later, the emus still roam those
fields.' (same 10 spoken words). Single take (S12 is not a 2-take
sentence); 3.8 first (3.1 is 429ing under the shared Ep23 quota).
Rebuilds voice.wav from sent_1..12 + 0.18 s gaps + clarity chain, and
rewrites takes-log.json with corrected start times."""
import base64, json, os, subprocess, sys, time
import urllib.request
import numpy as np

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import dynamic_credential_entry

KEY = str(dynamic_credential_entry("custom.gemini-api")["surrogate"]).strip()
MODELS = ["gemini-3.8-flash-tts", "gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts"]
VOICE = "Charon"
BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "public", "voice-ep22")
SR = 48000
GAP = 0.18
TEXT = "Ninety-four years later, the emus still roam those fields."
WORDS = 10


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


def synth(text):
    last = None
    waits = {"gemini-3.8-flash-tts": [10, 30, 60, 120, 300],
             "gemini-3.1-flash-tts-preview": [10],
             "gemini-2.5-flash-preview-tts": [10]}
    for model in MODELS:
        for a, wait in enumerate(waits[model]):
            try:
                pcm, mime = tts_pcm(text, model)
                if "wav" in mime:
                    infmt = ["-f", "wav"]
                else:
                    rate = int(mime.split("rate=")[1].split(";")[0]) if "rate=" in mime else 24000
                    infmt = ["-f", "s16le", "-ar", str(rate), "-ac", "1"]
                p = subprocess.run(["ffmpeg", "-y", "-v", "error"] + infmt +
                                   ["-i", "pipe:0", "-ar", str(SR), "-ac", "1",
                                    "-f", "s16le", "-"], input=pcm, capture_output=True, check=True)
                return p.stdout, model, len(p.stdout) / 2 / SR
            except Exception as e:
                last = e
                try:
                    detail = e.read().decode()[:200]
                except Exception:
                    detail = str(e)[:160]
                print(f"  synth fail model={model} attempt={a+1}: {detail} — retry in {wait}s", flush=True)
                if a < len(waits[model]) - 1:
                    time.sleep(wait)
    raise RuntimeError(f"all models failed: {last}")


def score_take(pcm48):
    x = np.frombuffer(pcm48, dtype=np.int16).astype(np.float64) / 32768.0
    win, hop = int(0.025 * SR), int(0.010 * SR)
    n = 1 + max(0, (len(x) - win) // hop)
    fr = np.stack([x[i * hop:i * hop + win] for i in range(n)])
    rms = np.sqrt(np.mean(fr ** 2, axis=1) + 1e-12)
    voiced = rms > 0.02
    f0s = []
    for i in range(n):
        if not voiced[i]:
            continue
        f = (fr[i] - fr[i].mean()) * np.hanning(win)
        ac = np.correlate(f, f, mode="full")[win - 1:]
        if ac[0] <= 0:
            continue
        lo, hi = int(SR / 400), int(SR / 60)
        seg = ac[lo:hi]
        if len(seg) == 0 or seg.max() < 0.3 * ac[0]:
            continue
        lag = lo + int(np.argmax(seg))
        f0s.append(SR / lag)
    if len(f0s) > 10:
        st = 12 * np.log2(np.array(f0s) / np.median(f0s))
        f0range = float(np.percentile(st, 90) - np.percentile(st, 10))
    else:
        f0range = 0.0
    dyn = float(np.std(20 * np.log10(rms[voiced] + 1e-9))) if voiced.sum() > 10 else 0.0
    longest, run = 0.0, 0
    seen_voice = False
    for v in voiced:
        if v:
            seen_voice = True
            longest = max(longest, run * 0.010)
            run = 0
        elif seen_voice:
            run += 1
    score = f0range * 1.0 + dyn * 0.8 - longest * 2.0
    return {"f0_range_st": round(f0range, 2), "rms_dyn_db": round(dyn, 2),
            "longest_pause_s": round(longest, 2), "liveliness": round(score, 2)}


def apply_atempo(pcm48, atempo):
    p = subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1",
                        "-i", "pipe:0", "-af", f"atempo={atempo:.4f}", "-f", "s16le", "-"],
                       input=pcm48, capture_output=True, check=True)
    return p.stdout


def load_pcm(path):
    p = subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", path, "-ar", str(SR),
                        "-ac", "1", "-f", "s16le", "-"], capture_output=True, check=True)
    return p.stdout


pcm, model, dur = synth(TEXT)
raw_wpm = WORDS / (dur / 60)
sc = score_take(pcm)
take = {"pcm": pcm, "model": model, "raw_dur": dur, "raw_wpm": raw_wpm, **sc}
print(f"s12 take1: model={model} dur={dur:.2f} wpm={raw_wpm:.0f} "
      f"f0={sc['f0_range_st']} dyn={sc['rms_dyn_db']} pause={sc['longest_pause_s']} live={sc['liveliness']}", flush=True)
atempo = min(1.22, max(0.92, 155.0 / raw_wpm))
out_pcm = apply_atempo(pcm, atempo)
out_dur = len(out_pcm) / 2 / SR
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1",
                "-i", "pipe:0", os.path.join(OUT, "sent_12.wav")], input=out_pcm, check=True)
print(f"s12 CHOSEN model={model} atempo={atempo:.3f} dur={out_dur:.2f} wpm={round(WORDS/(out_dur/60))}", flush=True)

# rebuild voice.wav from sent_1..12 + 0.18 s gaps + clarity chain
log = json.load(open(os.path.join(OUT, "takes-log.json")))
new_entries = []
processed, cursor = [], 0.0
for i in range(1, 13):
    pcm = load_pcm(os.path.join(OUT, f"sent_{i}.wav"))
    dur = len(pcm) / 2 / SR
    if i == 12:
        entry = {"sentence": 12, "text": TEXT,
                 "takes": [{k: v for k, v in take.items() if k != "pcm"}],
                 "chosen_model": model, "atempo": round(atempo, 3),
                 "start_sec": round(cursor, 3), "dur_sec": round(dur, 3),
                 "final_wpm": round(WORDS / (dur / 60)), "gap_after_sec": GAP}
    else:
        entry = dict(log["sentences"][i - 1])
        entry["start_sec"] = round(cursor, 3)
        entry["dur_sec"] = round(dur, 3)
    new_entries.append(entry)
    processed.append(pcm)
    cursor += dur
    if i < 12:
        processed.append(b"\x00" * int(GAP * SR) * 2)
        cursor += GAP
raw = os.path.join(OUT, "voice-raw.pcm")
with open(raw, "wb") as f:
    for p in processed:
        f.write(p)
af = ("highpass=f=70,equalizer=f=4000:width_type=o:width=1:g=3,"
      "acompressor=threshold=-18dB:ratio=3:attack=5:release=100")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1",
                "-i", raw, "-af", af, os.path.join(OUT, "voice.wav")], check=True)
os.remove(raw)
log["sentences"] = new_entries
log["total_sec"] = round(cursor, 3)
log["s12_redo"] = "closing line reworded (slop-smell v: 'Almost a century on' echoed Ep21); re-synth on 3.8"
with open(os.path.join(OUT, "takes-log.json"), "w") as f:
    json.dump(log, f, indent=1)
print(f"VOICE REBUILT total={cursor:.2f}s")
