#!/usr/bin/env bash
# Emulator smoke test for the published APK. Run inside GitHub Actions.
# Always exits 0: the workflow publishes the evidence, then verifies it.
set +e

ROOT="${GITHUB_WORKSPACE:-$(pwd)}"
cd "$ROOT" || exit 0
APK="${APK_PATH:-$ROOT/apk/AuraLauncher-1.0.0.apk}"
PACKAGE="${APP_PACKAGE:-app.aura.launcher}"

run() {
  echo "\$ $*"
  "$@"
  echo "exit=$?"
}

main() {
  echo "date: $(date -u +%FT%TZ)"
  echo "pwd: $(pwd)"
  echo "apk: $(ls -lh "$APK" 2>&1)"
  echo "sha256: $(sha256sum "$APK" 2>&1)"

  # Keep the display awake, unlock it, and suppress Android's immersive hint.
  run adb shell svc power stayon true
  run adb shell settings put system screen_off_timeout 2147483647
  run adb shell settings put secure immersive_mode_confirmations confirmed
  run adb shell input keyevent KEYCODE_WAKEUP
  run adb shell wm dismiss-keyguard
  sleep 3

  # install -r keeps the previous WebView service worker; always test a clean install.
  if adb shell pm list packages | grep -qx "package:$PACKAGE"; then
    run adb uninstall "$PACKAGE"
  fi
  run adb install "$APK"
  # A launcher should be the default home while it is being tested, otherwise
  # the system launcher can steal focus back during a long emulator run.
  run adb shell cmd package set-home-activity "$PACKAGE/.MainActivity"
  run adb shell am start -W -n "$PACKAGE/.MainActivity"
  sleep "${READY_WAIT:-18}"

  echo "focus_before: $(adb shell dumpsys window | grep -E 'mCurrentFocus|mFocusedApp' | tr '\n' ' ')"
  adb exec-out screencap -p > "$ROOT/screenshot-intro.png"
  echo "screencap_intro=$? size=$(wc -c < "$ROOT/screenshot-intro.png" 2>/dev/null)"

  if [ -n "${INTRO_TAP:-}" ]; then
    IFS=, read -r intro_x intro_y <<< "$INTRO_TAP"
    run adb shell input tap "$intro_x" "$intro_y"
  elif [ "${INTRO_ACTION:-tap}" = "enter" ]; then
    # Win11 focuses its intro CTA automatically; Enter is layout-independent.
    run adb shell input keyevent 66
  else
    # The Aura onboarding CTA is around 70% of the 2340px-tall screen.
    run adb shell input tap 540 1640
  fi
  sleep "${TAP_SETTLE:-5}"

  echo "focus_after: $(adb shell dumpsys window | grep -E 'mCurrentFocus|mFocusedApp' | tr '\n' ' ')"
  adb exec-out screencap -p > "$ROOT/screenshot.png"
  echo "screencap_home=$? size=$(wc -c < "$ROOT/screenshot.png" 2>/dev/null)"

  echo "pid: $(adb shell pidof "$PACKAGE")"
  echo
  echo "--- process exit info ---"
  adb shell dumpsys activity exit-info "$PACKAGE" 2>&1 | head -60
  echo
  echo "--- crash buffer ---"
  adb logcat -d -b crash -v time 2>&1 | tail -60

  if [ -n "${EXTRA_TAP:-}" ]; then
    IFS=, read -r extra_x extra_y <<< "$EXTRA_TAP"
    run adb shell input tap "$extra_x" "$extra_y"
    sleep "${EXTRA_WAIT:-3}"
    adb exec-out screencap -p > "$ROOT/screenshot-extra.png"
    echo "screencap_extra=$? size=$(wc -c < "$ROOT/screenshot-extra.png" 2>/dev/null)"
    echo "pid_extra: $(adb shell pidof "$PACKAGE")"
  fi
  echo
  echo "--- runtime / webview errors ---"
  adb logcat -d -s AndroidRuntime:E chromium:E ActivityTaskManager:I | tail -100
}

main 2>&1 | tee "$ROOT/smoke-report.txt"
exit 0
