#!/bin/sh
# Готовит www для Windows-оболочки. Сам .exe собирает GitHub Actions «Сборка EXE».
# Зачем: скопировать www в windows/www и записать версию Electron в package.json.
# Когда: локально перед кнопкой. Сам EXE собирает только workflow «Сборка EXE».
# Нельзя сломать: версия Electron не может быть 2.00 (ведущий ноль). В метаданные
# пишется 2.0.0, бирка релиза остаётся из changelog. По тегу EXE не стартует —
# только workflow_dispatch. Номер двора на экране живёт внутри www, не здесь.
# electron-builder отдаёт yurec_xuec.exe. На витрину workflow кладёт yurec_xuec_номер.exe.
# Заголовок релиза: «Жизнь Юрца [номер]». 2.0.0 в имя файла и в заголовок не писать.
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
print("windows version", sem)
PY
# npm на этой машине не обязателен: пакет всё равно собирает Actions.
if ! command -v npm >/dev/null 2>&1; then
  echo "www скопирован в windows/www. EXE соберёт GitHub Actions (windows)." >&2
  exit 0
fi
echo "www скопирован в windows/www ($VER). EXE: Actions → «Сборка EXE»." >&2
