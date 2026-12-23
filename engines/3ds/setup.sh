#!/usr/bin/env bash
# Fetches emsdk, GAEMBOY 3DS Web and Azahar at the versions PocketFold uses, and applies pf-engine.patch.
# usage: CORES=~/cores setup.sh
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
CORES=${CORES:-$HOME/cores}
mkdir -p "$CORES"; cd "$CORES"
[ -d emsdk ] || git clone -q --depth 1 https://github.com/emscripten-core/emsdk.git emsdk
(cd emsdk && ./emsdk install 7.0.5 && ./emsdk activate 7.0.5)
[ -d gaemboy/src ] || git clone -q https://github.com/DomenicoGonnelli/gaemboy-3ds-web.git gaemboy/src
cd gaemboy/src
git checkout -q 6b6285edbf145073247a43fd7cbe7ad1497e483f
bash azahar-web/scripts/fetch-azahar-full.sh
patch -p1 < "$HERE/pf-engine.patch"
