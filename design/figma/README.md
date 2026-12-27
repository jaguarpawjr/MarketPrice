# MarketPrice in Figma

> **Out of date:** the app changed on 27 December 2026. The Figma file, `code.js` and `svg/` show the earlier version,
> without the map, photos and lighter blue. The generator needs updating before it is run again.

This folder builds the MarketPrice design as an editable Figma file. It is generated from the working app, so
the design and the product match.

**[Open the design in Figma](https://www.figma.com/design/ZaXHLHYwm3mKguCirt2j4r)**. The file is private until its owner shares it.

| Page | Contents |
|---|---|
| **Design system** | 19 color variables, 20 text styles and 84 components used in the screens |
| **Screens** | 37 frames: 15 screens and states at phone and desktop size, 7 main screens at tablet size |

To try the prototype, open the Screens page, press **Play** and pick a walkthrough.

## Build another copy

The steps below make a fresh copy with the plugin in this folder, for example after the app changes. You need the **Figma desktop app**. Figma does not load local plugins in the browser.

1. Open a new, empty design file.
2. Choose **Plugins → Development → Import plugin from manifest…** and select `manifest.json` in this folder.
3. Run **Plugins → Development → MarketPrice design builder**. Wait for the message "MarketPrice design created".
4. Rename the file and share it as usual.

Each run adds two new pages, so use an empty file. The plugin does not use the network.

The plugin names its pages "MarketPrice design system" and "MarketPrice screens", and uses color styles where the
linked file uses color variables.

## Without the desktop app

Drag the files in [`svg`](svg) into Figma in the browser. Text and shapes can be edited, but there are no styles,
components or prototype links.

## Good to know

- **Font:** the design uses Archivo, with a condensed cut for headings and prices. Figma has no condensed
  cut of Archivo, so headings and prices use Archivo Narrow, which is slightly narrower and lighter than in the app.
- **Layout:** buttons and tags use auto layout. Screens are positioned exactly and do not reflow when resized.
- **Links:** clickable areas are in a group called "Prototype links" on each frame. Trends always opens the tomato
  screen, and filters other than retail and wholesale do not change the view.
- **Sample data:** all prices are illustrative.

## Update it after changing the app

```sh
npm run design:figma
```

This rewrites `code.js` and `svg/`. Run the plugin again in a new file. Edits made in Figma do not flow back to the app.
