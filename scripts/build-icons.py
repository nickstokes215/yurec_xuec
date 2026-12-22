#!/usr/bin/env python3
# Иконки лаунчера из оригиналов public/icons/comedy.jpg и horror.jpg.
# Зачем: без адаптивной иконки Android 8+ сажает старый квадрат миниатюрой внутрь маски.
# Когда: если заменили оригинал. Потом пересобрать APK.
# Нельзя сломать: фон и передний план — один кадр во весь холст 108dp, без полей.
# Уведомления берут drawable/ic_launcher.png, не mipmap: адаптивный xml в шторку нельзя.
import os
from PIL import Image, ImageDraw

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

def cover(src, side):
    im = src.convert("RGB")
    w, h = im.size
    scale = max(side / w, side / h)
    nw, nh = int(round(w * scale)), int(round(h * scale))
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    left, top = (nw - side) // 2, (nh - side) // 2
    return im.crop((left, top, left + side, top + side))

def circle(im):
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
            full = cover(src, legacy)
            save(full, os.path.join(folder, "ic_launcher_%s.png" % name))
            save(circle(full), os.path.join(folder, "ic_launcher_%s_round.png" % name))
            # Фон и передний план одинаковые: маска лаунчера режет края, а не оставляет поля.
            plate = cover(src, adaptive)
            save(plate, os.path.join(folder, "ic_launcher_%s_bg.png" % name))
            save(plate, os.path.join(folder, "ic_launcher_%s_fg.png" % name))
        # Запасное имя ic_launcher — та же комедия, чтобы старый ресурс не остался чужим.
        full = cover(arts["comedy"], legacy)
        save(full, os.path.join(folder, "ic_launcher.png"))
        save(circle(full), os.path.join(folder, "ic_launcher_round.png"))
    # Шторка и сервисы. Это обычный png, не адаптивный xml.
    save(cover(arts["comedy"], 192), os.path.join(RES, "drawable", "ic_launcher.png"))
    # Сайт и PWA. maskable без полей, иначе Chrome тоже сажает миниатюру.
    save(cover(arts["comedy"], 192), os.path.join(WWW, "icon-192.png"))
    save(cover(arts["comedy"], 512), os.path.join(WWW, "icon-512.png"))
    print("icons ok")

if __name__ == "__main__":
    main()
