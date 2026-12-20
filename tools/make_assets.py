#!/usr/bin/env python3
"""Generates all PNG assets: 10 seamless backgrounds, icon, cover."""
import math, random, os
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets")
os.makedirs(OUT, exist_ok=True)
W, H = 512, 640  # seamless horizontally


def grad(img, top, bot, y0=0, y1=None):
    d = ImageDraw.Draw(img)
    y1 = y1 or img.height
    for y in range(y0, y1):
        t = (y - y0) / max(1, y1 - y0 - 1)
        c = tuple(int(top[i] + (bot[i] - top[i]) * t) for i in range(3))
        d.line([(0, y), (img.width, y)], fill=c)


def wrap(fn, x, *a):
    """call fn at x and wrapped copies so the tile is seamless"""
    for o in (-W, 0, W):
        fn(x + o, *a)


def pagoda(d, x, y, w, col, tiers=3):
    th = w * 0.35
    for i in range(tiers):
        ww = w * (1 - i * 0.22)
        yy = y - i * th
        d.polygon([(x - ww / 2 - 8, yy), (x + ww / 2 + 8, yy), (x + ww / 2 - 4, yy - th * 0.45), (x - ww / 2 + 4, yy - th * 0.45)], fill=col)
        d.rectangle([x - ww / 2 + 6, yy, x + ww / 2 - 6, yy + th * 0.55], fill=col)
    d.polygon([(x - 3, y - tiers * th), (x + 3, y - tiers * th), (x, y - tiers * th - 24)], fill=col)


def cloud(d, x, y, s, col):
    for dx, dy, r in [(0, 0, 26), (28, -10, 32), (60, 0, 26), (30, 8, 28)]:
        d.ellipse([x + dx * s - r * s, y + dy * s - r * s, x + dx * s + r * s, y + dy * s + r * s], fill=col)


def lantern(d, x, y, col=(255, 90, 60), glow=True):
    d.line([(x, y - 30), (x, y - 10)], fill=(40, 20, 20), width=2)
    d.ellipse([x - 10, y - 12, x + 10, y + 14], fill=col)
    d.rectangle([x - 5, y - 14, x + 5, y - 10], fill=(60, 30, 20))


