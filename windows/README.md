# windows/ — оболочка Windows, Linux и Macintosh

Electron открывает тот же `www`. Windows — portable EXE. Ubuntu — `.deb`. Macintosh — универсальный DMG без подписи Apple.

| Путь | Зачем |
|---|---|
| `main.js` | Окно Chromium 420×860, внешние ссылки в браузер |
| `preload.js` | `__YUREC_SHELL__` (win / linux / mac) и версия |
| `icon.png` | Ярлык, не меньше 256px. Для DMG сборка растягивает копию до 1024 |
| `package.json` | electron-builder: appId `ru.yurec.xuec`. Сборщик отдаёт `yurec_xuec.exe` / `.deb` / `.dmg`. На релиз workflow переименовывает в `yurec_xuec_номер.*`. Заголовок: «Жизнь Юрца [номер]». Semver `2.0.0` только внутри Electron |
| `www/` | Не в git. Копируется на сборке |

**Не входят в авторелиз по тегу.** EXE: Actions → «Сборка EXE». DEB: «Сборка DEB». DMG: «Сборка DMG».

