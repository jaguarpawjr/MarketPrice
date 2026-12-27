# MarketPrice in Figma

> **One step left:** `code.js` and `svg/` match the app as of 27 December 2026. The linked Figma file still shows the
> earlier look, without the map, photos and softer blue. [Run the plugin once](#update-the-linked-file) to update it,
> then delete this note.

This folder builds the MarketPrice design as an editable Figma file. It is generated from the working app, so
the design and the product match.

**[Open the design in Figma](https://www.figma.com/design/ZaXHLHYwm3mKguCirt2j4r)**. The file is private until its owner shares it.

After the update it holds:

| Page | Contents |
|---|---|
| **Design system** | 19 color variables, 25 text styles, 3 shadow styles and 143 components used in the screens |
| **Screens** | 43 frames: 17 screens and states at phone and desktop size, 9 main screens at tablet size |

To try the prototype, open the Screens page, press **Play** and pick a walkthrough.

## Update the linked file

You need the **Figma desktop app** and edit access to the file. Figma does not load local plugins in the browser.

1. Open the file in the desktop app.
2. Choose **Plugins → Development → Import plugin from manifest…** and select `manifest.json` in this folder. You only do this once.
3. Run **Plugins → Development → MarketPrice design builder**. Wait for the message "MarketPrice design updated".

The plugin saves a version first, so the old design stays in the file's version history. It then replaces the frames,
text styles and components it made before. **Changes made inside those frames are replaced too**, so keep your own work
in separate frames, which it leaves alone. Links to old frames stop working. The plugin does not use the network.

To make a fresh copy instead, run it in a new, empty file.

## Without the desktop app

Drag the files in [`svg`](svg) into Figma in the browser. Text and shapes can be edited, but there are no styles,
components or prototype links.

## Good to know

- **Font:** Figtree, as in the app. The app lines up digits in columns; the design uses Figtree's normal digits.
- **Photos and map:** the produce photos are components. The map background is a picture from OpenStreetMap, with the
  pins, buttons and credit as editable layers. Keep the credit if you reuse the map.
- **Layout:** buttons and tags use auto layout. Screens are positioned exactly and do not reflow when resized.
- **Links:** clickable areas are in a group called "Prototype links" on each frame. Trends always opens the tomato
  screen, the map zooms in only on Kumasi Central, and filters other than retail and wholesale do not change the view.
- **Sample data:** all prices are illustrative.

## After changing the app

```sh
npm run design:figma
```

This rewrites `code.js` and `svg/`. It needs an internet connection for the map picture. Then run the plugin again in the
linked file. Edits made in Figma do not flow back to the app.
