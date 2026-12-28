#!/bin/zsh
set -e
cd "$(dirname "$0")"

SRCS=(Sources/SmartNetworkManager/*.swift)
OUT=build-swift
APP=release-swift/Smart\ Network\ Manager.app

mkdir -p "$OUT"
mkdir -p "release-swift"

echo "[1/3] Compiling Swift..."
swiftc -O -parse-as-library \
  -target arm64-apple-macosx13.0 \
  -framework SwiftUI \
  -framework AppKit \
  -framework CoreWLAN \
  -framework CryptoKit \
  ${SRCS[@]} \
  -o "$OUT/SmartNetworkManager"

echo "[2/3] Building .app bundle..."
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS"

cp "$OUT/SmartNetworkManager" "$APP/Contents/MacOS/Smart Network Manager"

cat > "$APP/Contents/Info.plist" << 'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Smart Network Manager</string>
  <key>CFBundleDisplayName</key><string>Smart Network Manager</string>
  <key>CFBundleIdentifier</key><string>com.bri.smart-network-manager</string>
  <key>CFBundleExecutable</key><string>Smart Network Manager</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleVersion</key><string>2.0</string>
  <key>CFBundleShortVersionString</key><string>2.0</string>
  <key>LSMinimumSystemVersion</key><string>13.0</string>
  <key>LSUIElement</key><true/>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST

echo "[3/3] Code signing..."
codesign --force --sign - "$APP"

echo ""
echo "Done: $PWD/$APP"
echo "Installing to /Applications..."
rm -rf "/Applications/Smart Network Manager.app"
cp -R "$APP" "/Applications/Smart Network Manager.app"
echo "Installed. Open from Launchpad or:"
echo "  open '/Applications/Smart Network Manager.app'"
