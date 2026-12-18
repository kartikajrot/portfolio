"""Turn phone photos of sketchbook pages into clean page images for sketchbook3d.js.

Usage: python script/sketches.py <source dir with HEIC/JPG photos> <site dir>

For each photo, in name order:
  1. converts HEIC to JPEG with macOS sips and applies the EXIF orientation,
  2. applies the extra turn listed in TURN (degrees clockwise) for pages photographed sideways or upside down,
  3. crops to the paper: keeps the largest bright region, which drops the desk and the book edge,
  4. flattens the lighting by dividing out a heavily blurred copy (the paper without the ink), so shadows and
     vignetting go and the paper becomes even,
  5. sets black and white points so the ink is dark and the paper light, fades the outer edge to paper so a stray
     book edge never shows, then tints the paper to PAPER,
  6. places the result centred on a PAPER page of the book's 2:3 shape and writes assets/sketches/NN.jpg.
"""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage

PAGE_W, PAGE_H = 1200, 1800
PAPER = np.array([252, 250, 246], dtype=np.float32)
MARGIN = 0.06
TURN = {
    "IMG_6296": 90, "IMG_6297": 90, "IMG_6298": 90, "IMG_6300": 90, "IMG_6306": 90, "IMG_6307": 90, "IMG_6308": 90,
    "IMG_6299": 180, "IMG_6301": 180, "IMG_6302": 180, "IMG_6303": 180, "IMG_6304": 180, "IMG_6305": 180, "IMG_6309": 180,
}


def load(path: Path, tmp: Path) -> Image.Image:
    if path.suffix.lower() == ".heic":
        out = tmp / (path.stem + ".jpg")
        subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "95", str(path), "--out", str(out)], check=True, capture_output=True)
        path = out
    im = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    turn = TURN.get(Path(path).stem, 0)
    return im.rotate(-turn, expand=True) if turn else im


def paper_box(a: np.ndarray) -> tuple[int, int, int, int]:
    small = a[::8, ::8].mean(axis=2)
    bright = small > np.percentile(small, 35) * 0.9
    bright = ndimage.binary_closing(bright, iterations=6)
    lab, n = ndimage.label(bright)
    if n == 0:
        return 0, 0, a.shape[1], a.shape[0]
    big = 1 + int(np.argmax(ndimage.sum(bright, lab, range(1, n + 1))))
    ys, xs = np.where(lab == big)
    pad = 3
    x0, x1 = (xs.min() + pad) * 8, (xs.max() - pad) * 8
    y0, y1 = (ys.min() + pad) * 8, (ys.max() - pad) * 8
    return x0, y0, x1, y1


def clean(im: Image.Image) -> Image.Image:
    a = np.asarray(im, dtype=np.float32)
    x0, y0, x1, y1 = paper_box(a)
    a = a[y0:y1, x0:x1]
    lum = a.mean(axis=2)
    bg = ndimage.grey_closing(lum[::4, ::4], size=(9, 9))
    bg = ndimage.gaussian_filter(bg, 12)
    bg = ndimage.zoom(bg, (lum.shape[0] / bg.shape[0], lum.shape[1] / bg.shape[1]), order=1)[: lum.shape[0], : lum.shape[1]]
    flat = np.clip(lum / np.maximum(bg, 1), 0, 1.2)
    lo, hi = np.percentile(flat, 0.6), np.percentile(flat, 60)
    v = np.clip((flat - lo) / max(hi - lo, 1e-3), 0, 1) ** 1.25
    h, w = v.shape
    edge = max(8, int(min(h, w) * 0.035))
    ry = np.clip(np.minimum(np.arange(h), np.arange(h)[::-1]) / edge, 0, 1)
    rx = np.clip(np.minimum(np.arange(w), np.arange(w)[::-1]) / edge, 0, 1)
    v = 1 - (1 - v) * (np.minimum.outer(ry, rx) ** 0.7)
    out = 22 + v[..., None] * (PAPER - 22)
    return Image.fromarray(out.astype(np.uint8))


def page(im: Image.Image) -> Image.Image:
    canvas = Image.new("RGB", (PAGE_W, PAGE_H), tuple(int(c) for c in PAPER))
    box_w, box_h = int(PAGE_W * (1 - 2 * MARGIN)), int(PAGE_H * (1 - 2 * MARGIN))
    k = min(box_w / im.width, box_h / im.height)
    im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
    canvas.paste(im, ((PAGE_W - im.width) // 2, (PAGE_H - im.height) // 2))
    return canvas


def main() -> None:
    src, site = Path(sys.argv[1]), Path(sys.argv[2])
    out_dir = site / "assets" / "sketches"
    out_dir.mkdir(parents=True, exist_ok=True)
    photos = sorted(p for p in src.iterdir() if p.suffix.lower() in {".heic", ".jpg", ".jpeg", ".png"})
    with tempfile.TemporaryDirectory() as t:
        for i, p in enumerate(photos, 1):
            page(clean(load(p, Path(t)))).save(out_dir / f"{i:02d}.jpg", quality=86, optimize=True, progressive=True)
            print(f"{p.name} -> {i:02d}.jpg")


if __name__ == "__main__":
    main()
