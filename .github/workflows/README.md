# Workflows

YAML здесь. Крутятся на GitHub, не на телефоне автора.

| Файл | Имя в Actions | Триггер | Что делает |
|---|---|---|---|
| `release.yml` | Релиз | тег `*` или кнопка | **Собирает APK** из исходников, кладёт в Release. SDK без пакета `tools` — его больше нет |
| `release-apk.yml` | Релиз APK | кнопка | Кладёт уже лежащий `public/yurec_xuec.apk` (без Gradle) |
| `build-ipa.yml` | Сборка IPA | **только кнопка** | Unsigned IPA, macos-15 |
| `build-exe.yml` | Сборка EXE | **только кнопка** | Portable EXE, windows-latest |
| `build-deb.yml` | Сборка DEB | **только кнопка** | `.deb` Ubuntu amd64 |
| `build-dmg.yml` | Сборка DMG | **только кнопка** | Универсальный DMG, macos-15, без подписи Apple |
| `pages.yml` | Сайт | push `www` в `main` или кнопка | GitHub Pages |

Тег не поднимает IPA/EXE/DEB/DMG — так бережём лимиты Actions.

Текст под сборками один: [.github/RELEASE.md](../RELEASE.md).

Это правило для каждой следующей сборки, не только для текущей:

- Заголовок релиза: `Жизнь Юрца [номер]`. Скобки обязательны. Номер из `changelog.json`, не из semver Electron (`2.0.0` на витрину не писать).
- Файл: `yurec_xuec_номер.apk` и так же `ipa`, `exe`, `deb`, `dmg`. Без номера на релиз не класть. В репозитории запасной APK может лежать как `public/yurec_xuec.apk` — это не имя витрины.
- «Что нового» для `2.00` не дописывается: страницу правили руками. Любая другая версия получает пункт журнала из `scripts/release-body.py`. Исключение не копировать на следующие номера.

## Откуда берётся двор внутри файла

Общий снапшот: `scripts/pack-www.sh` → `android/app/src/main/assets/www/`.

- APK: Gradle пакует этот www в WebView.
- IPA: копия в `ios/www`, XcodeGen + xcodebuild.
- EXE / DEB / DMG: копия в `windows/www`, electron-builder. DMG только на Macintosh.
- Сайт: тот же www → `_site`.

Не собирай «разный двор» для разных оболочек. Номер — `src/data/changelog.json`.
