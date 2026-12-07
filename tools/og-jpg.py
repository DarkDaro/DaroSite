#!/usr/bin/env python3
"""OG-обложки JPG 1200x630 из существующих пластин assets/art/*-1280.webp.
Мессенджеры и соцсети (Telegram, VK, WhatsApp) не показывают WebP в og:image.
Выход: assets/art/og/<file>-1200x630.jpg"""
import subprocess, pathlib, sys

ART = pathlib.Path("assets/art")
OG = ART / "og"
OG.mkdir(exist_ok=True)

W, H = 1200, 630
files = sorted({p.name.rsplit("-", 1)[0] for p in ART.glob("*-1280.webp")})
print("plates:", len(files))
for f in files:
    src = ART / f"{f}-1280.webp"
    dst = OG / f"{f}-1200x630.jpg"
    if dst.exists():
        continue
    # cover: масштаб по большей стороне, затем центр-кроп
    vf = (f"scale={W}:{H}:force_original_aspect_ratio=increase,"
          f"crop={W}:{H}")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src),
                    "-vf", vf, "-frames:v", "1", "-q:v", "4", str(dst)],
                   check=True)
    print("OK", dst.name)
