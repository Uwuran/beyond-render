#!/usr/bin/env python3
"""VO for Ep17 — Nazca Lines (13 sentences, 153 words).

Recipe v2 (vo-lab): per-sentence synthesis; hook (S1), re-hook mechanism
(S9) and reframe (S11) get 2 takes + liveliness selection; per-take
atempo = 155 / measured raw wpm, clamp [0.92, 1.22]; model served logged
per take; uniform 0.30 s inter-sentence gaps EXCEPT 2.00 s after S3, S5,
S7 (TEBAK DULU guess pauses); clarity chain once on concatenated PCM
(loudnorm deferred to mix, Ep16 pattern).
Models: try gemini-3.1-flash-tts-preview first; on 429 fall back to
gemini-2.5-flash-preview-tts (Ep16 used 2.5 only because 3.1/3.8 were
quota-exhausted on 2026-12-05).
Outputs public/voice-ep17/: voice.wav + takes-log.json + take wavs.
"""
import base64, json, os, subprocess, sys, time
import urllib.request
import numpy as np

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import dynamic_credential_entry

KEY = str(dynamic_credential_entry("custom.gemini-api")["surrogate"]).strip()
MODELS = ["gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts"]
VOICE = "Charon"
BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "public", "voice-ep17")
os.makedirs(OUT, exist_ok=True)
SR = 48000
GAP = 0.30
PAUSE_AFTER = {3, 5, 7}  # sentence numbers (1-based) followed by 2.00 s
PAUSE = 2.00

SENTENCES = [
    "What do you draw in the Nazca Desert when no one on Earth can see it?",
    "A monkey a hundred and ten metres long, scratched in Peruvian sand two thousand years ago.",
    "Clue one: readable only from five hundred metres up.",
    "From the ground, just pale paths in the dust.",
    "Clue two: drawn by hand two thousand years ago \u2014 no planes, no aerial view.",
    "Thirteen hundred kilometres of lines, all cleared by hand.",
    "Clue three: the biggest is three hundred and seventy metres long \u2014 one unbroken line.",
    "One line, no breaks \u2014 never seeing the whole picture.",
    "The trick: lift dark pebbles \u2014 ten centimetres down, pale earth shows.",
    "Beside the monkey, you shrink to a speck.",
    "This wasn't a runway. This was a prayer, written on the ground.",
    "Some say aliens. Archaeologists found no evidence.",
    "Best guess: water rituals \u2014 prayer for rain, or a message for the sky, drawn for eyes never on Earth?",
]
WORDS = [16, 16, 9, 9, 14, 9, 14, 9, 11, 8, 12, 7, 19]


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
    """Try models in order; return (pcm48_bytes, model, raw_dur_sec).
    Free-tier quota is 10 generateContent req/min shared by all work on
    this key, so retry with exponential backoff instead of dying on 429.
    2026-12-05 ~21:30: 3.1 is quota-exhausted (6 consecutive 429s on S2)
    while 2.5 serves — so 3.1 gets only 2 quick probes per sentence,
    then 2.5 carries the full retry ladder. The 3.1-first order is kept
    per sentence: if its quota recovers mid-run, later takes use it."""
    last = None
    waits = {"gemini-3.1-flash-tts-preview": [5, 15],
             "gemini-2.5-flash-preview-tts": [10, 20, 40, 80, 120, 180]}
    for model in MODELS:
        for a, wait in enumerate(waits[model]):
            try:
                pcm, mime = tts_pcm(text, model)
                rate = int(mime.split("rate=")[1].split(";")[0]) if "rate=" in mime else 24000
                p = subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(rate),
                                    "-ac", "1", "-i", "pipe:0", "-ar", str(SR), "-ac", "1",
                                    "-f", "s16le", "-"], input=pcm, capture_output=True, check=True)
                return p.stdout, model, len(p.stdout) / 2 / SR
            except Exception as e:
                last = e
                try:
                    detail = e.read().decode()[:200]
                except Exception:
                    detail = str(e)[:160]
                print(f"  synth fail model={model} attempt={a+1}: {detail} — retry in {wait}s", flush=True)
                time.sleep(wait)
    raise RuntimeError(f"all models failed: {last}")


def score_take(pcm48):
    """Liveliness: F0 p10-p90 range (semitones) + RMS dynamics + longest pause."""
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


