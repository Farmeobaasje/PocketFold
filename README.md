<p align="center">
  <img src="docs/images/banner.webp" alt="PocketFold on a foldable and on a phone: GB, GBC, GBA, NES, SNES, DS, 3DS, PSP and Vita" width="100%">
</p>

<p align="center">
  <a href="https://terryvandenende.nl/pocketfold/"><img src="docs/images/button-play.svg" alt="Play online" height="60"></a>
  <a href="https://github.com/Farmeobaasje/PocketFold/raw/download/PocketFold-Portable.zip"><img src="docs/images/button-download.svg" alt="Download for Windows, portable, 65 MB" height="60"></a>
  <a href="docs/README.md"><img src="docs/images/button-docs.svg" alt="Documentation" height="60"></a>
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#supported-systems">Systems</a> ·
  <a href="#skins">Skins</a> ·
  <a href="#install">Install</a> ·
  <a href="#questions">Questions</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

PocketFold plays your own retro games in the browser. Half-fold a foldable phone and it becomes a handheld: the game above the fold, the buttons below it. It also works on a regular phone, a tablet and a computer.

**PocketFold is vibecoded:** built by describing what it should do, letting AI write the code, and testing the result on real devices. The emulators inside are the work of [their own teams](#credits-and-licenses).

<p align="center">
  <img src="docs/images/demo.webp" alt="Star Chime being played on a foldable and on a phone" width="864">
  <br>
  <sub>Star Chime, the included GBA game, on a foldable and on a regular phone</sub>
</p>

## Features

- **Nine systems in one place.** From Game Boy to PS Vita, each with its own touch controls.
- **Made for the fold.** The picture and the buttons line up with the hinge, and you can adjust them.
- **Good on every phone.** Portrait skins put the same controls on a phone that does not fold.
- **Sharp picture.** GB, GBC, NES and SNES games can be upscaled to the full resolution of your screen.
- **Private.** Games and saves stay on your own device. They are never uploaded.
- **Everything you expect.** Save states, fast forward, controllers, keyboard and full screen, plus rewind and backups for GBA.
- **Four languages.** English, Dutch, Spanish and German.

## Supported systems

| System | Files | Emulator | Status |
| --- | --- | --- | --- |
| Game Boy, Game Boy Color | `.gb` `.gbc` | mGBA | Works |
| Game Boy Advance | `.gba` | mGBA | Works |
| NES | `.nes` | FCEUmm | Works |
| Super Nintendo | `.sfc` `.smc` | Snes9x | Works |
| Nintendo DS | `.nds` | melonDS or DeSmuME | Works |
| PSP | `.iso` `.cso` `.pbp` | PPSSPP | Works, needs a fast device |
| Nintendo 3DS | decrypted `.3ds` `.cci` `.cxi` `.cia` | Azahar | Experimental |
| PS Vita | `.vpk` `.zip` `.pkg` | Vita3K | Experimental, many games do not run |

PocketFold contains no commercial games, BIOS files or firmware. You use your own files. One game is included: **Star Chime**, a GBA game by the maker of PocketFold.

## Skins

Every system has its own skins. On a foldable:

![Skins for Game Boy, Game Boy Color, NES, SNES, DS and 3DS on a foldable](docs/images/gallery-fold.webp)

On a regular phone, with the Rode Zon ("red sun") set:

![Portrait skins for GB and GBC, GBA, NES, SNES, DS, 3DS, PSP and PS Vita](docs/images/gallery-phone.webp)

You can also [make your own skin](docs/skins.md). Templates are included.

## Install

You can [play online](https://terryvandenende.nl/pocketfold/) without installing anything. To run PocketFold on your own computer:

**Windows 10 and 11, portable**

1. Download [PocketFold-Portable.zip](https://github.com/Farmeobaasje/PocketFold/raw/download/PocketFold-Portable.zip) (65 MB) and unzip it.
2. Open the folder and double-click **PocketFold**.

PocketFold opens in its own window. There is nothing to install, and the emulators are included. Your games and saves are in the same folder, so you can take everything with you on a USB stick.

**Mac and Linux**

Download [PocketFold-Computer.zip](https://github.com/Farmeobaasje/PocketFold/raw/download/PocketFold-Computer.zip) (64 MB), unzip it and run `sh start-mac-linux.sh`. This needs Python 3 and opens PocketFold in your browser.

More detail, updating and moving your saves: [Install on a computer](docs/install-computer.md). To put it on your own website, see [Install on a web server](docs/web-server.md).

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/images/skins.webp" alt="The Skins page"><br><sub>Choose a skin per system</sub></td>
    <td width="50%"><img src="docs/images/options.webp" alt="The Options page"><br><sub>Options, languages and mascots</sub></td>
  </tr>
  <tr>
    <td><img src="docs/images/fold-menu.webp" alt="Playing on a foldable, and the game menu"><br><sub>Playing on a foldable, and the game menu</sub></td>
    <td><img src="docs/images/phone-menu.webp" alt="Playing on a phone, the game menu and its options"><br><sub>The same on a regular phone</sub></td>
  </tr>
</table>

## Questions

<details>
<summary><b>Do I need a foldable phone?</b></summary>
<br>

No. Go to **Skins** and turn on **I don't have a Fold** for portrait skins on a regular phone. On a computer you play with a keyboard or controller.
</details>

<details>
<summary><b>Which browser should I use?</b></summary>
<br>

A recent version of Chrome or Edge. 3DS, PSP and PS Vita need more from the browser and the device than the other systems.
</details>

<details>
<summary><b>Where are my games and saves?</b></summary>
<br>

In the Windows version: in the folder `Data`, next to the program. Everywhere else: in the browser of the device you play on. There they are gone if you clear the browser data, so [make a backup](docs/playing.md#saves-and-backups) of GBA saves you care about.
</details>

<details>
<summary><b>What does PocketFold send over the internet?</b></summary>
<br>

Never your games or saves. For GBA covers it can look up artwork online; you can turn that off under **More**. The website version has a visitor counter without cookies. The versions for your own computer have no counter.
</details>

<details>
<summary><b>Can you help me find games?</b></summary>
<br>

No. Please do not ask for games, BIOS files or firmware, or share links to them here.
</details>

## Documentation

| I want to | Read |
| --- | --- |
| install PocketFold on my computer | [Install on a computer](docs/install-computer.md) |
| add games, save, and change the controls | [How to play](docs/playing.md) |
| put PocketFold on my own website | [Install on a web server](docs/web-server.md) |
| make my own skin | [Make a skin](docs/skins.md) |
| change or build the code | [Development](docs/development.md) |
| know where the emulators come from | [Emulator cores](engines/README.md) |

## Contributing

Found a bug or have an idea? [Open an issue](https://github.com/Farmeobaasje/PocketFold/issues/new/choose). To change the code, start with [CONTRIBUTING.md](CONTRIBUTING.md). For security problems, see [SECURITY.md](SECURITY.md).

## Credits and licenses

PocketFold's own code is free software under the [GNU General Public License, version 3](LICENSE). You may use, change and share it, as long as versions you share stay under the same license.

The license does not cover the game Star Chime, or the skin, mascot and console pictures in `site/foldgba-private/app-v8/src/pf123` and `docs/images`. All rights to those are reserved. Parts by others keep their own licenses.

PocketFold is built on the work of the EmulatorJS, RetroArch, mGBA, FCEUmm, Snes9x, melonDS, DeSmuME, PPSSPP, Azahar and Vita3K developers. Their licenses are in [THIRD_PARTY.md](THIRD_PARTY.md). Snes9x may only be used non-commercially.

PocketFold is not affiliated with Nintendo, Sony or other rights holders. All names belong to their owners.
