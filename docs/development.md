# Development

PocketFold is plain JavaScript and PHP, without a framework or a package manager. Most comments in the code are in Dutch.

## Folders

| Folder | Contents |
| --- | --- |
| `site/` | Static files, in the same folders as on the server: `httpdocs/pocketfold` is public, `foldgba-private` is not |
| `src/` | Parts that `build/build.py` puts together: menu, Skins page, mascots, player and upscaling |
| `build/` | The build script, and tools to add skins and mascots |
| `engines/` | Where the emulator cores come from, and the changes to the 3DS and Vita engines |
| `installer/` | The Windows installer, the small local servers and the script that makes the downloads |
| `docs/` | This documentation |
| `extra/` | Not in git: the emulator cores and your own artwork |
| `dist/` | Not in git: the result of the build |

## Get the emulator cores

The quickest way is to copy them from the website download:

1. Unzip [PocketFold-Website.zip](https://github.com/Farmeobaasje/PocketFold/raw/download/PocketFold-Website.zip).
2. In the root of this repository, run:

   ```
   python3 engines/get-cores.py path/to/PocketFold-Website
   ```

The script copies the files in `engines/files.txt` to `extra/` and checks them. To get or build each core from its own source, see [Emulator cores](../engines/README.md).

## Build

You need Python 3.9 or newer.

```
python3 build/build.py
```

The complete site is now in `dist/`. The build lists only skins that have an image, in `site/` or in `extra/`.

## Run

You need PHP 8.0 or newer.

```
php -S localhost:8000 -t dist/httpdocs
```

Open `http://localhost:8000/pocketfold/`, with the slash at the end. On Mac and Linux, put `PHP_CLI_SERVER_WORKERS=4` in front of the command; loading is then faster.

## Make the downloads

```
python3 installer/make_package.py OUTPUT_FOLDER
```

This needs PHP and all cores in `extra/`. It makes `PocketFold-Computer.zip` and `PocketFold-Website.zip`. Your own artwork in `extra/` is never packed. The downloads are on the `download` branch, so the main branch stays small.

The computer version has no PHP. `installer/server.ps1` (Windows) and `installer/server.py` (Mac and Linux) are two versions of the same small server. Change both when you change one.
