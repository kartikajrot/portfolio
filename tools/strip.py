"""Build assets/reel/strip.webp, the film strip's contact sheet: 67 frames of 378 x 180 in rows of 10.

usage: python3 strip.py <photo dir> <subject mask dir> <extra photo dir> <out.webp>
Each photo is cropped to 2.1:1 around its subject (the upper part of the Vision foreground mask, so faces stay in frame),
or around its centre when no subject was found. Photos are spread out so neighbours come from different parts of the list."""
import sys, glob, os, random
from PIL import Image, ImageOps
import numpy as np
P, M, X, OUT = sys.argv[1:5]
CW, CH, COLS, N = 378, 180, 10, 67
files = sorted(glob.glob(f"{P}/*.jpg"))
extra = sorted(glob.glob(f"{X}/*.jpg")) + sorted(glob.glob(f"{X}/*.png"))
random.Random(7).shuffle(extra)
files += extra[: max(0, N - len(files))]
files = files[:N]
order = []
step = 23
i = 0
seen = set()
while len(order) < len(files):
    j = i % len(files)
    while j in seen: j = (j + 1) % len(files)
    seen.add(j); order.append(files[j]); i += step
sheet = Image.new("RGB", (CW * COLS, CH * ((len(order) + COLS - 1) // COLS)), "#222")
for k, f in enumerate(order):
    im = ImageOps.exif_transpose(Image.open(f)).convert("RGB")
    w, h = im.size
    cx, cy = 0.5, 0.42
    mf = f"{M}/{os.path.splitext(os.path.basename(f))[0]}.png"
    if f.startswith(P) and os.path.exists(mf):
        m = np.asarray(Image.open(mf).convert("L").resize((w, h))) > 128
        ys, xs = np.nonzero(m)
        if len(ys) > w * h * 0.01:
            top, bot = ys.min(), ys.max()
            cy = (top + (bot - top) * 0.3) / h
            cx = xs.mean() / w
    r = CW / CH
    if w / h > r: cw, ch = h * r, h
    else: cw, ch = w, w / r
    x0 = min(max(0, cx * w - cw / 2), w - cw); y0 = min(max(0, cy * h - ch / 2), h - ch)
    sheet.paste(im.crop((round(x0), round(y0), round(x0 + cw), round(y0 + ch))).resize((CW, CH), Image.LANCZOS), ((k % COLS) * CW, (k // COLS) * CH))
sheet.save(OUT, quality=82)
sheet.resize((sheet.width // 3, sheet.height // 3)).save(OUT + ".preview.jpg", quality=80)
print(len(order), "frames")