def low(img, f):
    """pixelate: downscale by f then nearest upscale"""
    s = img.resize((img.width // f, img.height // f), Image.BILINEAR)
    return s.resize(img.size, Image.NEAREST)


def save(img, name):
    img.convert("RGB").save(os.path.join(OUT, name))


# 1 pixel + light -------------------------------------------------------
def bg_pixel():
    img = Image.new("RGB", (W, H)); grad(img, (60, 30, 90), (255, 140, 70), 0, 460)
    d = ImageDraw.Draw(img)
    d.ellipse([W / 2 - 90, 250, W / 2 + 90, 430], fill=(255, 210, 90))
    for i in range(0, 520, 18):
        d.rectangle([0, 400 + i // 3, W, 400 + i // 3 + 2], fill=(150, 60, 90))
    for x, w in [(60, 90), (260, 110), (430, 80)]:
        wrap(lambda xx, ww: pagoda(d, xx, 420, ww, (70, 30, 80)), x, w)
    for x in (150, 350):
        wrap(lambda xx: lantern(d, xx, 200), x)
    d.rectangle([0, 420, W, H], fill=(60, 25, 70))
    random.seed(1)
    for _ in range(40):
        x, y = random.randint(0, W), random.randint(0, 220)
        d.rectangle([x, y, x + 2, y + 2], fill=(255, 240, 200))
    return low(img, 3)


# 2 cel shaded -----------------------------------------------------------
def bg_cel():
    img = Image.new("RGB", (W, H)); grad(img, (120, 205, 245), (210, 245, 250), 0, 330)
    d = ImageDraw.Draw(img)
    for x, y, s in [(70, 110, 1.2), (330, 70, 1.0), (200, 200, 0.8)]:
        wrap(lambda xx, yy, ss: cloud(d, xx, yy, ss, (255, 255, 255)), x, y, s)
    grad(img, (40, 190, 200), (20, 120, 160), 330, H)
    d = ImageDraw.Draw(img)
    for x in (120, 400):
        wrap(lambda xx: (d.ellipse([xx - 70, 300, xx + 70, 360], fill=(255, 170, 190)), pagoda(d, xx, 320, 60, (220, 80, 80))), x)
    # koinobori garland
    cols = [(255, 120, 80), (90, 170, 255), (255, 210, 70), (255, 100, 160)]
    for i in range(0, W, 64):
        d.line([(i, 40), (i + 64, 60)], fill=(80, 60, 60), width=2)
        d.polygon([(i + 20, 50), (i + 44, 54), (i + 36, 90)], fill=cols[(i // 64) % 4], outline=(40, 30, 50))
    for y in range(360, H, 22):
        for x in range(0, W, 48):
            d.arc([x + (y % 44), y, x + 30 + (y % 44), y + 12], 200, 340, fill=(190, 245, 245), width=2)
    return img


# 3 realistic (rain, blur) -----------------------------------------------
def bg_real():
    img = Image.new("RGB", (W, H)); grad(img, (18, 28, 44), (60, 80, 100), 0, H)
    d = ImageDraw.Draw(img)
    for x, w in [(100, 130), (380, 150)]:
        wrap(lambda xx, ww: pagoda(d, xx, 470, ww, (14, 20, 30), 3), x, w)
    d.rectangle([0, 470, W, H], fill=(22, 30, 40))
    for x in (230, 470):
        wrap(lambda xx: d.ellipse([xx - 8, 120, xx + 8, 140], fill=(255, 150, 70)), x)
    img = img.filter(ImageFilter.GaussianBlur(4))
    g = Image.new("RGB", (W, H), (0, 0, 0)); gd = ImageDraw.Draw(g)
    for x in (230, 470, -42):
        gd.ellipse([x - 40, 90, x + 40, 170], fill=(120, 60, 20))
    g = g.filter(ImageFilter.GaussianBlur(20))
    from PIL import ImageChops
    return ImageChops.add(img, g)


# 4 hand painted -----------------------------------------------------------
def bg_hand():
    img = Image.new("RGB", (W, H)); grad(img, (40, 70, 70), (120, 150, 120), 0, H)
    d = ImageDraw.Draw(img)
    for x, w in [(120, 150), (400, 120)]:
        wrap(lambda xx, ww: pagoda(d, xx, 430, ww, (50, 60, 55), 4), x, w)
    for x in range(30, W, 90):
        wrap(lambda xx: lantern(d, xx, 190 + (xx % 70), (250, 120, 50)), x)
    d.rectangle([0, 430, W, H], fill=(60, 80, 62))
    random.seed(4)
    for _ in range(3000):
        x, y = random.randint(0, W), random.randint(0, H)
        v = random.randint(-14, 14)
        c = img.getpixel((min(x, W - 1), min(y, H - 1)))
        d.ellipse([x, y, x + 4, y + 2], fill=tuple(max(0, min(255, k + v)) for k in c))
    return img.filter(ImageFilter.SMOOTH)


# 5 voxel ---------------------------------------------------------------------
def bg_voxel():
    img = Image.new("RGB", (W, H)); grad(img, (170, 215, 255), (255, 230, 240), 0, 360)
    d = ImageDraw.Draw(img)
    random.seed(5)
    B = 32
    for gx in range(0, W, B):
        h = random.randint(2, 5)
        for k in range(h):
            c = random.choice([(255, 150, 190), (255, 175, 205), (240, 120, 170)])
            y = 230 - k * B + B
            d.rectangle([gx, y, gx + B - 1, y + B - 1], fill=c)
            d.rectangle([gx, y, gx + B - 1, y + 4], fill=tuple(min(255, v + 25) for v in c))
    for gx in range(0, W, B):
        for gy in range(360, H, B):
            c = (90, 200, 230) if (gx + gy) // B % 2 else (110, 215, 240)
            d.rectangle([gx, gy, gx + B - 1, gy + B - 1], fill=c)
    return img


# 6 neon -------------------------------------------------------------------------
def bg_neon():
    img = Image.new("RGB", (W, H), (4, 2, 14)); d = ImageDraw.Draw(img)
    d.ellipse([W / 2 - 100, 200, W / 2 + 100, 400], outline=(255, 60, 170), width=3)
    for i in range(6):
        d.line([(0, 400 + i * 40), (W, 400 + i * 40)], fill=(60, 220, 255), width=2)
    for i in range(-8, 9):
        d.line([(W / 2 + i * 20, 400), (W / 2 + i * 120, H)], fill=(60, 220, 255), width=1)
    for x, w in [(100, 90), (330, 110)]:
        wrap(lambda xx, ww: pagoda(d, xx, 400, ww, (4, 2, 14)), x, w)
    layer = Image.new("RGB", (W, H), (0, 0, 0)); ld = ImageDraw.Draw(layer)
    for x, w in [(100, 90), (330, 110)]:
        wrap(lambda xx, ww: (pagoda(ld, xx, 400, ww, (255, 60, 170))), x, w)
    layer = layer.filter(ImageFilter.GaussianBlur(5))
    from PIL import ImageChops
    return ImageChops.add(img, layer)


# 7 8-bit -------------------------------------------------------------------------
def bg_8bit():
    img = Image.new("RGB", (W // 4, H // 4), (92, 148, 252)); d = ImageDraw.Draw(img)
    w, h = img.size
    for x, y in [(15, 20), (80, 40)]:
        d.rectangle([x, y, x + 24, y + 8], fill=(255, 255, 255)); d.rectangle([x + 6, y - 4, x + 18, y], fill=(255, 255, 255))
    for x in range(-10, w, 60):
        d.polygon([(x, 100), (x + 30, 60), (x + 60, 100)], fill=(120, 110, 200))
        d.polygon([(x + 22, 68), (x + 30, 60), (x + 38, 68)], fill=(255, 255, 255))
    d.rectangle([0, 100, w, h], fill=(0, 168, 0))
    for x in range(0, w, 16):
        d.rectangle([x + 4, 70, x + 8, 130], fill=(0, 120, 20)); d.rectangle([x + 4, 70, x + 5, 130], fill=(120, 220, 80))
    return img.resize((W, H), Image.NEAREST)


# 8 strategy map -----------------------------------------------------------------
def bg_strategy():
    img = Image.new("RGB", (W, H), (170, 120, 70)); d = ImageDraw.Draw(img)
    for gy in range(0, H + 64, 32):
        for gx in range(0, W + 64, 64):
            ox = 32 if (gy // 32) % 2 else 0
            x, y = gx + ox, gy
            c = (186, 140, 88) if ((gx // 64) + (gy // 32)) % 2 else (160, 112, 66)
            d.polygon([(x, y - 16), (x + 32, y), (x, y + 16), (x - 32, y)], fill=c, outline=(110, 74, 44))
    random.seed(8)
    for _ in range(14):
        x, y = random.randint(0, W), random.randint(0, H)
        c = random.choice([(210, 80, 30), (230, 140, 30), (180, 50, 30)])
        wrap(lambda xx: (d.ellipse([xx - 18, y - 22, xx + 18, y + 8], fill=c), d.rectangle([xx - 3, y + 6, xx + 3, y + 24], fill=(80, 50, 30))), x)
    return img


# 9 90s 3D ---------------------------------------------------------------------------
def bg_90s():
    img = Image.new("RGB", (W // 2, H // 2)); grad(img, (60, 40, 120), (230, 120, 160))
    d = ImageDraw.Draw(img)
    w, h = img.size
    d.ellipse([w * 0.58, 30, w * 0.58 + 70, 100], fill=(255, 240, 170))
    # low-poly cat head
    cx, cy = w // 2, 170
    d.polygon([(cx - 70, cy), (cx - 60, cy - 70), (cx - 25, cy - 30), (cx + 25, cy - 30), (cx + 60, cy - 70), (cx + 70, cy), (cx + 45, cy + 60), (cx - 45, cy + 60)], fill=(150, 100, 90))
    d.polygon([(cx - 25, cy - 30), (cx + 25, cy - 30), (cx, cy + 20)], fill=(185, 130, 110))
    d.polygon([(cx - 70, cy), (cx - 25, cy - 30), (cx, cy + 20), (cx - 45, cy + 60)], fill=(120, 80, 80))
    d.rectangle([0, h - 70, w, h], fill=(70, 50, 110))
    random.seed(9)
    for _ in range(40):
        d.point((random.randint(0, w), random.randint(0, 100)), fill=(255, 255, 255))
    return img.resize((W, H), Image.NEAREST)


# 10 green LCD -----------------------------------------------------------------------
LCD = [(15, 56, 15), (48, 98, 48), (139, 172, 15), (155, 188, 15)]


def bg_lcd():
    img = Image.new("RGB", (W // 4, H // 4), LCD[3]); d = ImageDraw.Draw(img)
    w, h = img.size
    d.ellipse([w * 0.55, 20, w * 0.55 + 30, 50], outline=LCD[1], width=1)
    for x, tw in [(20, 30), (80, 36)]:
        for t in range(3):
            d.polygon([(x - tw // 2 + t * 4, 110 - t * 12), (x + tw // 2 - t * 4, 110 - t * 12), (x, 100 - t * 12)], outline=LCD[1])
        d.line([(x, 70), (x, 110)], fill=LCD[1])
    d.line([(0, 112), (w, 112)], fill=LCD[1])
    return img.resize((W, H), Image.NEAREST)


def icon():
    s = 512
    img = Image.new("RGB", (s, s)); grad(img, (60, 30, 90), (255, 140, 70))
    d = ImageDraw.Draw(img)
    o, w, n = (255, 130, 40), (255, 245, 230), (30, 30, 70)
    d.polygon([(110, 120), (170, 40), (230, 140)], fill=o); d.polygon([(402, 120), (342, 40), (282, 140)], fill=o)
    d.ellipse([90, 110, 422, 400], fill=o)
    d.polygon([(256, 400), (130, 300), (160, 230), (256, 280), (352, 230), (382, 300)], fill=w)
    d.rectangle([90, 180, 422, 225], fill=(40, 70, 160))
    for ex in (190, 322):
        d.ellipse([ex - 18, 255, ex + 18, 300], fill=n)
    d.ellipse([236, 325, 276, 355], fill=n)
    d.ellipse([200, 410, 312, 500], fill=(255, 205, 80))
    return img


def cover(bgs):
    c = Image.new("RGB", (5 * 180, 2 * 320), (10, 8, 30))
    for i, b in enumerate(bgs):
        t = b.crop((0, 0, 360, 640)).resize((180, 320))
        c.paste(t, ((i % 5) * 180, (i // 5) * 320))
    return c


if __name__ == "__main__":
    items = [("bg_1_pixel.png", bg_pixel), ("bg_2_cel.png", bg_cel), ("bg_3_real.png", bg_real), ("bg_4_hand.png", bg_hand),
             ("bg_5_voxel.png", bg_voxel), ("bg_6_neon.png", bg_neon), ("bg_7_8bit.png", bg_8bit), ("bg_8_strategy.png", bg_strategy),
             ("bg_9_90s.png", bg_90s), ("bg_10_lcd.png", bg_lcd)]
    made = []
    for name, fn in items:
        im = fn(); save(im, name); made.append(im); print("ok", name, im.size)
    icon().save(os.path.join(OUT, "icon.png"))
    cover(made).save(os.path.join(OUT, "cover.png"))
    print("done")
