#!/bin/bash
cd "$(dirname "$0")"
echo "Starting Nebula Strike (Sprite Edition) on http://localhost:8081"
python3 -m http.server 8081 &
SERVER_PID=$!
sleep 1
xdg-open "http://localhost:8081/index.html" 2>/dev/null || open "http://localhost:8081/index.html" 2>/dev/null
echo "Press Ctrl+C to stop"
trap "kill $SERVER_PID 2>/dev/null; exit" INT
wait
