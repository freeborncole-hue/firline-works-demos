#!/bin/sh
# Rebuilds app.js from src/. Needs three@0.170 and esbuild (NODE_PATH points at that folder).
cd "$(dirname "$0")"
export NODE_PATH="${NODE_PATH:-/workspace/firline-demos/_work/node_modules}"
"$NODE_PATH/.bin/esbuild" src/main.js --bundle --minify --target=es2021 --format=iife --outfile=app.js
