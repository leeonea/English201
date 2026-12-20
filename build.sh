#!/usr/bin/env bash
set -euo pipefail

BASE="$(cd "$(dirname "$0")" && pwd)"
USER_HOME_DIR="${HOME:-$(getent passwd "$(id -u)" | cut -d: -f6)}"
SDK_ROOT="${ANDROID_SDK_ROOT:-$USER_HOME_DIR/.cache/en-android-sdk}"
if [[ ! -f "$SDK_ROOT/platforms/android-35/android.jar" ]]; then SDK_ROOT="$USER_HOME_DIR/.cache/en-android-sdk"; fi
BUILD_TOOLS="$SDK_ROOT/build-tools/35.0.0"
ANDROID_JAR="$SDK_ROOT/platforms/android-35/android.jar"
PROXY="${ANDROID_DOWNLOAD_PROXY:-http://127.0.0.1:10808}"

fetch() {
    local url="$1" path="$2"
    if [[ ! -s "$path" ]]; then curl -fLsS --retry 2 --proxy "$PROXY" "$url" -o "$path"; fi
}
verify_sha1() {
    printf '%s  %s\n' "$1" "$2" | sha1sum -c - >/dev/null
}
verify_sha256() {
    printf '%s  %s\n' "$1" "$2" | sha256sum -c - >/dev/null
}
fetch_voice() {
    local url="$1" path="$2"
    if [[ ! -s "$path" ]]; then curl --http1.1 -fL --retry 5 --retry-all-errors --retry-delay 1 --connect-timeout 20 --proxy "$PROXY" "$url" -o "$path"; fi
}

mkdir -p "$USER_HOME_DIR/.cache/en-android-downloads" "$USER_HOME_DIR/.cache/en-android-sdk/platforms/android-35" "$USER_HOME_DIR/.cache/en-android-sdk/build-tools/35.0.0"
if [[ ! -f "$ANDROID_JAR" || ! -x "$BUILD_TOOLS/apksigner" ]]; then
    tmp="$(mktemp -d "${TMPDIR:-/tmp}/english201-sdk.XXXXXX")"
    fetch https://dl.google.com/android/repository/platform-35_r02.zip "$USER_HOME_DIR/.cache/en-android-downloads/platform-35_r02.zip"
    fetch https://dl.google.com/android/repository/build-tools_r35_linux.zip "$USER_HOME_DIR/.cache/en-android-downloads/build-tools_r35_linux.zip"
    verify_sha1 0bb560a90a7a2cbd0dd8348224d518b638fe7949 "$USER_HOME_DIR/.cache/en-android-downloads/platform-35_r02.zip"
    verify_sha1 2cfaa0bbb2336e9ec18ed3ecea84fa2e2af607bc "$USER_HOME_DIR/.cache/en-android-downloads/build-tools_r35_linux.zip"
    unzip -q "$USER_HOME_DIR/.cache/en-android-downloads/platform-35_r02.zip" -d "$tmp/platform"
    unzip -q "$USER_HOME_DIR/.cache/en-android-downloads/build-tools_r35_linux.zip" -d "$tmp/build-tools"
    cp -a "$tmp/platform/android-35/." "$USER_HOME_DIR/.cache/en-android-sdk/platforms/android-35/"
    cp -a "$tmp/build-tools/android-15/." "$USER_HOME_DIR/.cache/en-android-sdk/build-tools/35.0.0/"
fi

