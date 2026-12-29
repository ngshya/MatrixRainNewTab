# Chrome Web Store

Everything needed to fill in the [developer dashboard](https://chrome.google.com/webstore/devconsole). Nothing in this folder ships with the extension.

## Package

Upload `matrix-rain-new-tab-<version>.zip` from the [latest release](https://github.com/ngshya/MatrixRainNewTab/releases/latest), as it is.

The first version was published in 2021 with the id `edkbdgchcemmceajdlebhmiigahoplig`. If it is still in the dashboard, open it and choose **Package > Upload new package** instead of creating a new item: the id, the reviews and the users stay.

## Store listing

| Field | Value |
|---|---|
| Title and summary | Taken from the manifest |
| Description | [description.txt](description.txt) |
| Category | Functionality & UI |
| Language | English |
| Store icon | [128.png](../extension/icons/128.png) |
| Screenshots | `images/1` to `images/5`, in this order |
| Small promo tile | [tile-440x280.png](images/tile-440x280.png) |
| Marquee promo tile | [banner-1400x560.png](images/banner-1400x560.png) |
| Homepage URL | https://github.com/ngshya/MatrixRainNewTab |
| Support URL | https://github.com/ngshya/MatrixRainNewTab/issues |
| Mature content | No |

## Privacy

**Single purpose**

> Replaces the New Tab page with an interactive digital rain that shows the time and lets the user search the web and open their own links.

**Permission justification: `search`**

> Text typed in the box on the new tab page is sent to the user's default search engine with chrome.search.query, only when the user confirms it. The extension never chooses or changes the search engine.

**Permission justification: `storage`**

> Saves the user's settings (colour, speed, effects, name, phrases and quick links) with chrome.storage.sync, so that they are the same on all their devices, and a flag in chrome.storage.session so that the intro plays once per browser start.

**Remote code:** No, I am not using remote code. All scripts are in the package.

**Data usage:** tick no category, since nothing reaches the developer. Then tick the three statements at the bottom.

**Privacy policy URL:** https://github.com/ngshya/MatrixRainNewTab/blob/main/PRIVACY.md

## Distribution

Free, public, all regions. Trader status: non-trader, for a free project without commercial purposes.

## Notes for the reviewer

> Open a new tab to see the extension. Click the page once and type "help" for the list of commands. Hold the mouse button on the rain for the bullet time effect. No account is needed.

## Pictures

`npm run store-images` draws the icons and all the pictures again from the real extension. Look at the result before committing it.
