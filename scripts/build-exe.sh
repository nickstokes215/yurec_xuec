#!/bin/sh
# Готовит www для Windows-оболочки. Сам .exe собирает GitHub Actions «Сборка EXE».
set -eu
cd /workspace
WWW_SRC="android/app/src/main/assets/www"
test -f "$WWW_SRC/index.html"
rm -rf windows/www
cp -a "$WWW_SRC" windows/www
VER=$(python3 -c "import json; print(json.load(open('src/data/changelog.json'))['version'])")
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
if ! command -v npm >/dev/null 2>&1; then
  echo "www скопирован в windows/www. EXE соберёт GitHub Actions (windows)." >&2
  exit 0
fi
echo "www скопирован в windows/www ($VER). EXE: Actions → «Сборка EXE»." >&2
