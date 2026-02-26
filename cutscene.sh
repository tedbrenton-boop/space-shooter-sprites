#!/usr/bin/env bash
# Launch the Nebula Strike prologue cutscene
cd "$(dirname "${BASH_SOURCE[0]}")"
xdg-open cutscene.html 2>/dev/null || open cutscene.html 2>/dev/null || echo "Open cutscene.html in your browser"
