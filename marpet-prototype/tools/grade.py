"""Natural photographic correction for genuine Marpet photographs (Rev 3).

Replaces the heavy cinematic grade and the navy colour overlay with the kind of correction a
photographer makes before publishing: neutral white balance, corrected exposure and contrast,
red resin floors and cyan belts toned down (not removed), gentle local contrast so brushed steel
reads as steel, and a slight warmth. Nothing in the pictures is added, removed or moved.

Images are written at their native size. Nothing is enlarged here: layouts size them to suit.

Also cuts three crops from IMG_0272 (the brushed side panel of a Marpet conveyor):
  steel-macro.webp           the panel, for the opening close-up
  steel-macro-portrait.webp  the panel's reflection band, for phones
  steel-sheet.webp           the panel turned upright, used as a real steel sheet that crosses
                             the service photographs
  IMG_0272-square.webp       a square crop for the phone hero

Run from the prototype folder:  python3 tools/grade.py
Needs Pillow and numpy. Writes site/assets/img/true/.
"""
import glob, os
import numpy as np
from PIL import Image, ImageFilter

SRC = 'site/assets/img/'
OUT = 'site/assets/img/true/'
os.makedirs(OUT, exist_ok=True)


def to_np(im): return np.asarray(im.convert('RGB'), dtype=np.float32) / 255.0
def to_im(a): return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
def lum(a): return 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]


def correct(im, warmth=1.0, vignette=0.1):
    a = to_np(im)
    L = lum(a)
    mx, mn = a.max(-1), a.min(-1)
    sat = (mx - mn) / (mx + 1e-5)
    # white balance: neutral on the low-saturation mid tones (steel, walls, fixings)
    m = (sat < 0.2) & (L > 0.22) & (L < 0.92)
    if m.sum() > 500:
        mean = a[m].mean(0)
        gains = mean.mean() / mean
        a = a * np.clip(gains, 0.85, 1.18)
    a = a * np.array([1.015, 1.0, 0.985]) ** warmth
    # red and pink resin floors: keep them, but quieter
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a.max(-1), a.min(-1); sat = (mx - mn) / (mx + 1e-5)
    red = np.clip((r - np.maximum(g, b)) * 3.0, 0, 1) * np.clip(sat * 2, 0, 1)
    L = lum(a)[..., None]
    a = a + (L - a) * red[..., None] * 0.45
    a = a * (1 - red[..., None] * 0.08)
    cyan = np.clip((b - r) * 2.2, 0, 1) * np.clip(sat * 1.5, 0, 1)
    L = lum(a)[..., None]
    a = a + (L - a) * cyan[..., None] * 0.22
    # levels from the picture itself, then a gentle S curve
    L = lum(a)
    lo, hi = np.percentile(L, 0.5), np.percentile(L, 99.6)
    a = np.clip((a - lo) / max(hi - lo, 0.2), 0, 1) * 0.97 + 0.012
    med = np.median(lum(a))
    gamma = np.log(0.40) / np.log(max(min(med, 0.85), 0.08))
    a = np.clip(a, 0, 1) ** np.clip(gamma, 0.75, 1.45)
    a = a + (a * a * (3 - 2 * a) - a) * 0.22
    # slight fall-off towards the edges
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((xx / w - 0.5) / 0.7) ** 2 + ((yy / h - 0.5) / 0.7) ** 2)
    a = a * (1 - vignette * np.clip(d - 0.45, 0, 1) ** 1.5)[..., None]
    out = to_im(a)
    # local contrast for steel, then fine sharpening
    out = out.filter(ImageFilter.UnsharpMask(radius=max(6, w // 60), percent=16, threshold=0))
    return out.filter(ImageFilter.UnsharpMask(radius=1.0, percent=35, threshold=2))


def save(im, name, q=84):
    im.save(OUT + name, quality=q, method=6)
    print(f'{name:34s} {im.size[0]:5d} x {im.size[1]:<5d} {os.path.getsize(OUT + name) // 1024:4d} KB')


for f in sorted(glob.glob(SRC + '*.jpg')):
    name = os.path.basename(f)
    if name.startswith('logo'): continue
    save(correct(Image.open(f)), name.rsplit('.', 1)[0] + '.webp')

p272 = correct(Image.open(SRC + 'IMG_0272.jpg'))
save(p272.crop((190, 300, 1010, 600)), 'steel-macro.webp', 88)
save(p272.crop((400, 296, 700, 606)), 'steel-macro-portrait.webp', 88)
save(p272.crop((215, 342, 985, 568)).rotate(90, expand=True), 'steel-sheet.webp', 86)
save(p272.crop((200, 90, 790, 680)), 'IMG_0272-square.webp', 86)
