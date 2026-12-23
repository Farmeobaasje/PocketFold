# PocketFold

Play your own retro games in the browser. Made for foldables, and also at home on a regular phone or computer.

![Star Chime on a foldable with the Cosmic skin, and on a phone with the Rode Zon skin](docs/images/hero.webp)

**[Try it online](https://terryvandenende.nl/pocketfold/)** · **[Download for Windows, Mac and Linux](https://github.com/Farmeobaasje/PocketFold/raw/download/PocketFold-Computer.zip)** · **[Documentation](docs/)**

## What it does

- Plays nine systems, each with its own touch controls and skins.
- On a foldable, the game is above the fold and the buttons are below it. On a regular phone you use portrait skins.
- Games and saves stay on your own device. Nothing is uploaded.
- Save states, fast forward, rewind (GBA), controller and keyboard support.
- In English, Dutch, Spanish and German.

| System | Files | Emulator |
| --- | --- | --- |
| Game Boy, Game Boy Color | `.gb` `.gbc` | mGBA |
| Game Boy Advance | `.gba` | mGBA |
| NES | `.nes` | FCEUmm |
| Super Nintendo | `.sfc` `.smc` | Snes9x |
| Nintendo DS | `.nds` | melonDS or DeSmuME |
| Nintendo 3DS (experimental) | decrypted `.3ds` `.cci` `.cxi` `.cia` | Azahar |
| PSP | `.iso` `.cso` `.pbp` | PPSSPP |
| PS Vita (experimental) | `.vpk` `.zip` `.pkg` | Vita3K |

PocketFold has no commercial games, BIOS files or firmware. Use your own files. One game is included: **Star Chime**, a GBA game by the maker of PocketFold.

## Install with one click

**Windows**

1. Download [PocketFold-Computer.zip](https://github.com/Farmeobaasje/PocketFold/raw/download/PocketFold-Computer.zip) (64 MB) and unzip it.
2. Double-click **Install PocketFold.bat**.

PocketFold opens in your browser and gets a shortcut on your desktop. All emulators are included, so there is nothing else to download.

**Mac and Linux:** unzip the same file and run `sh start-mac-linux.sh`.

More detail and help with problems: [Install on a computer](docs/install-computer.md).

## Documentation

| I want to | Read |
| --- | --- |
| install PocketFold on my computer | [Install on a computer](docs/install-computer.md) |
| add games, save, and change the controls | [How to play](docs/playing.md) |
| put PocketFold on my own website | [Install on a web server](docs/web-server.md) |
| make my own skin | [Make a skin](docs/skins.md) |
| change the code | [Development](docs/development.md) |
| know where the emulators come from | [Emulator cores](engines/README.md) |

![The Skins page](docs/images/skins.webp)

## Licenses

The emulators are made by their own developers. See [THIRD_PARTY.md](THIRD_PARTY.md). Snes9x may only be used non-commercially.

PocketFold is not affiliated with Nintendo, Sony or other rights holders. All names belong to their owners.
