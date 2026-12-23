# Install on a computer

Everything is in one download: the app, all emulators and the game Star Chime.

**[Download PocketFold-Computer.zip](https://github.com/Farmeobaasje/PocketFold/raw/download/PocketFold-Computer.zip)** (64 MB)

## Windows 10 and 11

1. Right-click the downloaded zip and choose **Extract All**. Do not start the files from inside the zip.
2. Open the `PocketFold` folder and double-click **Install PocketFold.bat**.
3. If Windows shows a blue "Windows protected your PC" screen, choose **More info**, then **Run anyway**. Windows shows this for programs without a paid signature.
4. PocketFold opens in your browser. You can now delete the folder and the zip.

The installer copies PocketFold to your own user folder (`%LOCALAPPDATA%\PocketFold`) and adds a shortcut to your desktop and Start menu. It needs no administrator rights and changes no Windows settings.

**Start:** use the shortcut. A small PocketFold window appears on the taskbar. That is the server; keep it open while you play.

**Stop:** close that window.

**Update:** download the new zip and run **Install PocketFold.bat** again. Your games and saves stay.

**Remove:** run **Uninstall PocketFold.bat** from the zip. Games and saves in your browser stay. To remove those too, clear the browser data of `localhost`.

## Mac and Linux

You need Python 3.

1. Unzip the download and open a terminal in the `PocketFold` folder.
2. Run `sh start-mac-linux.sh`.
3. PocketFold opens in your browser. Press Ctrl+C in the terminal to stop.

## Your first game

Star Chime is already in your GBA library. Choose **GBA** in the menu on the left and click **Play now**.

For your own games, click **+ File** and pick a file.

![The GBA library with Star Chime](images/library.webp)

Continue with [How to play](playing.md).

## Good to know

- PocketFold runs at `http://localhost:8642/pocketfold/`. Only your own computer can open it.
- Games and saves are stored in the browser you use. Another browser has its own, empty library.
- You need no internet connection, except for online cover art.
- To play on a phone, use the [online version](https://terryvandenende.nl/pocketfold/) or [your own web server](web-server.md). A phone cannot open the version on your computer.

## Problems

| Problem | Solution |
| --- | --- |
| "Unzip the whole PocketFold zip first" | You started the file from inside the zip. Extract everything first. |
| "Port 8642 is used by another program" | Close that program, or restart the computer, and start PocketFold again. |
| The page does not open | Check that the PocketFold window is open, then go to `http://localhost:8642/pocketfold/`. |
| The browser says it cannot connect | The PocketFold window was closed. Use the shortcut again. |
| "Installing failed" | Close all PocketFold windows and run the installer again. The previous version stays in place. |
