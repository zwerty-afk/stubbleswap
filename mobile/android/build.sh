#!/usr/bin/env bash
set -euo pipefail
app_dir="$(cd "$(dirname "$0")" && pwd)"
sdk_root="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-$HOME/Library/Android/sdk}}"
tools_dir="${STUBBLE_ANDROID_TOOLS:-$sdk_root/build-tools/36.1.0}"
android_jar="${STUBBLE_ANDROID_JAR:-$sdk_root/platforms/android-36.1/android.jar}"
app_java="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"
export JAVA_HOME="$app_java"
export PATH="$app_java/bin:$PATH"
out_dir="${1:-$app_dir/build}"
mkdir -p "$out_dir"
out_dir="$(cd "$out_dir" && pwd)"
scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT
mkdir -p "$scratch/classes" "$scratch/dex"
"$tools_dir/aapt2" compile --dir "$app_dir/res" -o "$scratch/res.zip"
"$tools_dir/aapt2" link -I "$android_jar" --manifest "$app_dir/AndroidManifest.xml" \
  -o "$scratch/unsigned.apk" "$scratch/res.zip"
javac --release 8 -classpath "$android_jar" -d "$scratch/classes" "$app_dir/src/com/stubbleswap/app/MainActivity.java"
jar cf "$scratch/classes.jar" -C "$scratch/classes" .
"$tools_dir/d8" --min-api 26 --lib "$android_jar" --output "$scratch/dex" "$scratch/classes.jar"
(cd "$scratch/dex" && zip -q "$scratch/unsigned.apk" classes.dex)
"$tools_dir/zipalign" -f -p 4 "$scratch/unsigned.apk" "$scratch/aligned.apk"
debug_key="${STUBBLE_ANDROID_DEBUG_KEY:-$out_dir/debug.keystore}"
if [[ ! -f "$debug_key" ]]; then
  keytool -genkeypair -keystore "$debug_key" -storepass android -keypass android \
    -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 3650 \
    -dname "CN=StubbleSwap Debug,O=Android,C=IN" >/dev/null 2>&1
  chmod 600 "$debug_key"
fi
"$tools_dir/apksigner" sign --ks "$debug_key" --ks-key-alias androiddebugkey \
  --ks-pass pass:android --key-pass pass:android --out "$out_dir/stubbleswap-android.apk" "$scratch/aligned.apk"
"$tools_dir/apksigner" verify --verbose "$out_dir/stubbleswap-android.apk"
