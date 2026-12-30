# Matrix Rain New Tab

![Matrix Rain New Tab: stop time, cut the code, type anything](store/images/banner-1400x560.png)

A Chrome extension that turns the New Tab page into an interactive digital rain. No tracking, no external requests, no dependencies.

![Hold the mouse and time stops: a shot of light crosses the rain and the clock](store/images/1-bullet-time.png)

| | |
|---|---|
| ![The screen cut to pieces that slide apart](store/images/2-shards.png) | ![Flying through the rain in 3D](store/images/3-flight.png) |
| ![Commands, quick links and a message in the rain](store/images/4-terminal.png) | ![The six colours](store/images/5-colours.png) |

## What it does

- **The rain reacts.** It bends around the pointer, a click sends a shockwave, holding the button slows time down while bullets at full speed cut the whole picture into sliding shards.
- **The clock is made of rain.** Digits light up as the code falls through them.
- **Quotes from the Matrix trilogy hide in it.** You can add your own phrases.
- **Red pill or blue pill.** Everything on, or just a slow rain and the time. Type `pill blue` or pick the mode in the settings.
- **3D mode.** Fly through the rain, steering with the mouse.
- **Search and commands.** Click the page and type: plain text goes to your default search engine.
- **Quick links, six colours,** and a rain that gets heavier at night. A few things are not listed here.

## Commands

| Type | To |
|---|---|
| `gh cats`, `gh owner/repo`, `yt`, `wiki`, `maps` | Search a site, or open a repository |
| `theme amber` | Change colour: green, amber, ice, violet, crimson, mono |
| `pill blue`, `3d on`, `clock off` | Switch modes |
| `speed 1.5`, `density 0.5` | Tune the rain |
| `say Hello`, `quote` | Write in the rain, or call up a line from the films |
| `settings`, `help` | Open the panels |
| `?help` | Search for something that looks like a command |

## Install

1. Download the zip from the [latest release](https://github.com/ngshya/MatrixRainNewTab/releases/latest) and extract it.
2. Open `chrome://extensions` and turn on Developer mode.
3. Choose **Load unpacked** and pick the extracted folder.

Chrome gives the keyboard to the address bar when a tab opens, so click the page once before typing in it.

## Permissions

- `search`: send what you type to your default search engine.
- `storage`: remember your settings, synced by Chrome if you use sync.

[Privacy policy](PRIVACY.md): the developer receives nothing.

## Development

Needs Node 22 or newer.

```bash
npm install
npx playwright install chromium
npm test
```

Rules, layout and release process are in [AGENTS.md](AGENTS.md).

## Credits

The first version was based on [this pen](https://codepen.io/yaclive/pen/EayLYO) by yaclive. Version 2 is a rewrite.

Inspired by *The Matrix*, written and directed by the Wachowskis. The title, the characters and the quoted lines belong to their owners. This is an unofficial, free, non-commercial fan project, not affiliated with or endorsed by Warner Bros.

## Licence

[Matrix Rain New Tab License 1.0](LICENSE). In short:

- **Non-commercial use:** you can use, change and share it, with credit and a link to this repository.
- **Derived works:** if you share one, publish its complete source code, under this same licence.
- **Commercial use:** not allowed without an agreement. [Open an issue](https://github.com/ngshya/MatrixRainNewTab/issues) to ask.

The licence does not cover the names and the quoted lines of the films. Version 2.2.1 was published under the MIT licence.
