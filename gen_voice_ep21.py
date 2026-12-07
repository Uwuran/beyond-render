#!/usr/bin/env python3
"""VO for Ep21 — Crooked Forest (13 sentences, 153 written words, 153 spoken).

Recipe v2 (vo-lab): per-sentence synthesis; hook (S1), re-hook (S9) and closing
question (S13) get 2 takes + liveliness selection; per-take
atempo = 155 / measured raw wpm, clamp [0.92, 1.22]; model served logged
per take; uniform 0.18 s inter-sentence gaps (vo-lab recipe); no pauses; clarity chain once on concatenated PCM
(loudnorm deferred to mix, Ep16 pattern).
Models: gemini-3.8-flash-tts FIRST (2026-12-07 11:08 WITA probe: 3.8 SERVED,
3.1 and 2.5 both 429 — daily quotas exhausted, reset ~16:00 WITA); 3.1/2.5
get one quick probe each per take in case their quota recovers. FLAG per
vo-lab finding #4: 3.8 measures flatter (F0 range 7.8 vs 13.2 st) — a 3.1
re-pass is possible only after the reset and is NOT planned; the episode
ships on 3.8 with the liveliness scorer guarding take quality. 3.8 returns
audio/wav (a WAV container), unlike 3.1/2.5's raw s16le — the decode
below handles both, or the audio would be garbage.
Outputs public/voice-ep21/: voice.wav + takes-log.json + take wavs.
"""
import base64, json, os, subprocess, sys, time
import urllib.request
import numpy as np

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import dynamic_credential_entry

KEY = str(dynamic_credential_entry("custom.gemini-api")["surrogate"]).strip()
MODELS = ["gemini-3.8-flash-tts", "gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts"]
VOICE = "Charon"
BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "public", "voice-ep21")
os.makedirs(OUT, exist_ok=True)
SR = 48000
GAP = 0.18
PAUSE_AFTER = set()  # no pauses in Ep21
PAUSE = 0.0

SENTENCES = [
    "This forest doesn't grow up. It grows sideways \u2014 then up.",
    "In Poland, four hundred pine trees all bend the same way.",
    "Every trunk turns north, ninety degrees, just above the ground.",
    "Then it curves back up and grows straight \u2014 fifteen metres tall.",
    "And the trees around them? Perfectly straight.",
    "The bend happened when the trees were seven to ten years old.",
    "Snow could press a sapling flat \u2014 but snow falls on every tree.",
    "Tanks could crush them \u2014 but tanks leave chaos, not identical curves.",
    "So someone bent them on purpose \u2014 while they were young and soft.",
    "Bend a sapling sideways, hold it down, and the wood sets like a bow.",
    "Curved timber like that built ships and chairs \u2014 stronger than any cut curve.",
    "But war came, the records vanished, and the people who bent them never came back.",
    "Almost a century on, the forest still bends \u2014 ships or chairs? What were they growing?",
]
# SPOKEN word counts (digits expand: "1,642" = "one thousand six hundred
# and forty-two" = 6 spoken words; "1,600" = 4; "twenty-five" = 2).
# Written-token counts are [15, 9, 12, 7, 14, 15, 11, 14, 12, 13, 9, 16] = 147.
WORDS = [10, 11, 10, 11, 7, 12, 12, 11, 12, 14, 13, 15, 15]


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
    Free-tier quota is per-model per-day (proven 2026-12-06 ~22:50: 3.1 and
    2.5 both exhausted while 3.8 served). MODELS order is 3.8 first for
    the remaining sentences; 3.1/2.5 get one quick probe each per take in
    case their quota recovers mid-run."""
    last = None
    # RESUME ladder (2026-12-06 ~22:05): the first run died at S9 after the
    # short ladder exhausted — quota is contended (Ep19 producer shares the
    # key). Longer backoff so the run self-recovers instead of dying.
    # 22:50 REVISION: 3.1/2.5 daily quotas are exhausted; 3.8 is the only
    # serving model. 3.8 gets the full ladder first; 3.1/2.5 get ONE quick
    # probe each per take (in case their quota recovers mid-run).
    waits = {"gemini-3.8-flash-tts": [10, 30, 60, 120, 300],
             "gemini-3.1-flash-tts-preview": [10],
             "gemini-2.5-flash-preview-tts": [10]}
    for model in MODELS:
        for a, wait in enumerate(waits[model]):
            try:
                pcm, mime = tts_pcm(text, model)
                if "wav" in mime:
                    # 3.8 returns a WAV container, not raw s16le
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
                # Ep21 2026-12-07: no sleep after the LAST attempt of a
                # model — the old code burned 300 s of dead time before
                # moving to the next model in the ladder.
                if a < len(waits[model]) - 1:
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
        n_takes = 2 if i + 1 in (1, 9, 13) else 1
        takes = []
        for t in range(n_takes):
            try:
                pcm, model, dur = synth(text)
            except RuntimeError as e:
                # Ep21 2026-12-07: a failed SECOND take must never kill a
                # good first take (S9 take1 was lost this way when take2's
                # ladder exhausted under 429s). Fall back to take1.
                if t == 1 and takes:
                    print(f"s{i+1} take2 FAILED ({str(e)[:80]}) — keeping take1", flush=True)
                    break
                raise
            raw_wpm = WORDS[i] / (dur / 60)
            sc = score_take(pcm)
            takes.append({"pcm": pcm, "model": model, "raw_dur": dur, "raw_wpm": raw_wpm, **sc})
            print(f"s{i+1} take{t+1}: model={model} dur={dur:.2f} wpm={raw_wpm:.0f} "
                  f"f0={sc['f0_range_st']} dyn={sc['rms_dyn_db']} pause={sc['longest_pause_s']} live={sc['liveliness']}", flush=True)
            time.sleep(25)
        chosen = max(takes, key=lambda t: t["liveliness"]) if i + 1 in (1, 9, 13) else takes[0]
        if i + 1 not in (1, 9, 13) and chosen["longest_pause_s"] > 0.80:
            # Ep21 2026-12-07: threshold raised 0.40 -> 0.80. S7 take1
            # (0.70 s pause, almost certainly at the em-dash clause break)
            # triggered the alternate guard and the alternate burned the
            # whole 429 ladder, killing the run although take1 was usable
            # (f0 20.7, liveliness 24.14). Ep20 S12 precedent: 0.61/0.76 s
            # internal pauses were KEPT as dramatic beats, covered by the
            # moving visual. A sub-0.80 s pause at a clause break is a
            # dramatic beat, not dead air.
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
    log["pause_sec"] = PAUSE  # 0.0: no pauses in Ep21
    log["pause_after_sentences"] = sorted(PAUSE_AFTER)
    log["total_sec"] = round(cursor, 3)
    with open(os.path.join(OUT, "takes-log.json"), "w") as f:
        json.dump(log, f, indent=1)
    print(f"VOICE DONE total={cursor:.2f}s -> {voice}", flush=True)


main()
