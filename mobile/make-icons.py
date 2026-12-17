"""Replace Capacitor's default launcher icons with the Emect icon.
Run from the mobile/ folder after `npx cap add android`."""
import os, glob
from PIL import Image

SIZES = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
res = "android/app/src/main/res"
src = Image.open("icon.png").convert("RGBA")

# Adaptive-icon XMLs would override the PNGs below, so drop them.
for f in glob.glob(f"{res}/mipmap-anydpi-v26/*.xml"):
    os.remove(f)

for name, px in SIZES.items():
    d = f"{res}/mipmap-{name}"
    os.makedirs(d, exist_ok=True)
    img = src.resize((px, px), Image.LANCZOS)
    for out in ("ic_launcher.png", "ic_launcher_round.png", "ic_launcher_foreground.png"):
        img.save(f"{d}/{out}")
print("icons written")
