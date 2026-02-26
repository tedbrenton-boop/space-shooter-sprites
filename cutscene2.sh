#!/bin/bash
cd "$(dirname "$0")"
echo "Starting server on http://localhost:8080/cutscene2.html"
python3 -m http.server 8080 &
SERVER_PID=$!
sleep 1
xdg-open "http://localhost:8080/cutscene2.html" 2>/dev/null || open "http://localhost:8080/cutscene2.html" 2>/dev/null
echo "Press Ctrl+C to stop"
trap "kill $SERVER_PID 2>/dev/null; exit" INT
wait
