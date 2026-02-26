#!/bin/bash
# Create a zip of the web game for upload (e.g. itch.io).
# Run from project root: ./make-upload-zip.sh

set -e
ZIPNAME="nebula-strike-upload.zip"
echo "Creating $ZIPNAME ..."
zip -r "$ZIPNAME" index.html js/sketch.js PLAY_DIMENSIONS.txt -x "*.git*"
echo "Done. Upload $ZIPNAME to itch.io (HTML project) or any static host."
echo "Tell players: Best at 800×600 or fullscreen (F)."
