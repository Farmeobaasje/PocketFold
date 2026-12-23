# Install on a computer

PocketFold for your computer contains the app, all emulators and the game Star Chime.

| Computer | Download |
| --- | --- |
| Windows 10 and 11 | **[PocketFold-Portable.zip](https://github.com/Farmeobaasje/PocketFold/raw/download/PocketFold-Portable.zip)** (65 MB) |
| Mac and Linux | **[PocketFold-Computer.zip](https://github.com/Farmeobaasje/PocketFold/raw/download/PocketFold-Computer.zip)** (64 MB) |

## Windows 10 and 11

1. Right-click the downloaded zip and choose **Extract All**. Do not start the program from inside the zip.
2. Open the `PocketFold` folder and double-click **PocketFold**.
3. If Windows shows a blue "Windows protected your PC" screen, choose **More info**, then **Run anyway**. Windows shows this for programs without a paid signature.

PocketFold opens in its own window. There is nothing to install. The first start takes a few seconds longer.

**Your games and saves** are in the folder `Data`, next to the program.

**Move or back up:** close PocketFold and copy the whole `PocketFold` folder, for example to a USB stick or another computer.

**Update:** close PocketFold, unzip the new version over the old folder and replace the files. `Data` stays.

**Remove:** delete the `PocketFold` folder. This also deletes your games and saves.

### You used the version with the installer

That version keeps working, and its games and saves stay where they are: in your browser. The portable version has its own library and cannot read them. To move a GBA save, choose **More**, **Create backup** in the old version. In the portable version, add the same game first and then choose **Restore**. Saves of the other systems cannot be moved yet, so finish those games in the old version.

You can still get the installer: it is in [PocketFold-Computer.zip](https://github.com/Farmeobaasje/PocketFold/raw/download/PocketFold-Computer.zip). Run **Install PocketFold.bat** to install or update, and **Uninstall PocketFold.bat** to remove it.

## Mac and Linux

You need Python 3.

1. Unzip `PocketFold-Computer.zip` and open a terminal in the `PocketFold` folder.
2. Run `sh start-mac-linux.sh`.
3. PocketFold opens in your browser. Press Ctrl+C in the terminal to stop.

## Your first game

Star Chime is already in your GBA library. Choose **GBA** in the menu on the left and click **Play now**.

For your own games, click **+ File** and pick a file.

![The GBA library with Star Chime](images/library.webp)

Continue with [How to play](playing.md).

## Good to know

- You need no internet connection, except for online cover art.
- The Mac and Linux version and the installed Windows version run at `http://localhost:8642/pocketfold/`. Only your own computer can open it. Games and saves are stored in the browser you use; another browser has its own, empty library.
- To play on a phone, use the [online version](https://terryvandenende.nl/pocketfold/) or [your own web server](web-server.md). A phone cannot open the version on your computer.

## Problems

| Problem | Solution |
| --- | --- |
| "Unzip the whole PocketFold folder first" | You started the program from inside the zip, or moved it out of its folder. Extract everything and start it there. |
| "PocketFold cannot save in this folder" | Move the folder to a place where you may write, such as your documents or a USB stick. |
| "PocketFold needs Microsoft Edge WebView2" | This part of Windows is missing. PocketFold opens the free Microsoft download page for you. |
| "Port 8642 is used by another program" | Mac, Linux and the installed version: close that program and start PocketFold again. |
| The page does not open in the browser | Mac, Linux and the installed version: check that the PocketFold window is open, then go to `http://localhost:8642/pocketfold/`. |
