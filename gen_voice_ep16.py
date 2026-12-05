#!/usr/bin/env python3
"""VO for the gaya-3D grammar demo (iceberg cross-section, 5 sentences).

Fixed-standard recipe (audit fix list #4/#5):
- per-sentence synthesis; hook sentence gets 2 takes + liveliness selection
- per-take atempo = 155 / measured raw wpm, clamp [0.92, 1.22]
- model served logged per take; fallbacks disclosed
- uniform 0.30 s inter-sentence gaps (beat-map law)
- clarity chain once on the concatenated PCM (loudnorm deferred to mix)
Outputs public/voice-ep16/: voice.wav + takes-log.json + take wavs.
"""
import base64, json, os, subprocess, sys, time
import urllib.request
import numpy as np

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import dynamic_credential_entry

KEY = str(dynamic_credential_entry("custom.gemini-api")["surrogate"]).strip()
MODELS = ["gemini-2.5-flash-preview-tts"]  # 2026-12-05: 3.1 + 3.8 quota-exhausted (HTTP 429, verified by direct probe); fallback serves, disclosed in report
VOICE = "Charon"
BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "public", "voice-ep16")
os.makedirs(OUT, exist_ok=True)
SR = 48000
GAP = 0.30

SENTENCES = [
    "Divers found gears in a lump of bronze, on a ship two thousand years old.",
    "They pulled it up in 1901, off the Greek island of Antikythera.",
    "It looked like rock until it split open — toothed wheels inside.",
    "Thirty bronze gears survive, cut by hand, meshing like a clock.",
    "One crank-turn, and every gear moves at once.",
    "The front dial tracked the sun, the moon, and a 365-day calendar.",
    "The back dial did something stranger: a spiral of 223 months, engraved with eclipses and the hour they'd strike.",
    "All of it inside a box no bigger than a shoebox.",
    "Modern scans found thousands of Greek letters inside it — a manual for the machine.",
    "This wasn't a toy. This was a planetarium you could carry in two hands.",
    "But the manual never names the hands that built it.",
    "Nothing like it appears again for a thousand years: one lost genius, or a forgotten school of machine-makers?",
]
WORDS = [14, 12, 11, 11, 8, 12, 19, 11, 14, 14, 10, 18]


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
    """Try models in order; return (pcm48_bytes, model, raw_dur_sec)."""
    last = None
    for model in MODELS:
        for a in range(2):
            try:
                pcm, mime = tts_pcm(text, model)
                rate = int(mime.split("rate=")[1].split(";")[0]) if "rate=" in mime else 24000
                p = subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(rate),
                                    "-ac", "1", "-i", "pipe:0", "-ar", str(SR), "-ac", "1",
                                    "-f", "s16le", "-"], input=pcm, capture_output=True, check=True)
                return p.stdout, model, len(p.stdout) / 2 / SR
            except Exception as e:
                last = e
                time.sleep(3 + a * 4)
    raise RuntimeError(f"all models failed: {last}")


def score_take(pcm48):
    """Liveliness: F0 p10-p90 range (semitones) + RMS dynamics + longest pause."""
    x = np.frombuffer(pcm48, dtype=np.int16).astype(np.float64) / 32768.0
    win, hop = int(0.025 * SR), int(0.010 * SR)
    n = 1 + max(0, (len(x) - win) // hop)
    fr = np.stack([x[i * hop:i * hop + win] for i in range(n)])
    rms = np.sqrt(np.mean(fr ** 2, axis=1) + 1e-12)
    voiced = rms > 0.02
    # F0 by autocorrelation on voiced frames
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
    # longest internal pause (unvoiced run between voiced frames)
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


def main():
    log = {"sentences": []}
    processed = []
    cursor = 0.0
    for i, text in enumerate(SENTENCES):
        n_takes = 2 if i in (0, 8, 9) else 1
        takes = []
        for t in range(n_takes):
            pcm, model, dur = synth(text)
            raw_wpm = WORDS[i] / (dur / 60)
            sc = score_take(pcm)
            takes.append({"pcm": pcm, "model": model, "raw_dur": dur, "raw_wpm": raw_wpm, **sc})
            print(f"s{i+1} take{t+1}: model={model} dur={dur:.2f} wpm={raw_wpm:.0f} "
                  f"f0={sc['f0_range_st']} dyn={sc['rms_dyn_db']} pause={sc['longest_pause_s']} live={sc['liveliness']}")
            time.sleep(8)
        # selection: hook -> best liveliness; others -> the take, unless it has
        # a >0.4s internal pause, in which case one alternate is synthesized.
        chosen = max(takes, key=lambda t: t["liveliness"]) if i in (0, 8, 9) else takes[0]
        if i not in (0, 8, 9) and chosen["longest_pause_s"] > 0.40:
            print(f"s{i+1}: internal pause {chosen['longest_pause_s']}s > 0.40 — synthesizing alternate")
            pcm, model, dur = synth(text)
            raw_wpm = WORDS[i] / (dur / 60)
            sc = score_take(pcm)
            alt = {"pcm": pcm, "model": model, "raw_dur": dur, "raw_wpm": raw_wpm, **sc}
            takes.append(alt)
            if alt["longest_pause_s"] < chosen["longest_pause_s"]:
                chosen = alt
        atempo = min(1.22, max(0.92, 155.0 / chosen["raw_wpm"]))
        out_pcm = apply_atempo(chosen["pcm"], atempo)
        out_dur = len(out_pcm) / 2 / SR
        wav = os.path.join(OUT, f"sent_{i+1}.wav")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1",
                        "-i", "pipe:0", wav], input=out_pcm, check=True)
        entry = {"sentence": i + 1, "text": text,
                 "takes": [{k: v for k, v in t.items() if k != "pcm"} for t in takes],
                 "chosen_model": chosen["model"], "atempo": round(atempo, 3),
                 "start_sec": round(cursor, 3), "dur_sec": round(out_dur, 3),
                 "final_wpm": round(WORDS[i] / (out_dur / 60))}
        log["sentences"].append(entry)
        print(f"s{i+1} CHOSEN model={chosen['model']} atempo={atempo:.3f} start={cursor:.2f} dur={out_dur:.2f} wpm={entry['final_wpm']}")
        processed.append(out_pcm)
        cursor += out_dur
        if i < len(SENTENCES) - 1:
            processed.append(b"\x00" * int(GAP * SR) * 2)
            cursor += GAP
    raw = os.path.join(OUT, "voice-raw.pcm")
    with open(raw, "wb") as f:
        for p in processed:
            f.write(p)
    voice = os.path.join(OUT, "voice.wav")
    af = ("highpass=f=70,equalizer=f=4000:width_type=o:width=1:g=3,"
          "acompressor=threshold=-18dB:ratio=3:attack=5:release=100")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1",
                    "-i", raw, "-af", af, voice], check=True)
    os.remove(raw)
    log["gap_sec"] = GAP
    log["total_sec"] = round(cursor, 3)
    with open(os.path.join(OUT, "takes-log.json"), "w") as f:
        json.dump(log, f, indent=1)
    print(f"VOICE DONE total={cursor:.2f}s -> {voice}")


main()
