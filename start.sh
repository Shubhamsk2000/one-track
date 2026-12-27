#!/bin/sh
# Starts the platform and opens it in your browser. Ctrl+C stops it.
cd "$(dirname "$0")" || exit 1
(sleep 1; xdg-open http://localhost:8420 2>/dev/null || open http://localhost:8420 2>/dev/null) &
exec python3 server.py
