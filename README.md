# PocketFold

Play your own retro games in the browser, built for foldables and regular phones.

**Try PocketFold online: https://terryvandenende.nl/foldgba/**

- Systems: GB, GBC, GBA, NES, SNES, DS, 3DS, PSP and PS Vita (the last one is experimental).
- Games and saves stay on your own device. The server only delivers the app.
- No games, BIOS files or firmware are included. Use your own files.
- App languages: English, Dutch, Spanish and German.

This is the source code of version 10.23, with the fixes from the code audit of 23 December 2026. Most code comments are in Dutch.

## Folders

| Folder | Contents |
| --- | --- |
| `site/` | Static files, in the same folders as on the server: `httpdocs/foldgba` is public, `foldgba-private` is not |
| `src/` | Parts that `build/build.py` puts together: menu, Skins page, mascots, player and upscaling |
| `build/` | Build script and tools for skins and mascots |
| `engines/` | Where the emulator cores come from, plus the changes to the 3DS and Vita engines |
| `extra/` | Not in git: put the emulator cores and your own artwork here |

## Build

You need Python 3.9 or newer. `make_skins.py` and `mascot_toevoegen.py` (adds a mascot) also need Pillow.

1. Put the emulator cores in `extra/`. See [engines/README.md](engines/README.md).
2. Run `python3 build/build.py`. The complete site is then in `dist/`.

## Install

You need a web server with HTTPS and PHP 8.0 or newer.

1. Copy `dist/httpdocs/foldgba` to the public folder of your site, so the app is at `/foldgba/`.
2. Copy `dist/foldgba-private` next to `httpdocs`, outside the public folder. PHP must be able to write to it.
3. Put a code of your choice, in CAPITALS, in `foldgba-private/setup-code.txt`.
4. Open the site, enter the code and choose a password. Then delete `setup-code.txt`.

To update, replace the same folders. `state.json` in `foldgba-private` holds your hashed password and settings: keep that file, and never publish it.

## Artwork

Skins with well-known game characters are not in this repository, because others own the rights. The Rode Zon skins, made for this project, cover the consoles that would otherwise have none. The build only lists skins that have an image; the GBA Fold skins are the exception, those are always listed. Put your own images in `extra/foldgba-private/app-v8/src/pf123/` under the ids in `src/skins/skins.json`.

## Licenses

The emulators are made by their own developers. See [THIRD_PARTY.md](THIRD_PARTY.md). Note that Snes9x may only be used non-commercially.

PocketFold is not affiliated with Nintendo, Sony or other rights holders. All names belong to their owners.
