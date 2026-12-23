export PATH="$PWD/tools/node_modules/.bin:$PATH"
export PYTHONPATH=$PWD/deps
export PATH="$PWD/deps/bin:$PATH"
source "$PWD/emsdk/emsdk_env.sh" >/dev/null 2>&1
export EMCC_CORES=5
export BINARYEN_CORES=5
