#!/bin/sh
# Rebuilds app.js from src/. Needs: npm i three@0.170 esbuild (NODE_PATH points at that folder).
cd "$(dirname "$0")"
NODE_PATH="${NODE_PATH:-/workspace/firline-demos/_work/node_modules}" /workspace/firline-demos/_work/node_modules/.bin/esbuild src/main.js --bundle --minify --target=es2021 --format=iife --outfile=app.js
