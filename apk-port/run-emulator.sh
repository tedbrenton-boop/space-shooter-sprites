#!/usr/bin/env bash
# Run Nebula Strike APK in Android emulator

set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
EMU="$ANDROID_HOME/emulator/emulator"
ADB="$ANDROID_HOME/platform-tools/adb"
APK="android/app/build/outputs/apk/debug/app-debug.apk"

if [ ! -d "$ANDROID_HOME" ]; then
  echo "Android SDK not found at $ANDROID_HOME"
  exit 1
fi

# Always rebuild APK to include latest code changes
echo "=== Building APK ==="
./build-apk.sh

# ============================================================
# STEP 1: Nuke ALL running emulators until adb shows zero
# ============================================================
echo "=== Killing all running emulators ==="
nuke_emulators() {
  "$ADB" kill-server 2>/dev/null || true
  sleep 1
  "$ADB" start-server 2>/dev/null || true

  for serial in $("$ADB" devices 2>/dev/null | grep "emulator-" | cut -f1); do
    echo "  Killing $serial via adb..."
    "$ADB" -s "$serial" emu kill 2>/dev/null || true
  done
  sleep 2

  pkill -9 -f "qemu-system" 2>/dev/null || true
  pkill -9 -f "emulator -avd" 2>/dev/null || true
  sleep 2

  "$ADB" kill-server 2>/dev/null || true
  sleep 1
  "$ADB" start-server 2>/dev/null || true
}

nuke_emulators

REMAINING=$("$ADB" devices 2>/dev/null | grep -c "emulator-" || true)
if [ "$REMAINING" -gt 0 ]; then
  echo "WARNING: $REMAINING emulator(s) still running, retrying..."
  nuke_emulators
  sleep 3
fi
echo "Active emulators after cleanup: $("$ADB" devices 2>/dev/null | grep -c "emulator-" || true)"

# ============================================================
# STEP 2: Pick AVD and wipe bad snapshots
# ============================================================
AVD=$("$EMU" -list-avds 2>/dev/null | head -1)
if [ -z "$AVD" ]; then
  echo "No AVD found. Create one in Android Studio."
  exit 1
fi
echo "Using AVD: $AVD"

AVD_DIR="$HOME/.android/avd/${AVD}.avd"
if [ -d "$AVD_DIR/snapshots" ]; then
  echo "Wiping snapshots..."
  rm -rf "$AVD_DIR/snapshots"
fi

# ============================================================
# STEP 3: Cold boot on a specific port
# ============================================================
PORT=5554
SERIAL="emulator-$PORT"

echo "=== Cold-booting $AVD (this takes 2–5 min) ==="
"$EMU" -avd "$AVD" -no-snapshot-load -no-snapshot-save \
  -gpu auto -no-boot-anim -port "$PORT" 2>&1 &
EMU_PID=$!
echo "Emulator PID: $EMU_PID"

echo "Waiting for $SERIAL to connect..."
for i in $(seq 1 60); do
  if "$ADB" devices 2>/dev/null | grep -q "$SERIAL"; then
    echo "  $SERIAL connected."
    break
  fi
  sleep 3
  if [ $((i % 5)) -eq 0 ]; then echo "  Waiting... ${i}x3s"; fi
done

if ! "$ADB" devices 2>/dev/null | grep -q "$SERIAL"; then
  echo "Emulator $SERIAL never appeared."
  exit 1
fi

# Wait for boot_completed on OUR emulator
echo "Waiting for boot to complete on $SERIAL..."
elapsed=0
while [ $elapsed -lt 600 ]; do
  status=$("$ADB" -s "$SERIAL" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')
  if [ "$status" = "1" ]; then
    echo "Boot completed (${elapsed}s)."
    break
  fi
  sleep 5
  elapsed=$((elapsed + 5))
  if [ $((elapsed % 30)) -eq 0 ] && [ $elapsed -gt 0 ]; then
    echo "  Still booting... ${elapsed}s"
  fi
done

if [ "$status" != "1" ]; then
  echo "Boot timed out after ${elapsed}s."
  exit 1
fi

# ============================================================
# STEP 4: Wait for package manager on OUR emulator
# ============================================================
echo "Waiting for package manager..."
consecutive=0
for i in $(seq 1 120); do
  pm_out=$("$ADB" -s "$SERIAL" shell pm list packages 2>&1 || true)
  if echo "$pm_out" | grep -q "package:"; then
    consecutive=$((consecutive + 1))
    if [ $consecutive -ge 3 ]; then
      echo "Package manager ready."
      break
    fi
  else
    consecutive=0
    if [ $((i % 10)) -eq 0 ]; then
      echo "  Not ready yet... (attempt $i)"
    fi
  fi
  sleep 2
done

if [ $consecutive -lt 3 ]; then
  echo "Package manager never became ready."
  exit 1
fi
sleep 3

# ============================================================
# STEP 5: Install APK on OUR emulator
# ============================================================
echo "=== Installing APK ==="
"$ADB" -s "$SERIAL" uninstall com.nebulastrike.game 2>/dev/null || true

for attempt in 1 2 3 4 5; do
  INSTALL_OUT=$("$ADB" -s "$SERIAL" install -r "$APK" 2>&1) && break
  echo "  Attempt $attempt failed: $INSTALL_OUT"
  sleep 10
done

if ! echo "$INSTALL_OUT" | grep -q "Success"; then
  echo "Install failed: $INSTALL_OUT"
  exit 1
fi
echo "APK installed."

# ============================================================
# STEP 6: Launch game
# ============================================================
echo "=== Launching Nebula Strike ==="
"$ADB" -s "$SERIAL" shell am start -n com.nebulastrike.game/.MainActivity

echo ""
echo "Done! Game should be running."
echo "To stop: kill $EMU_PID (or close emulator window)"

# Copy APK to home directory
cp "$APK" "$HOME/nebula-strike.apk" 2>/dev/null || true
