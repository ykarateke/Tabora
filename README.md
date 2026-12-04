<div align="center">

<img src="assets/logo/tabora.svg" alt="Tabora logo" width="96" height="96" />

# Tabora

**Turn your new tab into a calm, fast and fully customizable start page.**

A snap-to-grid dashboard of link groups and widgets over an animated day/night landscape.
Open source. No account. No tracking. Your data never leaves your browser.

[![Latest release](https://img.shields.io/github/v/release/ykarateke/Tabora?label=release&color=e0813a)](https://github.com/ykarateke/Tabora/releases/latest)
[![Release workflow](https://github.com/ykarateke/Tabora/actions/workflows/release.yml/badge.svg)](https://github.com/ykarateke/Tabora/actions/workflows/release.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4c8bf5.svg)](#install)

<img src="Docs/images/newtab-dark.png" alt="Tabora new tab page: link groups, clock and weather widgets over a night landscape" width="900" />

</div>

> **Heads-up:** the interface language is currently **Turkish**. An English UI is on the [roadmap](#roadmap-and-known-limitations). The technical design documents in [`Docs/`](Docs/README.md) are Turkish as well.

---

## Table of contents

- [Features](#features)
- [Install](#install)
- [Build from source](#build-from-source)
- [Privacy and permissions](#privacy-and-permissions)
- [How it works](#how-it-works)
- [Project structure](#project-structure)
- [Releases and versioning](#releases-and-versioning)
- [Contributing](#contributing)
- [Roadmap and known limitations](#roadmap-and-known-limitations)
- [License](#license)
- [Credits](#credits)

---

## Features

### A dashboard that snaps to a grid

- **Parcel grid.** The page is divided into fixed cells. Cards snap into cells, so layouts stay tidy and predictable.
- **Nothing gets pushed around.** Dropping a card onto an occupied spot sends it to the nearest free spot. Other cards never move, and the layout does not drift sideways.
- **Resize from any edge.** Drag the right edge, bottom edge or corner. Sizes snap to cells and stop at neighbouring cards.
- **Lock a card.** A locked card cannot be moved, resized or edited, and keeps its place even when the window is resized.
- **Cards grow with their content.** When you add links, a card extends downward if there is free space and scrolls internally if there is not. "Fit height" resizes a card to exactly its content.
- **Multiple pages** shown as tabs. Drag a link or card onto a tab to move it to that page. Tabs stay out of the way until you hover near them.
- **Keyboard friendly.** `Alt` + arrow keys nudge a focused card by one cell, `/` focuses the search bar, `Ctrl/Cmd+Enter` adds a link and keeps the form open.

### Link groups

- Add links with a title, description and an icon (automatic favicon, one of 5,500+ icons, or your own image).
- **List or tile view**, per-card **colour** (fill, top stripe or both), per-card **typography**, and an optional **link limit** with a "show more" button.
- **Open all links** of a group in background tabs.
- Drag links between groups or onto another page's tab.

### Widgets

| Widget | What it does |
| --- | --- |
| **Clock** | Large clock and date, optional seconds, extra time zones |
| **To-do** | Quick task list with check-off and hide-done |
| **Notes** | Free-form note that saves as you type |
| **Pomodoro** | Focus/break timer that keeps running across reloads |
| **Countdown** | Time remaining until a date you choose |
| **Weather** | Current conditions and a 3-day forecast ([Open-Meteo](https://open-meteo.com)), only after you pick a city |
| **Calendar** | Monthly calendar; first day of the week follows your regional settings |
| **Search** | Search box with its own search-engine picker |

### Look and feel

- **Animated day/night landscape** rendered with Three.js: half resolution, throttled to 20 fps, paused when the tab is hidden. It follows the real time of day, and can be turned off for a flat colour.
- **Six palettes** (Ink, Ocean, Forest, Sunset, Violet Night, Rose Dust) with light and dark modes, chosen automatically by time of day or fixed by you.
- **Your own wallpaper.** Upload an image and the interface colours are derived from it, with text contrast checked automatically.
- **Glass cards.** Presets (Glass, Frosted, Matte, Clear, Dark glass) plus density, blur, corner radius, border and shadow controls, all described in words instead of raw numbers.
- **Typography controls** for title and link weight, size and spacing, globally or per card.

### Search bar

Type to search your own saved links instantly, or search the web with Google, DuckDuckGo, Brave or Bing. Arrow keys and Enter work as you would expect.

### Your data, your control

- **Backup and restore** as a single JSON file.
- **Import bookmarks** from the browser (one-time optional permission) or from an exported HTML bookmarks file. Import only adds data; it never deletes or overwrites.
- **Trash.** Deleted groups, widgets, links and pages are kept for 30 days and can be restored, on top of the instant "Undo" toast.
- **Quick save.** Click the toolbar icon or press `Ctrl+Shift+P` (`Command+Shift+P` on macOS) to add the current tab to any page and group.
- **Regional settings.** 24h/12h time, date order, first day of the week and °C/°F, either auto-detected from the browser language or set by hand.

### Fast by design

The new tab page draws your cards on the first frame from a synchronous mirror of your layout, and link icons are cached locally, so the page does not wait on asynchronous storage or favicon lookups. See [How it works](#how-it-works) for the measured numbers and their limits.

---

## Install

Tabora is a Manifest V3 extension for **Chrome, Brave, Edge** and other Chromium browsers.

1. Download the latest `tabora-<version>-chrome.zip` from the [Releases page](https://github.com/ykarateke/Tabora/releases/latest) and unzip it.
2. Open `chrome://extensions` (Brave: `brave://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and select the unzipped folder.
4. Open a new tab.

To update, download the newer release, unzip over the old folder (or into a new one) and click **Reload** on the extension card. Your layout and settings are kept, because they live in the browser, not in the extension folder.

> Tabora is not published on the Chrome Web Store yet. A Firefox build target exists (`pnpm build:firefox`) but is not officially supported or tested.

---

## Build from source

Requirements: **Node.js 22+** and **pnpm** (the exact version is pinned in `package.json` under `packageManager`; `corepack enable` picks it up).

```bash
git clone https://github.com/ykarateke/Tabora.git
cd Tabora
pnpm install

pnpm dev            # Chrome/Brave with live reload
pnpm build          # production build in .output/chrome-mv3
pnpm zip            # build and package .output/tabora-<version>-chrome.zip
pnpm typecheck      # strict TypeScript check
pnpm dev:firefox    # experimental
```

To try a production build manually: `pnpm build`, then load `.output/chrome-mv3` as an unpacked extension.

---

## Privacy and permissions

Tabora is local-first. There is no account, no server, no analytics and no telemetry. Layout, settings, trash and your wallpaper stay in your browser's storage.

| Permission | Why |
| --- | --- |
| `storage` | Saves your pages, settings and trash locally |
| `favicon` | Reads site icons from the browser's own favicon cache, so no third-party icon service is contacted |
| `activeTab` | Used only when you click the toolbar button or press the shortcut, to read the current tab's title and address for **Quick save** |
| `bookmarks` (optional) | Requested only when you choose "Import from browser bookmarks". You can always import an exported HTML file instead, which needs no permission |

**Network access:** the only request Tabora can make is to [open-meteo.com](https://open-meteo.com) (city search and forecast), and only after you add the Weather widget and pick a city.

---

## How it works

**Stack:** [WXT](https://wxt.dev) (Vite-based extension framework), [Preact](https://preactjs.com), TypeScript in strict mode, [Three.js](https://threejs.org) for the landscape, and [Tabler Icons](https://tabler.io/icons).

**Parcel grid.** Every card stores integer cell coordinates `at = { c, r, w, h }` (column, row, width, height in cells). The pure layout logic in `src/grid.ts` guarantees that cards never overlap, that locked cards never move, and that a drop or resize never pushes another card. When the window gets narrower, the layout is re-flowed for display only; saved positions are untouched, so widening the window restores your layout exactly.

**Storage.**

| Key | Where | Content |
| --- | --- | --- |
| `pages` | `storage.local` | Pages, groups, links, widgets and their cells |
| `settings` | `storage.local` | Appearance, regional and search settings |
| `trash:v1` | `storage.local` | Deleted items for 30 days |
| wallpaper | IndexedDB | Your uploaded background image |
| `tabora:pages`, `tabora:look`, `tabora:fav` | `localStorage` | Synchronous mirrors used only to paint the first frame quickly |

`storage.local` is always the source of truth; if it disagrees with a mirror, the page updates itself after it loads. The Quick-save popup and the new tab page watch for each other's writes, and the page waits while you are typing before applying outside changes.

**Performance.** The animated landscape is a single full-screen shader, rendered at half resolution and 20 fps, and loaded as a separate chunk so it never blocks the cards. Measured with the built extension loaded in headless Brave (60 links in 7 groups, empty favicon database, 8 runs each), the first card appeared after a median of roughly **90–110 ms** without the mirror and icon cache (90th percentile around 190–205 ms) and roughly **50 ms** with them (90th percentile about 55–60 ms), with all icons ready in the same frame. These are synthetic numbers from one machine in two runs; real-world results depend on your browser, hardware and history.

**Data safety.** Everything read from storage, backups or imported files goes through validators (`sanitize*` in `src/`), so a corrupted file cannot break the page. Legacy layouts from earlier versions are migrated automatically on load.

---

## Project structure

```
Tabora/
├─ entrypoints/
│  ├─ newtab/           New tab page (Preact app)
│  │  ├─ App.tsx          State, pages, undo/trash, settings wiring
│  │  ├─ FreeGrid.tsx     Parcel grid: drag-and-drop, resize, auto-grow
│  │  ├─ GroupCard.tsx    Link group card
│  │  ├─ WidgetFrame.tsx  Shared widget frame
│  │  ├─ Settings.tsx     Settings window
│  │  ├─ Sky.tsx, sky-gl.ts  Animated landscape (Three.js shader, lazy chunk)
│  │  └─ widgets/         Clock, To-do, Notes, Pomodoro, Countdown, Weather, Calendar, Search
│  ├─ popup/            Quick-save popup
│  └─ background.ts
├─ src/                 Framework-free logic: grid, model, storage, palettes, region,
│                       bookmarks import, trash, labels, favicon cache, backup
├─ public/icon/         Extension icons
├─ assets/logo/         Logo source (SVG)
├─ Docs/                Technical design documents (Turkish) and images
└─ .github/workflows/   CI and automated releases
```

The pure modules in `src/` have no DOM or browser-extension dependencies, which keeps them easy to test.

---

## Releases and versioning

Every push to `main` is built and published automatically by [`.github/workflows/release.yml`](.github/workflows/release.yml):

1. The workflow type-checks the project and computes the version as **`<major>.<minor>.<commit count>`**. The major and minor come from `package.json` (currently `0.1`), and the last number is the total number of commits on `main`, so it grows with every commit (for example `0.1.57`).
2. The version is stamped into the extension manifest for that build only. The workflow never commits back to the repository.
3. It runs `pnpm zip` and creates a GitHub Release `v<version>` with `tabora-<version>-chrome.zip` attached and auto-generated release notes.

Commits that only touch documentation (`Docs/**`, `*.md`, `LICENSE`) do not create a release. To bump the major or minor version, edit `version` in `package.json` (for example `0.1.0` to `0.2.0`).

Pull requests and other branches run [`ci.yml`](.github/workflows/ci.yml), which type-checks and builds without publishing.

---

## Contributing

Issues and pull requests are welcome.

1. Fork the repository and create a branch.
2. `pnpm install`, then `pnpm dev` to work with live reload.
3. Keep `pnpm typecheck` green. The project uses TypeScript `strict` and `noUncheckedIndexedAccess`.
4. Use [Conventional Commits](https://www.conventionalcommits.org) (`feat:`, `fix:`, `perf:`, `docs:` …).
5. Open a pull request describing what changed and how you checked it.

Guidelines: no emoji or text glyphs in the interface (all symbols come from the icon set), keep permissions minimal, and keep everything local-first. Please report bugs and ideas at [GitHub Issues](https://github.com/ykarateke/Tabora/issues).

---

## Roadmap and known limitations

- **English interface** (the UI is Turkish today) and a proper translation mechanism.
- More widgets (habit tracker, reading list, RSS, calculator, top sites).
- Optional, end-to-end encrypted sync across devices.
- Chrome Web Store listing and a supported Firefox build.
- **Not possible:** showing Brave Shields statistics (blocked trackers, bandwidth saved). Brave does not expose these to extensions.
- Automated tests live outside the repository for now; adding a test suite to the repo is planned.

---

## License

[MIT](LICENSE) © 2026 Tabora contributors.

## Credits

- [Tabler Icons](https://tabler.io/icons) (MIT) for interface icons and the icon picker
- [Simple Icons](https://simpleicons.org) (CC0) for the DuckDuckGo and Brave logos
- [Three.js](https://threejs.org) (MIT) for the landscape
- [Open-Meteo](https://open-meteo.com) for weather data (CC BY 4.0)
- [WXT](https://wxt.dev) and [Preact](https://preactjs.com)

Brand logos belong to their owners and appear only to identify the service. See [ASSETS.md](ASSETS.md) for details.
