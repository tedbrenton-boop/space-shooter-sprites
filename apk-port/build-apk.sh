#!/usr/bin/env bash
# Build Nebula Strike Android APK. Self-heals Node/GLIBC and Java version,
# finds Android SDK, writes local.properties, then runs Capacitor + Gradle.

set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'
info() { echo -e "${GREEN}[build]${NC} $1"; }
warn() { echo -e "${YELLOW}[build]${NC} $1"; }
err()   { echo -e "${RED}[build]${NC} $1"; }

# --- Find or fix a working Node ---
node_works() {
  local node_exe="${1:-node}"
  local out
  out=$("$node_exe" -v 2>&1) || true
  if echo "$out" | grep -qi "GLIBC"; then return 1; fi
  if echo "$out" | grep -qE '^v[0-9]+\.[0-9]+\.[0-9]+'; then return 0; fi
  return 1
}

export PATH
NODE_EXE=""
if node_works "node"; then
  NODE_EXE=$(command -v node)
  info "Using Node: $NODE_EXE ($(node -v))"
else
  warn "Default node failed (likely GLIBC). Trying system Node..."
  for try in /usr/bin/node /usr/local/bin/node; do
    if [ -x "$try" ] && node_works "$try"; then
      NODE_EXE="$try"
      export PATH="$(dirname "$try"):$PATH"
      info "Using system Node: $NODE_EXE ($($try -v))"
      break
    fi
  done
  if [ -z "$NODE_EXE" ]; then
    warn "No working Node. Attempting self-heal (Node LTS on Arch)..."
    if command -v pacman &>/dev/null; then
      for lts_pkg in nodejs-lts-iron nodejs-lts-jod nodejs-lts-krypton; do
        if pacman -Si "$lts_pkg" &>/dev/null; then
          if [ "$(id -u)" -eq 0 ]; then
            pacman -R --noconfirm nodejs 2>/dev/null || true
            pacman -S --noconfirm --needed "$lts_pkg" npm 2>/dev/null || true
          else
            sudo pacman -R --noconfirm nodejs 2>/dev/null || true
            sudo pacman -S --noconfirm --needed "$lts_pkg" npm 2>/dev/null || true
          fi
          export PATH="/usr/bin:$PATH"
          if [ -x "/usr/bin/node" ] && node_works "/usr/bin/node"; then
            NODE_EXE="/usr/bin/node"
            info "Self-heal OK. Using Node: $(/usr/bin/node -v)"
            break
          fi
        fi
      done
    fi
    if [ -z "$NODE_EXE" ]; then
      err "Install Node LTS: sudo pacman -R nodejs && sudo pacman -S nodejs-lts-iron npm"
      exit 1
    fi
  fi
fi
[ -n "$NODE_EXE" ] && export PATH="$(dirname "$NODE_EXE"):$PATH"
node -v >/dev/null || { err "Node not runnable."; exit 1; }

# --- npm install ---
if [ ! -d "node_modules" ] || [ ! -f "node_modules/@capacitor/core/package.json" ]; then
  info "Running npm install..."
  npm install
else
  info "node_modules present, skipping npm install"
fi

# --- Add Android if missing ---
if [ ! -d "android" ]; then
  info "Adding Android platform..."
  npx cap add android
fi

# --- Sync ---
info "Syncing web app..."
npx cap sync

# --- Java 17 for Gradle ---
java_major=""
if command -v java &>/dev/null; then
  java_major=$(java -version 2>&1 | grep -oE 'version "[0-9]+' | grep -oE '[0-9]+' | head -1)
fi
if [ -n "$java_major" ] && [ "$java_major" -ge 24 ]; then
  for jdk in java-17-openjdk java-21-openjdk java-11-openjdk; do
    jdk_dir="/usr/lib/jvm/$jdk"
    if [ -d "$jdk_dir" ] && [ -x "$jdk_dir/bin/java" ]; then
      export JAVA_HOME="$jdk_dir"
      info "Using $JAVA_HOME for Gradle (Java $java_major not supported by Gradle 8.2)"
      break
    fi
  done
  if [ -z "$JAVA_HOME" ] || [ ! -x "$JAVA_HOME/bin/java" ]; then
    err "Java $java_major too new. Install: sudo pacman -S jdk17-openjdk"
    exit 1
  fi
fi

# --- Android SDK: find and write local.properties ---
sdk_found=""
if [ -n "$ANDROID_HOME" ] && [ -d "$ANDROID_HOME" ]; then
  sdk_found="$ANDROID_HOME"
fi
if [ -z "$sdk_found" ] && [ -n "$ANDROID_SDK_ROOT" ] && [ -d "$ANDROID_SDK_ROOT" ]; then
  sdk_found="$ANDROID_SDK_ROOT"
fi
if [ -z "$sdk_found" ]; then
  for cand in "$HOME/Android/Sdk" "$HOME/android-sdk" "/opt/android-sdk" \
              "$HOME/.local/share/android/sdk" \
              "$HOME/.var/app/com.google.AndroidStudio/cache/Android/Sdk" \
              "/usr/lib/android-sdk"; do
    [ -z "$cand" ] && continue
    if [ -d "$cand" ]; then
      if [ -d "$cand/platform-tools" ] || [ -d "$cand/build-tools" ] || [ -d "$cand/platforms" ]; then
        sdk_found="$cand"
        break
      fi
      if [ -d "$cand/cmdline-tools" ] || [ -f "$cand/source.properties" ]; then
        sdk_found="$cand"
        break
      fi
    fi
  done
fi
if [ -z "$sdk_found" ]; then
  err "Android SDK not found."
  echo "  Set ANDROID_HOME to your SDK path, or install Android Studio and run it once."
  echo "  SDK location in Android Studio: Settings → Android SDK → Android SDK Location"
  echo "  Common path: $HOME/Android/Sdk"
  exit 1
fi
export ANDROID_HOME="$sdk_found"
info "Using ANDROID_HOME=$ANDROID_HOME"
echo "sdk.dir=$ANDROID_HOME" > "$SCRIPT_DIR/android/local.properties"
info "Wrote android/local.properties"

# --- Build APK ---
info "Building debug APK..."
cd android
./gradlew assembleDebug
cd ..

APK="android/app/build/outputs/apk/debug/app-debug.apk"
if [ -f "$APK" ]; then
  info "Done. APK: $SCRIPT_DIR/$APK"
  info "Install: adb install $APK"
else
  err "APK not found at $APK"
  exit 1
fi
