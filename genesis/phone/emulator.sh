#!/usr/bin/env bash
set -euo pipefail
export PATH="$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
export ANDROID_USER_HOME="$HOME/.android"
export ANDROID_EMULATOR_HOME="$HOME/.android"
export ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$ANDROID_AVD_HOME"
SDK='system-images;android-35;google_apis;x86_64'
sdkmanager emulator platform-tools "$SDK" >/dev/null
echo no | avdmanager create avd --force -n genesis -k "$SDK" --device pixel_6 -p "$ANDROID_AVD_HOME/genesis.avd"
test -f "$ANDROID_AVD_HOME/genesis.avd/config.ini"
if [ ! -s "$ANDROID_AVD_HOME/genesis.ini" ]; then
  printf 'avd.ini.encoding=UTF-8\npath=%s\ntarget=android-35\n' "$ANDROID_AVD_HOME/genesis.avd" >"$ANDROID_AVD_HOME/genesis.ini"
fi
emulator -list-avds | grep -F genesis
adb start-server
emulator -avd genesis -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -no-metrics -memory 2304 -cores 2 >"$RUNNER_TEMP/emu.log" 2>&1 &
trap 'adb emu kill || true' EXIT
timeout 90 adb wait-for-device || { tail -40 "$RUNNER_TEMP/emu.log"; exit 1; }
for i in {1..90}; do
 if adb shell getprop sys.boot_completed | grep -q 1;then break;fi
 sleep 2
done
adb shell input keyevent 82
if [[ "${GENESIS_FULL:-0}" == 1 ]];then
  adb logcat -c
  python3 genesis/phone/live.py
  exit 0
fi
sleep 12
adb install -t genesis/probe/build/outputs/apk/debug/probe-debug.apk
adb logcat -c
adb shell am start -W -n org.didson.genesis.probe/.MainActivity
for i in {1..70};do
  if adb logcat -d -s GenesisCheck:V |grep -Eq 'PHONE_REBUILD_OK|PHONE_FAILED'; then break;fi
  sleep 1
done
adb logcat -d -s GenesisCheck:V AndroidRuntime:E |tail -70
adb logcat -d -s GenesisCheck:V | grep -F 'PHONE_REBUILD_OK'
for n in 1 2;do
  apk="$RUNNER_TEMP/branch$n.apk"
  adb exec-out run-as org.didson.genesis.probe cat "files/probe$n/world.apk" > "$apk"
  "$ANDROID_HOME/build-tools/35.0.0/apksigner" verify --verbose "$apk"
  "$ANDROID_HOME/build-tools/35.0.0/aapt" dump badging "$apk"|head -22 || true
  adb install -r "$apk"
  adb shell am start -W -n org.didson.genesis.orbit/.MainActivity
  python3 genesis/phone/live.py --probe "$n"
done
