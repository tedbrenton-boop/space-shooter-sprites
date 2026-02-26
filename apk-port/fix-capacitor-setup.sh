#!/usr/bin/env bash
# Run from apk-port/ to create missing package.json and capacitor.config.json
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [ -f package.json ]; then
  echo "package.json already exists, skipping."
else
  cat > package.json << 'EOF'
{
  "name": "nebula-strike",
  "version": "1.0.0",
  "dependencies": {
    "@capacitor/android": "^6.0.0",
    "@capacitor/cli": "^6.0.0",
    "@capacitor/core": "^6.0.0"
  },
  "capacitor": {
    "platforms": ["android"]
  }
}
EOF
  echo "Created package.json"
fi

if [ -f capacitor.config.json ]; then
  echo "capacitor.config.json already exists, skipping."
else
  cat > capacitor.config.json << 'EOF'
{
  "appId": "com.nebulastrike.game",
  "appName": "Nebula Strike",
  "webDir": "www"
}
EOF
  echo "Created capacitor.config.json"
fi

echo "Done. Run: ./build-apk.sh"
