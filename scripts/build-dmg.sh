#!/bin/sh
# Готовит www для Macintosh. Сам .dmg собирает GitHub Actions «Сборка DMG».
# Зачем: скопировать www в windows/www и записать версию Electron в package.json.
# Когда: локально перед кнопкой. Образ диска собирается только на машине Apple.
# Нельзя сломать: версия Electron не может быть 2.00 (ведущий ноль). В метаданные
# пишется 2.0.0, бирка релиза остаётся из changelog. По тегу DMG не стартует —
# только workflow_dispatch. Номер двора на экране живёт внутри www, не здесь.
# Подпись Apple этот скрипт не ставит: аккаунта разработчика нет, файл без нотариуса.
set -eu
cd /workspace
# www уже должен быть собран pack-www. Этот скрипт его только копирует в оболочку.
WWW_SRC="android/app/src/main/assets/www"
test -f "$WWW_SRC/index.html"
rm -rf windows/www
cp -a "$WWW_SRC" windows/www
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
echo "www скопирован в windows/www ($VER). DMG: Actions → «Сборка DMG» (только Macintosh, без подписи Apple)." >&2
