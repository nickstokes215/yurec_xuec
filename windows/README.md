# windows/ — оболочка Windows, Linux и Macintosh

Electron открывает тот же `www`. Windows — portable EXE. Ubuntu — `.deb`. Macintosh — универсальный DMG без подписи Apple.

| Путь | Зачем |
|---|---|
| `main.js` | Окно Chromium 420×860, внешние ссылки в браузер |
| `preload.js` | `__YUREC_SHELL__` (win / linux / mac) и версия |
| `icon.png` | Ярлык, не меньше 256px. Для DMG сборка растягивает копию до 1024 |
| `package.json` | electron-builder: appId `ru.yurec.xuec`, файлы `yurec_xuec.exe` / `yurec_xuec.deb` / `yurec_xuec.dmg` |
| `www/` | Не в git. Копируется на сборке |

**Не входят в авторелиз по тегу.** EXE: Actions → «Сборка EXE». DEB: «Сборка DEB». DMG: «Сборка DMG».

