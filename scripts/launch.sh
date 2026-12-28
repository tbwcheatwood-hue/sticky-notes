#!/bin/sh
# Sticky Notes launcher — used by the desktop .desktop entry.
# Builds on first run (or if build output is missing), then starts Electron.
set -e
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$APP_DIR"

if [ ! -x node_modules/.bin/electron ]; then
  echo "Installing dependencies…" >&2
  npm install --no-audit --no-fund
fi
if [ ! -f dist/index.html ] || [ ! -f dist-electron/main/main.js ]; then
  echo "Building Sticky Notes…" >&2
  npm run build
fi

# The SUID sandbox helper only works when it is root-owned (mode 4755).
# On rootless setups fall back to --no-sandbox so the app still launches.
if [ -u node_modules/electron/dist/chrome-sandbox ]; then
  exec ./node_modules/.bin/electron . "$@"
else
  exec ./node_modules/.bin/electron . --no-sandbox "$@"
fi
