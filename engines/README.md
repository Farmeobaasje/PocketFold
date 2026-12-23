# Emulator cores

The compiled cores are over 90 MB together and are not in git. Put them in `extra/`, using the paths in [files.txt](files.txt). `SHA256SUMS` has the checksums of the versions PocketFold was made with (`cd extra && sha256sum -c ../engines/SHA256SUMS`).

**EmulatorJS (GB, GBC, GBA, NES, SNES, DS).** Version 4.2.3 of https://github.com/EmulatorJS/EmulatorJS. The `fceumm`, `snes9x`, `melonds`, `desmume2015` and `mgba` cores come unchanged from that version. All except `mgba` are repacked as zip, because the page's security policy blocks the 7z extractor:

    python3 engines/repack-cores.py OUTPUT_FOLDER fceumm-wasm.data snes9x-wasm.data ...

`pfmgba` is the same mGBA core under its own name, for GB and GBC. The script needs `pip install py7zr`.

**3DS.** Azahar through GAEMBOY 3DS Web, built for PocketFold with the changes in `3ds/pf-engine.patch`. Get the source with `3ds/setup.sh` and build with `3ds/pf-build.sh`. Then change the thread script name in `gaemboy3ds.js` to `thread.php`. See also `site/httpdocs/foldgba/pf10/3ds/SOURCE.txt` (Dutch).

**PS Vita.** https://github.com/notwindstone/vita3k-web, commit `8ae7655a0dcaf4092360b831915497f43b1db9f3`. Copy `vita/src/` over that source and create `pf_data.inc` with `browser/src/embed_font.py`. Put emsdk 7.0.5 in `emsdk/` and FFmpeg 7.1 as `ff.tar.xz` next to `config.sh`. Build with `config.sh st` and `build.sh st`, then the same with `mt`. The files in `pf10/vita/shaders` belong to the same project.

**PSP.** PPSSPP 1.20.4 as WebAssembly, from https://github.com/root-hunter/ppsspp-wasm. The exact commit of this build was not kept.
