"""Generate PWA icons for Top-Record (emerald rounded square + TR monogram)."""
from PIL import Image, ImageDraw, ImageFont

SIZES = {"icon-192.png": 192, "icon-512.png": 512, "maskable-512.png": 512, "apple-touch-icon.png": 180}
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
EMERALD = (5, 150, 105)  # emerald-600
DARK = (6, 78, 59)       # emerald-900
OUT = "/home/z/my-project/public/icons/"

import os
os.makedirs(OUT, exist_ok=True)

for name, size in SIZES.items():
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    radius = int(size * 0.18)
    # subtle gradient look: two-tone rounded square
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=EMERALD)
    d.rounded_rectangle([0, int(size * 0.62), size - 1, size - 1], radius=radius, fill=DARK)
    d.rounded_rectangle([0, 0, size - 1, int(size * 0.62)], radius=radius, fill=EMERALD)
    # monogram TR
    font = ImageFont.truetype(FONT, int(size * 0.42))
    text = "TR"
    bbox = d.textbbox((0, 0), text, font=font)
    w = bbox[2] - bbox[0]
    h = bbox[3] - bbox[1]
    x = (size - w) / 2 - bbox[0]
    y = (size - h) / 2 - bbox[1]
    d.text((x, y), text, font=font, fill=(255, 255, 255, 255))
    # scissors hint: small white circle bottom
    r = int(size * 0.09)
    cx, cy = size // 2, int(size * 0.8)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 255, 230))
    d.ellipse([cx - int(r * 0.55), cy - int(r * 0.55), cx + int(r * 0.55), cy + int(r * 0.55)], fill=EMERALD)
    img.save(OUT + name)
    print("OK", name, size)

print("icons done")