WEB_ROOT="${ENGLISH201_WEB_ROOT:-$BASE/web}"
if [[ ! -f "$WEB_ROOT/index.html" ]]; then echo "网页入口不存在：$WEB_ROOT/index.html" >&2; exit 1; fi
work="$(mktemp -d "${TMPDIR:-/tmp}/english201-build.XXXXXX")"
trap 'rm -rf -- "$work"' EXIT
mkdir -p "$work/assets/web"  "$work/assets/voice" "$work/classes" "$work/dex" "$work/native"
if [[ "$WEB_ROOT" == "$BASE/web" ]]; then node "$BASE/qa/bundle.mjs"; fi
cp -a "$WEB_ROOT/." "$work/assets/web/"
VOICE_VENDOR="$BASE/voice/vendor"
SHERPA_AAR="$VOICE_VENDOR/sherpa-onnx-1.12.23.aar"
VOICE_MODEL="$VOICE_VENDOR/vits-piper-en_US-ljspeech-medium.tar.bz2"
KOTLIN_STDLIB="$VOICE_VENDOR/kotlin-stdlib-1.7.20.jar"
mkdir -p "$VOICE_VENDOR"
fetch_voice https://github.com/k2-fsa/sherpa-onnx/releases/download/v1.12.23/sherpa-onnx-1.12.23.aar "$SHERPA_AAR"
fetch_voice https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-en_US-ljspeech-medium.tar.bz2 "$VOICE_MODEL"
fetch_voice https://repo.maven.apache.org/maven2/org/jetbrains/kotlin/kotlin-stdlib/1.7.20/kotlin-stdlib-1.7.20.jar "$KOTLIN_STDLIB"
verify_sha256 67aa920e08c6fb6d784009ae8c58f8a151c59041bdf77fd90bbbe56eb9522975 "$SHERPA_AAR"
verify_sha256 3dfb4b759d8be032a4903a9538d128b0fda2a06ab1de6cbc2d93a97e2dd83dba "$VOICE_MODEL"
verify_sha256 7779ec96b9acbf92ca023858ac04543f9d2c3bdf1722425fff42f25ff3acfc9b "$KOTLIN_STDLIB"
unzip -p "$SHERPA_AAR" classes.jar > "$work/sherpa-classes.jar"
unzip -q "$SHERPA_AAR" 'jni/*' -d "$work/native"
mv "$work/native/jni" "$work/native/lib"
tar -xjf "$VOICE_MODEL" -C "$work/assets/voice"
cp -a "$BASE/voice/licenses" "$BASE/voice/THIRD_PARTY_NOTICES.md" "$work/assets/voice/"
mapfile -t sources < <(find "$BASE/android/src/main/java" -type f -name '*.java' -print)
javac --release 8 -classpath "$ANDROID_JAR:$work/sherpa-classes.jar:$KOTLIN_STDLIB" -d "$work/classes" "${sources[@]}"
mapfile -t classes < <(find "$work/classes" -type f -name '*.class' -print)
"$BUILD_TOOLS/d8" --release --min-api 23 --lib "$ANDROID_JAR" --output "$work/dex" "${classes[@]}" "$work/sherpa-classes.jar" "$KOTLIN_STDLIB"
"$BUILD_TOOLS/aapt" package -f -M "$BASE/android/AndroidManifest.xml" -S "$BASE/android/src/main/res" -A "$work/assets" -I "$ANDROID_JAR" --min-sdk-version 23 --target-sdk-version 28 --version-code 18 --version-name 2.1.3 -F "$work/app-raw.apk"
(cd "$work/dex" && zip -q "$work/app-raw.apk" classes.dex)
(cd "$work/native" && zip -q -r "$work/app-raw.apk" lib)
"$BUILD_TOOLS/zipalign" -f 4 "$work/app-raw.apk" "$work/app-aligned.apk"

SECRETS="$USER_HOME_DIR/.config/english201"
KEYSTORE="$SECRETS/release.jks"
PASSFILE="$SECRETS/release.pass"
mkdir -p "$SECRETS"
chmod 700 "$SECRETS"
umask 077
if [[ ! -f "$KEYSTORE" && ! -f "$PASSFILE" ]]; then
    openssl rand -base64 48 > "$PASSFILE"
    keytool -genkeypair -keystore "$KEYSTORE" -alias english201 -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=English201 Offline, O=English201, C=CN' -storepass:file "$PASSFILE" -keypass:file "$PASSFILE" >/dev/null
    chmod 600 "$PASSFILE" "$KEYSTORE"
elif [[ ! -f "$KEYSTORE" || ! -f "$PASSFILE" ]]; then
    echo "签名密钥或口令缺失，保留现有文件并停止构建。" >&2
    exit 1
fi
APK_OUT="${ENGLISH201_APK_OUT:-$BASE/result/English201.apk}"
mkdir -p "$(dirname "$APK_OUT")"
"$BUILD_TOOLS/apksigner" sign --v4-signing-enabled false --ks "$KEYSTORE" --ks-key-alias english201 --ks-pass "file:$PASSFILE" --out "$APK_OUT" "$work/app-aligned.apk"
"$BUILD_TOOLS/apksigner" verify --verbose --print-certs "$APK_OUT"
"$BUILD_TOOLS/aapt" dump badging "$APK_OUT" | head -3
