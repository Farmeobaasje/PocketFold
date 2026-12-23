# Make a skin

A skin is one picture with the screens and buttons at fixed positions.

![All templates](images/skin-templates.png)

## 1. Take a template

There are two kinds:

- **Fold skins:** 1990 × 2048 pixels, for foldables. GB, GBC, NES, SNES, DS and 3DS.
- **Portrait skins:** 1530 × 2720 pixels, for regular phones. Every system. GB and GBC share one.

The folder [skin-templates](skin-templates/) has two files for each:

- `…-template.png` shows the screens, buttons and fold with their names.
- `…-guides.png` has the same lines on a transparent background. Put it on top of your drawing.

For a GB, GBC or NES Fold skin, use the SNES template for the screen, and the positions in [skins.json](../src/skins/skins.json) for the buttons.

## 2. Draw

1. Use exactly the size of the template.
2. Make the pink areas pure black (`#000000`), without shine or text. The game goes there.
3. Draw the buttons on the blue shapes, at the same place and size. Leave out the letters; the app adds them.
4. Keep the orange dotted circles calm. The app puts the menu and fast forward buttons there.
5. Keep faces and text away from the yellow line. That is the fold.
6. Portrait only: the edge beside the screen, between y 200 and 1040, stretches on longer phones. Use straight lines there. Some buttons look slightly oval in the template; the app makes them round again.
7. Hide the guides and save as PNG.

Use your own artwork if you want to share the skin. Characters and logos from games belong to others.

## 3. Add it

You need Python 3.9 or newer with Pillow (`pip install pillow`).

1. Add a line to `src/skins/skins.json`, under `skins` for a Fold skin or under `portret` for a portrait skin. Choose a unique `id`. `glow` is the colour of the letters and `bg` the colour around the skin:

   ```json
   {"id": "rode-zon", "file": "rode-zon.png", "name": "Rode Zon", "glow": "#ffdba6", "bg": "#06161c"}
   ```

2. Put the PNG in a folder per system, for example `my-skins/snes/rode-zon.png`. The folder names are `gb`, `gbc`, `nes`, `snes`, `ds` and `3ds`. For portrait skins they are `gba`, `gb-gbc`, `nes`, `snes`, `ds`, `3ds`, `psp` and `vita`.
3. Convert:

   ```
   python3 build/make_skins.py my-skins extra/foldgba-private/app-v8/src/pf123 my-portrait-skins
   ```

   The folder after `make_skins.py` holds Fold skins, the last one portrait skins. Use `-` as the first folder if you only have portrait skins. The script stops if the size is wrong or a screen is not black.
4. [Build](development.md#build) PocketFold. Your skin is on the Skins page.

Are the buttons of a Fold skin for GB, GBC, NES or SNES somewhere else? Add their positions to the line, as `[centre x, centre y, radius]`. The other skins in the file show how.
