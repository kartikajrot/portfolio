import sys
from PIL import Image, ImageOps, ImageFilter, ImageEnhance
P, M, O = sys.argv[1:4]
W, H = 1600, 1000
def load(f):
    return ImageOps.exif_transpose(Image.open(f"{P}/{f}")).convert("RGB")
def comp(name, f, mask, fx=0.5, fy=0.5, zoom=1.0, place=0.5, grade=None):
    """Fill a 16:10 frame. Landscape sources are cropped around (fx, fy); portrait ones sit at
    horizontal `place` over a blurred, darkened copy of themselves, and the mask follows the same geometry."""
    im = load(f)
    mk = Image.open(f"{M}/{mask}").convert("L") if mask else None
    t = 0.035
    box = (round(im.width * t), round(im.height * 0.01), round(im.width * (1 - t)), round(im.height * 0.99))
    im = im.crop(box)
    if mk: mk = mk.crop(box)
    iw, ih = im.size
    if iw / ih >= W / H * 0.9:
        s = max(W / iw, H / ih) * zoom
        nw, nh = round(iw * s), round(ih * s)
        x0 = min(max(0, round(nw * fx - W / 2)), nw - W); y0 = min(max(0, round(nh * fy - H / 2)), nh - H)
        out = im.resize((nw, nh), Image.LANCZOS).crop((x0, y0, x0 + W, y0 + H))
        om = mk.resize((nw, nh), Image.LANCZOS).crop((x0, y0, x0 + W, y0 + H)) if mk else None
    else:
        s = H / ih * zoom
        nw, nh = round(iw * s), round(ih * s)
        y0 = min(max(0, round(nh * fy - H / 2)), nh - H)
        fg = im.resize((nw, nh), Image.LANCZOS).crop((0, y0, nw, y0 + H))
        import numpy as np
        x = round(W * place - nw / 2)
        bg = Image.new("RGB", (W, H))
        left = fg.crop((0, 0, 6, H)).resize((max(1, x + 40), H))
        right = fg.crop((nw - 6, 0, nw, H)).resize((max(1, W - x - nw + 40), H))
        bg.paste(fg, (x, 0)); bg.paste(left, (0, 0)); bg.paste(right, (x + nw - 40, 0))
        bg = bg.filter(ImageFilter.GaussianBlur(18))
        F = 160
        ramp = np.ones(nw, dtype=np.float32)
        ramp[:F] = np.linspace(0, 1, F) ** 1.5; ramp[-F:] = np.minimum(ramp[-F:], np.linspace(1, 0, F) ** 1.5)
        if x <= 0: ramp[:F] = 1
        if x + nw >= W: ramp[-F:] = 1
        feather = Image.fromarray(np.tile((ramp * 255).astype(np.uint8), (H, 1)), "L")
        out = bg.copy(); out.paste(fg, (x, 0), feather)
        om = None
        if mk:
            om = Image.new("L", (W, H), 0)
            om.paste(mk.resize((nw, nh), Image.LANCZOS).crop((0, y0, nw, y0 + H)), (x, 0))
    if grade:
        out = ImageEnhance.Color(out).enhance(grade[0]); out = ImageEnhance.Contrast(out).enhance(grade[1])
    out.save(f"{O}/kcover/{name}.jpg", quality=84)
    if om:
        rgba = Image.new("RGBA", om.size, (0, 0, 0, 0)); rgba.putalpha(om)
        rgba.save(f"{O}/kcover/{name}-mask.png", optimize=True)
# comp("france", "3.png", None, fx=0.5, fy=0.5, grade=(1.05, 1.05))
comp("berlin", "15.png", "15-png.png", fy=0.36, zoom=1.55, place=0.62)
comp("akelius", "12.png", "12-png.png", fy=0.42, zoom=1.0, place=0.5, grade=(1.1, 1.05))
comp("diconium", "2.jpg", "2-jpg.png", fy=0.42, zoom=1.0, place=0.46)
# comp("bonus", "7.png", "7-png.png", fy=0.55, zoom=1.0, place=0.66, grade=(1.05, 1.04))
for src, dst, size in [("11.png", "sitting", 900), ("4.jpg", "dance", 900), ("3.jpg", "castle", 900)]:
    im = load(src); im.thumbnail((size, size * 1.6)); im.save(f"{O}/photos/{dst}.jpg", quality=84)
