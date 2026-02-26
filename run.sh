#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
# Use X11 backend; avoids hang on some Wayland setups
export SDL_VIDEODRIVER="${SDL_VIDEODRIVER:-x11}"
if [[ ! -d .venv ]]; then
  python3 -m venv .venv
fi
.venv/bin/pip install -q -r requirements.txt
exec .venv/bin/python main.py
