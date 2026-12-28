#!/usr/bin/env bash
# Smart Network Manager – uninstaller
# Removes compiled binaries and app data. Does NOT remove source code.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
APP_DATA="$HOME/Library/Application Support/smart-network-manager"

echo "========================================"
echo " Smart Network Manager – Uninstall"
echo "========================================"
echo ""

read -r -p "Remove compiled binaries and app data? This does not remove source code. [y/N] " confirm
if [[ "$confirm" != "y" && "$confirm" != "Y" ]]; then
  echo "Aborted."
  exit 0
fi

# Remove compiled binaries
echo "Removing binaries..."
rm -f "$PROJECT_DIR/bin/snm-wifi-helper"
rm -f "$PROJECT_DIR/bin/snm-git"

# Remove app data (SQLite db, logs)
if [[ -d "$APP_DATA" ]]; then
  echo "Removing app data: $APP_DATA"
  rm -rf "$APP_DATA"
fi

# Remind user to remove shell alias
echo ""
echo "Done."
echo ""
echo "If you added the git alias to ~/.zshrc, remove these lines:"
echo "  alias git='...snm-git'"
echo "  export SNM_HELPER_PATH='...'"
echo ""
echo "If you configured Postman proxy, disable it in Postman > Settings > Proxy."
