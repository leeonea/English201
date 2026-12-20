#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
b="${ANDROID_SDK_ROOT:-$HOME/.cache/en-android-sdk}/build-tools/35.0.0"
if [[ ! -x "$b/apksigner" ]]; then b="$HOME/.cache/en-android-sdk/build-tools/35.0.0"; fi
mkdir -p ../specs/ui/v2.1 qa/screenshots
python qa/voice_client_test.py >log/voice-client.log
python qa/voice_text_test.py >>log/voice-client.log
python qa/voice_audio_test.py >>log/voice-client.log
python lexicon/verify_dict.py
python papers/verify_quality.py
python explanations/passages.py
python explanations/merge.py
python explanations/quality_check.py
node explanations/align_sentences.mjs
node explanations/cloze.mjs
node explanations/build_supplement.mjs
python lexicon/build_extras.py
python qa/data2.py >log/data2.log
node qa/e2e.mjs --daily --selection --storage --history --reading --rounds --revision --coverage --recovery --mixed --course --wordcheck --relearn --studio --mistakes --reader2 --lex2 --continue --prefs2 --autosave --resilience --calendar21 --book21 --continuity --reader21 --layout21 --vocabulary212 --mock213 --keyboard213 --screenshots --themes --content --flows >log/test.log 2>&1
node qa/e2e.mjs --background >log/background.log 2>&1
node qa/e2e.mjs --transfer >log/transfer.log 2>&1
node qa/gallery.mjs
node qa/study-gallery.mjs
echo "手机交互测试通过 $(grep -c '^通过' log/test.log) 组"
ENGLISH201_APK_OUT="$PWD/log/candidate.apk" bash build.sh >log/build.log 2>&1
apk=log/candidate.apk
"$b/apksigner" verify --verbose --print-certs "$apk"
"$b/zipalign" -c 4 "$apk"
"$b/aapt" dump permissions "$apk" >log/permissions.log
if grep -q 'uses-permission:' log/permissions.log; then exit 1; fi
for f in result/English201.apk "$apk"; do
  if [[ -f "$f" ]]; then "$b/apksigner" verify --print-certs "$f" | grep 'certificate SHA-256'; fi
done >log/certificates.log
test "$(sort -u log/certificates.log)" = 'Signer #1 certificate SHA-256 digest: 06cdcaf0cff986bf0f9191a81c6fcd7e65de7d7572356b4ecb4fdaf10d11123a'
python qa/verify.py "$apk" >log/verify.log
cat log/verify.log
if [[ -f result/English201.apk ]]; then
  node qa/upgrade.mjs result/English201.apk "$apk" >log/upgrade.log 2>&1
fi
mv "$apk" result/English201.apk
sha256sum result/English201.apk
