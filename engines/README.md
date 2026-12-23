# Emulator cores

PocketFold uses emulators made by others. This page says where each one comes from and how to make it again.

**You only want to play?** The [downloads](../README.md#install-with-one-click) already include everything.

**You want to build PocketFold?** Copy the cores from the website download with one command. See [Development](../docs/development.md#get-the-emulator-cores).

The compiled cores are over 90 MB together, so they are not on the main branch. [files.txt](files.txt) lists all files and `SHA256SUMS` their checksums.

| Core | Systems | Source |
| --- | --- | --- |
| mGBA, FCEUmm, Snes9x, melonDS, DeSmuME | GB, GBC, GBA, NES, SNES, DS | [EmulatorJS 4.2.3](https://github.com/EmulatorJS/EmulatorJS/tree/v4.2.3) |
| Azahar | 3DS | [GAEMBOY 3DS Web](https://github.com/DomenicoGonnelli/gaemboy-3ds-web) with the changes in [3ds/](3ds/) |
| PPSSPP 1.20.4 | PSP | [ppsspp-wasm, commit 4d0564b](https://github.com/root-hunter/ppsspp-wasm/tree/4d0564bc687b86d2f88e132d79ea118e290b004b) |
| Vita3K | PS Vita | [vita3k-web, commit 8ae7655](https://github.com/notwindstone/vita3k-web/tree/8ae7655a0dcaf4092360b831915497f43b1db9f3) with the changes in [vita/](vita/) |

Licenses are in [THIRD_PARTY.md](../THIRD_PARTY.md).

## EmulatorJS (GB, GBC, GBA, NES, SNES, DS)

The cores come unchanged from EmulatorJS 4.2.3: `fceumm`, `snes9x`, `melonds`, `desmume2015` and `mgba`. All except `mgba` are repacked as zip, because the security policy of the page blocks the 7z extractor:

```
pip install py7zr
python3 engines/repack-cores.py OUTPUT_FOLDER fceumm-wasm.data snes9x-wasm.data ...
```

`pfmgba` is the same mGBA core under its own name, for GB and GBC.

## 3DS

1. Get the source with `3ds/setup.sh`. It applies `3ds/pf-engine.patch`.
2. Build with `3ds/pf-build.sh`.
3. In `gaemboy3ds.js`, change the name of the thread script to `thread.php`.

`site/httpdocs/pocketfold/pf10/3ds/SOURCE.txt` has more background, in Dutch.

## PS Vita

1. Copy `vita/src/` over the source of the commit above.
2. Create `pf_data.inc` with `browser/src/embed_font.py`.
3. Put emsdk 7.0.5 in `emsdk/`, and FFmpeg 7.1 as `ff.tar.xz` next to `config.sh`.
4. Run `config.sh st` and `build.sh st`, then both again with `mt`.

The files in `pf10/vita/shaders` belong to the same project.

## PSP

Built from the source above without changes. The commit was found afterwards: the engine contains functions that this commit added, and it is the newest one in that repository.
