#!/bin/sh
# Reconstruct PNG/fonts/webp from bin-src/*.b64 (the GitHub MCP cannot push binary blobs).
set -e
cd "$(dirname "$0")/.."
find bin-src -type f -name '*.b64' | while read -r f; do
  rel=${f#bin-src/}
  out=${rel%.b64}
  mkdir -p "$(dirname "$out")"
  base64 -d "$f" > "$out"
done
