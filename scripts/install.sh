#!/usr/bin/env bash
# Smart Network Manager – installer
# Run from project root: bash scripts/install.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
BIN_DIR="$PROJECT_DIR/bin"
HELPER_SRC="$PROJECT_DIR/native/wifi-helper"
ELECTRON_CACHE="$HOME/.cache/electron/v30.5.1"
ELECTRON_MIRROR="https://cdn.npmmirror.com/binaries/electron"

echo "========================================"
echo " Smart Network Manager – Install"
echo "========================================"
echo ""

# 1. Compile Swift helper
echo "[1/6] Compiling WiFi helper (Swift)..."
mkdir -p "$BIN_DIR"
swiftc -framework CoreWLAN -framework Foundation \
  "$HELPER_SRC/wifi.swift" \
  "$HELPER_SRC/main.swift" \
  -o "$BIN_DIR/snm-wifi-helper"
chmod +x "$BIN_DIR/snm-wifi-helper"
echo "      Done: $BIN_DIR/snm-wifi-helper"

# 2. Copy git wrapper
echo "[2/6] Installing git wrapper..."
cp "$PROJECT_DIR/cli/git-wrapper/snm-git" "$BIN_DIR/snm-git"
chmod +x "$BIN_DIR/snm-git"
echo "      Done: $BIN_DIR/snm-git"

# 3. Install npm dependencies
echo "[3/6] Installing Node.js dependencies..."
cd "$PROJECT_DIR"
ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm install --silent
echo "      Done."

# 4. Download Electron binary if needed
ELECTRON_ZIP="$ELECTRON_CACHE/electron-v30.5.1-darwin-arm64.zip"
ELECTRON_DIST="$PROJECT_DIR/node_modules/electron/dist/Electron.app"
if [[ ! -d "$ELECTRON_DIST" ]]; then
  echo "[4/6] Downloading Electron binary (from mirror)..."
  mkdir -p "$ELECTRON_CACHE"
  if [[ ! -f "$ELECTRON_ZIP" ]]; then
    curl -L --progress-bar "$ELECTRON_MIRROR/v30.5.1/electron-v30.5.1-darwin-arm64.zip" \
      -o "$ELECTRON_ZIP"
  fi
  echo "      Extracting..."
  unzip -q "$ELECTRON_ZIP" -d "$PROJECT_DIR/node_modules/electron/dist"
  echo -n "Electron.app/Contents/MacOS/Electron" > "$PROJECT_DIR/node_modules/electron/path.txt"
  echo "      Done."
else
  echo "[4/6] Electron binary already present. Skipping download."
fi

# 5. Build
echo "[5/6] Building app..."
npm run build:main
npm run build:renderer
echo "      Done."

# 6. Package .app
echo "[6/6] Packaging macOS .app..."
CSC_IDENTITY_AUTO_DISCOVERY=false node_modules/.bin/electron-builder --mac dir --publish=never
cp -R "$PROJECT_DIR/dist/mac-arm64/Smart Network Manager.app" "/Applications/Smart Network Manager.app"
echo "      Installed to /Applications/Smart Network Manager.app"

echo ""
echo "========================================"
echo " Installation complete."
echo ""
echo " The app is now in your Applications folder."
echo " Double-click 'Smart Network Manager' to open."
echo ""
echo " To set up the git wrapper, add to ~/.zshrc:"
echo "   alias git='/Applications/Smart Network Manager.app/Contents/Resources/bin/snm-git'"
echo "   export SNM_HELPER_PATH='/Applications/Smart Network Manager.app/Contents/Resources/bin/snm-wifi-helper'"
echo ""
echo " To set up Postman proxy:"
echo "   Settings > Proxy > Custom Proxy: 127.0.0.1:18877"
echo "========================================"
