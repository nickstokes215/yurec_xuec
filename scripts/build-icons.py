#!/usr/bin/env python3
# Иконки лаунчера из public/icons/comedy.jpg и horror.jpg.
# Зачем: лаунчер режет холст 108dp кругом, скруглением или каплей.
# На телефоне круг больше ключа 72dp: при посадке «вверх» макушка срезалась,
# а под «Жизнь Юрца» оставалась пустая полоса ковра. Кадр опущен вниз ровно
# настолько, чтобы голова вошла в этот круг, а буквы ещё не касались низа.
# Края дорисовываются зеркалом ковра или тьмы, без второй рожи и без белого поля.
# Старый квадрат 48dp остаётся целым постером: там маски нет.
# Уведомления берут drawable/ic_launcher.png, не адаптивный xml.
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "android", "app", "src", "main", "res")
WWW = os.path.join(ROOT, "android", "app", "src", "main", "assets", "www")

# Плотность → сторона старой иконки (48dp) и сторона адаптивного холста (108dp).
DENSITY = {
    "mdpi": (48, 108),
    "hdpi": (72, 162),
    "xhdpi": (96, 216),
    "xxhdpi": (144, 324),
    "xxxhdpi": (192, 432),
}

# Доля холста и сдвиг сверху. 2.03 держала кадр у верхнего края — макушка вылезала.
# 0.10 и 0.08 опускают рисунок: голова в круге, подпись ещё с запасом снизу.
LAYOUT = {
    "comedy": (0.76, 0.10),
    "horror": (0.76, 0.08),
}


def cover(src, side):
    im = src.convert("RGB")
    w, h = im.size
    scale = max(side / float(w), side / float(h))
    nw, nh = int(round(w * scale)), int(round(h * scale))
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    left, top = (nw - side) // 2, (nh - side) // 2
    return im.crop((left, top, left + side, top + side))


def plate(src, side, scale, oy_frac):
    # Резкий постер. Поля — зеркало края: ковёр и тьма продолжаются, рожа не двоится.
    art_side = max(8, int(round(side * scale)))
    art = src.convert("RGB").resize((art_side, art_side), Image.Resampling.LANCZOS)
    ox = (side - art_side) // 2
    oy = int(round(side * oy_frac))
    bg = Image.new("RGB", (side, side))
    bg.paste(art, (ox, oy))
    band = max(4, int(art_side * 0.07))
    if oy > 0:
        strip = art.crop((0, 0, art_side, band)).transpose(Image.FLIP_TOP_BOTTOM)
        y = oy
        while y > 0:
            hh = min(band, y)
            bg.paste(strip.crop((0, band - hh, art_side, band)), (ox, y - hh))
            y -= hh
    bottom = oy + art_side
    if bottom < side:
        strip = art.crop((0, art_side - band, art_side, art_side)).transpose(Image.FLIP_TOP_BOTTOM)
        y = bottom
        while y < side:
            hh = min(band, side - y)
            bg.paste(strip.crop((0, 0, art_side, hh)), (ox, y))
            y += hh
    if ox > 0:
        left = bg.crop((ox, 0, min(side, ox + band), side)).transpose(Image.FLIP_LEFT_RIGHT)
        bw = left.size[0]
        x = ox
        while x > 0:
            ww = min(bw, x)
            bg.paste(left.crop((bw - ww, 0, bw, side)), (x - ww, 0))
            x -= ww
        src_right = ox + art_side
        if src_right < side:
            rx0 = max(0, src_right - band)
            right = bg.crop((rx0, 0, min(side, src_right), side)).transpose(Image.FLIP_LEFT_RIGHT)
            rw = right.size[0]
            x = src_right
            while x < side:
                ww = min(rw, side - x)
                bg.paste(right.crop((0, 0, ww, side)), (x, 0))
                x += ww
    return bg


def circle(im):
    from PIL import ImageDraw
    out = im.convert("RGBA")
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).ellipse((0, 0, im.size[0] - 1, im.size[1] - 1), fill=255)
    out.putalpha(mask)
    return out


def save(im, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, "PNG", optimize=True)


def main():
    arts = {
        "comedy": Image.open(os.path.join(ROOT, "public", "icons", "comedy.jpg")),
        "horror": Image.open(os.path.join(ROOT, "public", "icons", "horror.jpg")),
    }
    for density, (legacy, adaptive) in DENSITY.items():
        folder = os.path.join(RES, "mipmap-" + density)
        for name, src in arts.items():
            scale, oy = LAYOUT[name]
            # Квадрат без маски: весь оригинал, текст и так виден.
            save(cover(src, legacy), os.path.join(folder, "ic_launcher_%s.png" % name))
            laid_legacy = plate(src, legacy, scale, oy)
            # Круг: та же посадка, что у адаптивной, иначе надпись снова срежется.
            save(circle(laid_legacy), os.path.join(folder, "ic_launcher_%s_round.png" % name))
            laid = plate(src, adaptive, scale, oy)
            save(laid, os.path.join(folder, "ic_launcher_%s_bg.png" % name))
            save(laid, os.path.join(folder, "ic_launcher_%s_fg.png" % name))
        save(cover(arts["comedy"], legacy), os.path.join(folder, "ic_launcher.png"))
        save(circle(plate(arts["comedy"], legacy, *LAYOUT["comedy"])), os.path.join(folder, "ic_launcher_round.png"))
    save(cover(arts["comedy"], 192), os.path.join(RES, "drawable", "ic_launcher.png"))
    # Сайт. maskable режет круг так же, как лаунчер.
    save(plate(arts["comedy"], 192, *LAYOUT["comedy"]), os.path.join(WWW, "icon-192.png"))
    save(plate(arts["comedy"], 512, *LAYOUT["comedy"]), os.path.join(WWW, "icon-512.png"))
    print("icons ok")


if __name__ == "__main__":
    main()
