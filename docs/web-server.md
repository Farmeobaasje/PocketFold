# Install on a web server

With your own website you can play on every device, including your phone.

You need web hosting with **HTTPS** and **PHP 8.0 or newer**. A database is not needed.

## Install

1. Download [PocketFold-Website.zip](https://github.com/Farmeobaasje/PocketFold/raw/download/PocketFold-Website.zip) (64 MB) and unzip it. All emulators are included.
2. Upload `httpdocs/pocketfold` to the public folder of your site. That folder is often called `httpdocs`, `public_html` or `www`.
3. Upload `foldgba-private` **next to** the public folder, not inside it. PHP must be able to write to it.
4. Open `https://your-site.example/pocketfold/`. The app works right away, without signing in.

```
your hosting
├── httpdocs            the public folder; may have another name
│   └── pocketfold
└── foldgba-private     not public
```

Can you not place anything next to the public folder? Then this hosting is not suitable: settings and the hashed password would be public.

## The admin page

At `/pocketfold/admin/` you see the visitor counter and change the settings of the site. Visitors do not need it.

1. Make a text file called `setup-code.txt` with a code of your choice in CAPITALS, and put it in `foldgba-private`.
2. Open `https://your-site.example/pocketfold/admin/`, enter the code and choose a password.
3. Delete `setup-code.txt`.

![The first time: choose a password](images/admin-setup.webp)

The counter counts each device once a day, without cookies. IP addresses are only stored in hashed form, until the next day with visitors. When you are signed in, your own visits do not count.

![The visitor counter, with example figures](images/admin.webp)

## Update

Upload the same two folders again and replace the files. Keep these files in `foldgba-private`, because they are yours:

- `state.json`: settings and the hashed password
- `stats.json`: the visitor counter
- `skin-…`: a skin you uploaded
- `eigen`: files only you can see, if you made that folder

Never publish these files.

## Files only you can see

Do you have skins that you do not want to show to visitors? Build PocketFold with those skins in `extra/` (see [Development](development.md)). Put the files in `dist/foldgba-private/app-v8/src` that differ from a build without them in `foldgba-private/eigen/src`. While you are signed in as admin, PocketFold uses those files instead of the normal ones.

## Forgot the password

Delete `state.json` and make a new `setup-code.txt`. This also resets the site settings. The visitor counter stays.

## Problems

| Problem | Solution |
| --- | --- |
| "De privémap van PocketFold ontbreekt of is niet schrijfbaar" | `foldgba-private` is in the wrong place, or PHP may not write to it. |
| 3DS, PSP or PS Vita does not start | Check that you use HTTPS and that your hosting does not change the headers that PHP sends. |
| An emulator does not load | The upload was incomplete. Compare the file sizes and upload the missing files again. |

Do you offer the site to others? Read [THIRD_PARTY.md](../THIRD_PARTY.md) first. Snes9x may not be used commercially.
