#!/bin/sh
# Собирает подписанный APK. GitHub: workflow «Релиз» (тег) или «Релиз APK».
# Зачем: локально собрать release-APK «Жизнь Юрца» и положить его в public/ и artifacts/.
# Когда: вручную, если есть keystore, и как ориентир для job apk. По тегу APK собирает Actions.
# Нельзя сломать: versionName переписывается из changelog, а versionCode — нет.
# Ещё нельзя подменять путь jks. Локальное имя public/yurec_xuec.apk — запас в репозитории.
# На GitHub Release файл называется yurec_xuec_номер.apk, заголовок «Жизнь Юрца [номер]».
# Это переименование делает workflow, не этот скрипт. Номер — из changelog.
set -eu
ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
export ANDROID_HOME="${ANDROID_HOME:-$ROOT/.android-sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-17-openjdk-amd64}"
export GRADLE_USER_HOME="${GRADLE_USER_HOME:-$ROOT/.gradle-home}"
GRADLE="${GRADLE:-$ROOT/.gradle-dist/gradle-8.7/bin/gradle}"

sh "$ROOT/scripts/pack-www.sh"

# Берёт version из changelog и пишет только versionName. versionCode в gradle не трогает.
python3 - <<'PY'
import json, pathlib, re
ver = json.load(open("src/data/changelog.json"))["version"]
p = pathlib.Path("android/app/build.gradle")
text = p.read_text()
text = re.sub(r'versionName\s+"[^"]+"', 'versionName "%s"' % ver, text, count=1)
p.write_text(text)
print("versionName", ver)
PY

# Без пароля авторской подписи и файла jks release бессмысленен.
if [ -z "${YUREC_STORE_PASS:-}" ] && [ ! -f android/keystore.properties ]; then
  echo "Нет пароля авторской подписи. Задай YUREC_STORE_PASS или android/keystore.properties" >&2
  exit 1
fi
if [ ! -f android/keystore/nickstokes215.jks ]; then
  echo "Нет android/keystore/nickstokes215.jks" >&2
  exit 1
fi
# Сама сборка. Дальше APK копируется под именем, которое ждёт релиз и страница.
"$GRADLE" -p android assembleRelease --no-daemon
APK="android/app/build/outputs/apk/release/app-release.apk"
test -f "$APK"
mkdir -p public artifacts
cp "$APK" public/yurec_xuec.apk
cp "$APK" artifacts/yurec_xuec.apk
rm -f public/zhizn-yurtsa.apk artifacts/zhizn-yurtsa.apk
ls -lh public/yurec_xuec.apk
