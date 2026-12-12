#!/usr/bin/env python3
"""Ep31 v2 half-scale QC: stills per beat + contact sheet + frozen gate
+ colour check (STYLE.md §8 self-check items 1, 3, 4, 5).

Colour check: a pixel counts as VIOLATION if it is saturated (S > 0.25)
and its hue is NOT red (H outside 0-20 deg / 340-360 deg). Red #FF4A2E
has H ~= 8 deg. Greyscale photos, paper #E4E0D4 (S ~= 0.07) and grey
type pass. Any colour plate leaking through (or the NASA video if its
CSS greyscale filter failed) shows up as a high violation fraction.
"""
import os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw

SRC = sys.argv[1] if len(sys.argv) > 1 else "/tmp/ep31v2-qc-half.mp4"
OUT = sys.argv[2] if len(sys.argv) > 2 else ".qc-ep31v2/half"
os.makedirs(OUT, exist_ok=True)
os.makedirs(f"{OUT}/stills1fps", exist_ok=True)

def sh(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print("FAILED:", " ".join(cmd), "\n", r.stderr[-1500:]); sys.exit(1)
    return r

# --- 1 fps frames -----------------------------------------------------------
sh(["ffmpeg", "-y", "-v", "error", "-i", SRC, "-vf", "fps=1",
    f"{OUT}/stills1fps/f%04d.jpg"])
frames = sorted(os.listdir(f"{OUT}/stills1fps"))
print(f"1fps frames: {len(frames)}")

# --- frozen gate: mean abs diff between consecutive 1fps frames ------------
prev = None
diffs = []
for f in frames:
    g = np.asarray(Image.open(f"{OUT}/stills1fps/{f}").convert("L"), dtype=np.float64)
    if prev is not None:
        diffs.append(float(np.mean(np.abs(g - prev))))
    prev = g
diffs = np.array(diffs)
print(f"frozen gate (1 fps, half-scale): min={diffs.min():.2f} at t={int(np.argmin(diffs))+1}s  "
      f"mean={diffs.mean():.2f}  zeros(<0.5)={int((diffs < 0.5).sum())}")
for t, d in enumerate(diffs, start=1):
    if d < 5.0:
        print(f"  low-diff t={t}s: {d:.2f}")

# --- colour check -----------------------------------------------------------
def violation_fraction(path):
    """A pixel counts as coloured only if its ABSOLUTE chroma is large
    (c > 0.12 in 0-1, i.e. > 30 levels). A ratio-only test (S > 0.25) is
    meaningless on near-black pixels: JPEG chroma noise on #0B0C0E /
    #141619 panels (value ~20/255) produces S ~= 0.3-0.4 while the pixel
    is perceptually black. The red accent #FF4A2E has c = 0.82."""
    im = np.asarray(Image.open(path).convert("RGB"), dtype=np.float64) / 255.0
    mx, mn = im.max(axis=2), im.min(axis=2)
    c = mx - mn
    r, g, b = im[:, :, 0], im[:, :, 1], im[:, :, 2]
    with np.errstate(divide="ignore", invalid="ignore"):
        h_r = (60 * ((g - b) / np.maximum(c, 1e-9)) + 360) % 360
        h_g = (60 * ((b - r) / np.maximum(c, 1e-9)) + 120) % 360
        h_b = (60 * ((r - g) / np.maximum(c, 1e-9)) + 240) % 360
    h = np.select([mx == r, mx == g, mx == b], [h_r, h_g, h_b], default=0.0)
    coloured = c > 0.12
    red = ((h <= 20) | (h >= 340)) & coloured
    viol = coloured & ~red
    return float(viol.mean()), float(red.mean()), float(coloured.mean())

worst = []
for i, f in enumerate(frames):
    v, r, s = violation_fraction(f"{OUT}/stills1fps/{f}")
    worst.append((v, i, r, s))
worst.sort(reverse=True)
print("colour check (violation = coloured non-red pixels, abs chroma > 0.12; gate: max < 0.5%):")
for v, i, r, s in worst[:6]:
    print(f"  t={i}s: violation={v*100:.3f}%  red={r*100:.2f}%  coloured={s*100:.2f}%")
print(f"  max violation: {worst[0][0]*100:.3f}% at t={worst[0][1]}s")

# --- beat stills + contact sheet --------------------------------------------
BEATS = [(2, "A-photo"), (6, "A-dead"), (12, "B-rewind"), (16, "C-row1"),
         (19, "C-testimony"), (22, "C-monoun"), (27, "D-report"),
         (32, "D-schematic"), (36.5, "E-T+0"), (38, "E-chart"),
         (42, "E-map-video"), (44.5, "E-plan"), (48, "F-verdict"),
         (52, "F-known-unk"), (57, "F-evidence-map"), (60.5, "tail-loopback")]
tiles = []
for t, name in BEATS:
    out = f"{OUT}/still-{name}.jpg"
    sh(["ffmpeg", "-y", "-v", "error", "-ss", str(t), "-i", SRC,
        "-frames:v", "1", out])
    im = Image.open(out).convert("RGB")
    im.thumbnail((270, 480))
    tiles.append((name, t, im))

cols, rows = 4, 4
W, H = 270, 480 + 28
sheet = Image.new("RGB", (cols * W, rows * H), (10, 10, 12))
dr = ImageDraw.Draw(sheet)
for k, (name, t, im) in enumerate(tiles):
    x, y = (k % cols) * W, (k // cols) * H
    sheet.paste(im, (x, y))
    dr.text((x + 6, y + 484), f"t={t}s {name}", fill=(255, 255, 255))
sheet.save(f"{OUT}/contact-sheet.jpg", quality=88)
print(f"contact sheet: {OUT}/contact-sheet.jpg ({len(tiles)} stills)")
print("DONE")
