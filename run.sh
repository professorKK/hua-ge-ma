#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname -- "$0")"
if [[ ! -f index.html ]]; then
    npm run build
fi
exec xdg-open "$PWD/index.html"
