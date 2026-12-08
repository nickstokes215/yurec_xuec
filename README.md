# Жизнь Юрца

Публичное описание двора, платформ и сборки GitHub показывает из [`.github/README.md`](.github/README.md). Этот файл — карта дерева для тех, кто открыл исходники.

Автор сценария и режиссёр: Константин Смирнов. Канал [t.me/yurec_xuec](https://t.me/yurec_xuec). Сайт [nickstokes215.github.io/yurec_xuec](https://nickstokes215.github.io/yurec_xuec/).

Канон исходников — эта ветка. Уникальный код не хранится только в переписке.

Как устроен двор целиком: [`docs/HOW.md`](docs/HOW.md).

## Что где лежит

| Папка | Зачем |
|---|---|
| [`src/`](src/README.md) | Экраны, компоненты, хуки, JSON текстов (превью) |
| [`public/`](public/README.md) | Картинки, голоса, движки игр |
| [`android/`](android/README.md) | WebView, APK, снимок `www/` |
| [`ios/`](ios/README.md) | WKWebView, IPA без подписи Apple |
| [`windows/`](windows/README.md) | Electron: EXE и DEB |
| [`scripts/`](scripts/README.md) | Упаковка, сборки, кроссворды, проверка |
| [`.github/`](.github/README.md) | Текст на главной репозитория и кнопки Actions |
| [`docs/`](docs/README.md) | HOW.md и исходники картинок |
| [`migrations/`](migrations/README.md) | SQL каркаса превью, не двор |
| [`server/`](server/README.md) | Middleware превью |

Короткий README есть почти в каждой папке.

## Запуск превью

```
npm install
npm run dev
```

Это превью на React. Телефон, сайт, IPA, EXE и DEB едят не его, а снимок `android/app/src/main/assets/www/`. После правок данных или картинок снимок собирается так:

```
./scripts/pack-www.sh
```

## Выпуск

Номер живёт в [`src/data/changelog.json`](src/data/changelog.json). Журнал с `1.0` хранится целиком. Тег без `v` собирает только APK и кладёт его в [релизы](https://github.com/nickstokes215/yurec_xuec/releases). IPA, EXE и DEB запускаются отдельными кнопками. Подробности, сравнение номеров и что внутри двора — в [`.github/README.md`](.github/README.md).

Ключ подписи Android в git не входит. Слово лицензии и читы в коде не лежат открытым текстом: сверка идёт по хешу.

В пакет не класть `android/keystore/*.jks`, `android/keystore.properties`, `attachments/`, `screenshots/`, `artifacts/`. Это закрывает `.gitignore`.
