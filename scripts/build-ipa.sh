#!/bin/sh
# Собирает unsigned IPA. На Linux без Xcode — только готовит www; сам .ipa
# собирает GitHub Actions «Сборка IPA» на macos-15.
# Зачем: скопировать уже собранный www в ios/www. Сам пакет IPA этот скрипт
# на машине без Xcode не собирает — его делает workflow «Сборка IPA».
# Когда: локально для проверки копии и на mac, если xcodegen и xcodebuild есть.
# Нельзя сломать: IPA/EXE/DEB/DMG по тегу не стартуют, только workflow_dispatch.
# Выход 0 без Xcode — норма, не сбой. Подпись Apple здесь выключена нарочно.
# На релизе файл yurec_xuec_номер.ipa и заголовок «Жизнь Юрца [номер]». Номер из changelog.
# Локальная копия, если соберётся, может лежать без номера. Витрину называет workflow.
set -eu
cd /workspace
# Берёт www из android assets. Сам pack-www здесь не зовётся — www уже должен лежать.
WWW_SRC="android/app/src/main/assets/www"
test -f "$WWW_SRC/index.html"
rm -rf ios/www
cp -a "$WWW_SRC" ios/www
# Нет Xcode — www уже скопирован, .ipa соберёт только кнопка «Сборка IPA».
if ! command -v xcodegen >/dev/null 2>&1 || ! command -v xcodebuild >/dev/null 2>&1; then
  echo "Xcode нет в этой среде. IPA соберёт GitHub Actions (macos)." >&2
  echo "www скопирован в ios/www. Дальше: Actions → «Сборка IPA»." >&2
  exit 0
fi
# Подпись пустая: IPA без Apple, для TrollStore / Sideloadly. Имена схемы не менять.
cd ios
xcodegen generate
xcodebuild \
  -project Yurec.xcodeproj \
  -scheme Yurec \
  -configuration Release \
  -sdk iphoneos \
  -destination 'generic/platform=iOS' \
  -derivedDataPath build \
  CODE_SIGN_IDENTITY="" \
  CODE_SIGNING_REQUIRED=NO \
  CODE_SIGNING_ALLOWED=NO \
  CODE_SIGN_ENTITLEMENTS="" \
  build
APP="build/Build/Products/Release-iphoneos/Yurec.app"
test -d "$APP"
rm -rf Payload
mkdir Payload
cp -R "$APP" Payload/Yurec.app
zip -qry /workspace/public/yurec_xuec.ipa Payload
ls -lh /workspace/public/yurec_xuec.ipa