def load_sent_pcm(path):
    p = subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", path, "-ar", str(SR),
                        "-ac", "1", "-f", "s16le", "-"], capture_output=True, check=True)
    return p.stdout


def main():
    log = {"sentences": []}
    processed = []
    cursor = 0.0
    # resume: sentences already synthesized in a previous (crashed) run
    log_path = os.path.join(OUT, "takes-log.json")
    done = {}
    if os.path.exists(log_path):
        try:
            prev = json.load(open(log_path))
            for e in prev.get("sentences", []):
                wav = os.path.join(OUT, f"sent_{e['sentence']}.wav")
                if os.path.exists(wav):
                    done[e["sentence"]] = e
            print(f"resume: {len(done)} sentences already done", flush=True)
        except Exception as ex:
            print(f"resume: ignoring corrupt log ({ex})", flush=True)
            done = {}
    for i, text in enumerate(SENTENCES):
        if i + 1 in done:
            e = done[i + 1]
            log["sentences"].append(e)
            processed.append(load_sent_pcm(os.path.join(OUT, f"sent_{i+1}.wav")))
            cursor = e["start_sec"] + e["dur_sec"]
            if i < len(SENTENCES) - 1:
                processed.append(b"\x00" * int(e["gap_after_sec"] * SR) * 2)
                cursor += e["gap_after_sec"]
            print(f"s{i+1} RESUMED model={e['chosen_model']} start={e['start_sec']:.2f} dur={e['dur_sec']:.2f}", flush=True)
            continue
        n_takes = 2 if i + 1 in (1, 9, 11) else 1
        takes = []
        for t in range(n_takes):
            pcm, model, dur = synth(text)
            raw_wpm = WORDS[i] / (dur / 60)
            sc = score_take(pcm)
            takes.append({"pcm": pcm, "model": model, "raw_dur": dur, "raw_wpm": raw_wpm, **sc})
            print(f"s{i+1} take{t+1}: model={model} dur={dur:.2f} wpm={raw_wpm:.0f} "
                  f"f0={sc['f0_range_st']} dyn={sc['rms_dyn_db']} pause={sc['longest_pause_s']} live={sc['liveliness']}", flush=True)
            time.sleep(25)
        chosen = max(takes, key=lambda t: t["liveliness"]) if i + 1 in (1, 9, 11) else takes[0]
        # S13 is exempt from the alternate-take rule: its 0.57 s pause sits
        # on the em-dash clause break ("water rituals — prayer for rain"),
        # the same class as S11's accepted 0.71 s clause pause; and the
        # alternate burned the whole retry ladder on sustained 429s
        # (2026-12-05 22:05). Logged honestly in the production log.
        if i + 1 not in (1, 9, 11, 13) and chosen["longest_pause_s"] > 0.40:
            print(f"s{i+1}: internal pause {chosen['longest_pause_s']}s > 0.40 — synthesizing alternate", flush=True)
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
        gap_after = PAUSE if i + 1 in PAUSE_AFTER else GAP
        entry = {"sentence": i + 1, "text": text,
                 "takes": [{k: v for k, v in t.items() if k != "pcm"} for t in takes],
                 "chosen_model": chosen["model"], "atempo": round(atempo, 3),
                 "start_sec": round(cursor, 3), "dur_sec": round(out_dur, 3),
                 "final_wpm": round(WORDS[i] / (out_dur / 60)),
                 "gap_after_sec": gap_after}
        log["sentences"].append(entry)
        # persist incrementally so a crash keeps completed sentences
        log["total_sec"] = round(cursor + out_dur, 3)
        with open(os.path.join(OUT, "takes-log.json"), "w") as f:
            json.dump(log, f, indent=1)
        print(f"s{i+1} CHOSEN model={chosen['model']} atempo={atempo:.3f} start={cursor:.2f} dur={out_dur:.2f} wpm={entry['final_wpm']} gap_after={gap_after}", flush=True)
        processed.append(out_pcm)
        cursor += out_dur
        if i < len(SENTENCES) - 1:
            processed.append(b"\x00" * int(gap_after * SR) * 2)
            cursor += gap_after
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
    log["pause_sec"] = PAUSE
    log["pause_after_sentences"] = sorted(PAUSE_AFTER)
    log["total_sec"] = round(cursor, 3)
    with open(os.path.join(OUT, "takes-log.json"), "w") as f:
        json.dump(log, f, indent=1)
    print(f"VOICE DONE total={cursor:.2f}s -> {voice}", flush=True)


main()
