set -eu
source ./env.sh
flags=()
if [[ $1 == mt ]]; then flags+=(-DCMAKE_C_FLAGS=-pthread -DCMAKE_CXX_FLAGS=-pthread); fi
emcmake cmake -G Ninja -DCMAKE_BUILD_TYPE=Release -DVITA3K_WEB_MEMORY64=ON -DVITA3K_WEB_JIT_TESTS=ON -DVITA3K_WEB_DISPLAY_FIXTURE=OFF -DCMAKE_CXX_SCAN_FOR_MODULES=OFF -DCMAKE_POLICY_VERSION_MINIMUM=3.10 -DVITA3K_WEB_FFMPEG_URL="$PWD/ff.tar.xz" -DVITA3K_HOST_CLANG="$PWD/emsdk/upstream/bin/clang" -S src -B "$1" "${flags[@]}"
