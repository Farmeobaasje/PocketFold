#!/usr/bin/env bash
# PocketFold 10.18 build of the GAEMBOY 3DS engine (same options as azahar-web/scripts/build.sh, plus ENV for the per-game shader cache path).
# usage: CORES=~/cores pf-build.sh BUILD_DIR OUT_DIR ["EXTRA_CFLAGS"] ["EXTRA_LINK"]
# CORES holds emsdk/ and gaemboy/src/ (see setup.sh), with pf-engine.patch applied.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
CORES=${CORES:-$HOME/cores}
SRC=$CORES/gaemboy/src
AZ="$SRC/third_party/azahar-full"
FRONT="${FRONTEND:-$SRC/azahar-web/frontend/gaemboy3ds_web.cpp}"
BUILD="$1"; OUT="$2"; XC="${3:-}"; XL="${4:-}"
source "$CORES"/emsdk/emsdk_env.sh >/dev/null 2>&1
CFLAGS="-pthread -fwasm-exceptions -sSUPPORT_LONGJMP=wasm -ffile-prefix-map=$SRC/= -ffile-prefix-map=$HOME/= $XC"
LINK_FLAGS="-pthread -fwasm-exceptions -sSUPPORT_LONGJMP=wasm $XL \
 -sPTHREAD_POOL_SIZE=navigator.hardwareConcurrency+8 -sMIN_WEBGL_VERSION=2 -sMAX_WEBGL_VERSION=2 -sFULL_ES3=1 -sOFFSCREENCANVAS_SUPPORT=1 \
 -sALLOW_MEMORY_GROWTH=1 -sINITIAL_MEMORY=1024MB -sMAXIMUM_MEMORY=4GB \
 -sSTACK_SIZE=8MB -sDEFAULT_PTHREAD_STACK_SIZE=2MB \
 -sMODULARIZE=1 -sEXPORT_ES6=1 -sEXPORT_NAME=createGaemboy3DS -sENVIRONMENT=web,worker \
 -sFORCE_FILESYSTEM=1 -lworkerfs.js -lidbfs.js \
 -sEXPORTED_FUNCTIONS=_main,_malloc,_free,_gb3ds_state,_gb3ds_state_size,_gb3ds_tick,_gb3ds_camera_buffer,_gb3ds_microphone_active,_gb3ds_save_state_file,_gb3ds_load_state_file,_gb3ds_cheat_count,_gb3ds_cheat_name,_gb3ds_cheat_code,_gb3ds_cheat_enabled,_gb3ds_cheat_add,_gb3ds_cheat_set_enabled,_gb3ds_cheat_remove,_gb3ds_cheat_clear,_gb3ds_pf_stats,_gb3ds_pf_prepare,_gb3ds_pf_extra \
 -sEXPORTED_RUNTIME_METHODS=FS,WORKERFS,IDBFS,ENV,wasmMemory,addRunDependency,removeRunDependency,UTF8ToString"
if [ ! -f "$BUILD/CMakeCache.txt" ]; then
  emcmake cmake -S "$AZ" -B "$BUILD" \
    -DCMAKE_BUILD_TYPE=Release -DENABLE_GENERIC=ON -DENABLE_LIBRETRO=ON \
    -DENABLE_OPENGL=ON -DENABLE_VULKAN=OFF -DENABLE_SOFTWARE_RENDERER=ON \
    -DENABLE_TESTS=OFF -DENABLE_LTO=OFF -DCITRA_WARNINGS_AS_ERRORS=OFF \
    -DCITRA_USE_PRECOMPILED_HEADERS=OFF -DENABLE_MICROPROFILE=OFF \
    -DCMAKE_C_FLAGS="$CFLAGS" -DCMAKE_CXX_FLAGS="$CFLAGS -include $HERE/pf-prelude.h" \
    -DGAEMBOY3DS_FRONTEND="$FRONT" \
    -DGAEMBOY3DS_LINK_FLAGS="$LINK_FLAGS"
fi
make -k -C "$BUILD" -j"$(nproc)" gaemboy3ds
mkdir -p "$OUT"
cp "$BUILD"/bin/Release/gaemboy3ds.js "$BUILD"/bin/Release/gaemboy3ds.wasm "$OUT"/
ls -la "$OUT"
echo BUILD-DONE
