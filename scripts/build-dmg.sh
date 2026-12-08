#!/bin/sh
# Готовит www для Macintosh. Сам .dmg собирает GitHub Actions «Сборка DMG» на macos-15.
# Зачем: скопировать уже собранный двор в windows/www и записать версию Electron в package.json.
# Когда: локально перед кнопкой. Образ диска на Linux не собирается: его делает только машина Apple.
# Нельзя сломать: версия Electron не может быть 2.00 (ведущий ноль). В метаданные
# пишется 2.0.0, бирка релиза и имя файла остаются из changelog: yurec_xuec_2.00.dmg.
# По тегу DMG не стартует — только workflow_dispatch, как IPA, EXE и DEB.
# Номер двора на экране живёт внутри www, не в этом скрипте.
# Подпись Apple не ставится: аккаунта разработчика нет, файл без нотариуса.
# Первый запуск на Маке: правый клик → «Открыть».
set -eu
cd /workspace
# www уже должен быть собран pack-www. Этот скрипт двор заново не пакует, только копирует.
WWW_SRC="android/app/src/main/assets/www"
test -f "$WWW_SRC/index.html"
# Старый снимок оболочки стираем, чтобы в DMG не уехал вчерашний www.
rm -rf windows/www
cp -a "$WWW_SRC" windows/www
# Бирка двора. Её же потом workflow подставит в имя файла и в заголовок «Жизнь Юрца [номер]».
VER=$(python3 -c "import json; print(json.load(open('src/data/changelog.json'))['version'])")
# Срезает ведущий ноль: 2.00 нельзя отдать Electron, в package.json уйдёт 2.0.0.
# Бирка релиза остаётся VER из changelog — её этот блок не подменяет.
python3 - <<PY
from pathlib import Path
p = Path("windows/package.json")
text = p.read_text()
ver = "$VER"
# Electron не ест ведущий ноль: 2.00 нельзя, 2.0.0 можно. Бирка релиза остаётся ver.
parts = [(str(int(p)) if p.isdigit() else p) for p in ver.split(".")]
while len(parts) < 3:
    parts.append("0")
sem = ".".join(parts)
import re
text = re.sub(r'"version":\s*"[^"]+"', '"version": "%s"' % sem, text, count=1)
p.write_text(text)
print("windows version", sem, "бирка", ver)
PY
echo "www скопирован в windows/www ($VER). DMG: Actions → «Сборка DMG». Файл на релизе: yurec_xuec_${VER}.dmg. Подписи Apple нет." >&2
