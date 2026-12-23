set -eu
source ./env.sh
target=vita3k_web_jit
if [[ $1 == mt ]];then target=${target}_mt;fi
ninja -k 15 -C "$1" -j"${2:-6}" "$target"
