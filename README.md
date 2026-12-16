# warm-corner — code context

Vanilla JS SPA. No build step, no dependencies. Native ES modules loaded from `index.html` via `js/main.js`. Static hosting.

## Files

```
/
├── index.html          # all screens as <div id="screen-*" class="screen">
├── style.css           # single stylesheet; palette tokens in :root at the bottom
├── FEATURES.md         # product roadmap with per-feature specs
├── data/
│   ├── songs.json      # home song rotation; written by owner mode, fetched at runtime
│   └── soft-songs.json # rose days rotation, seeded from the soft playlist
└── js/
    ├── main.js         # entry point: setup, global listeners, button bindings
    ├── navigation.js   # showScreen(id) + teardown of active features
    ├── state.js        # currentScreen, loop ids, flags
    ├── utils.js        # $() and canvas roundRect polyfill
    ├── data/
    │   ├── config.js   # name, timezone, meet date, playlist, repo settings
    │   ├── content.js  # all editable text (notes, reasons, letters, coupons, moods)
    │   ├── newspaper.js # headlines, weather, horoscopes for The Khushi Times
    │   ├── meet.js     # 19 December date plan and checklist
    │   └── softday.js  # period menu, notes and signal messages
    ├── lib/
    │   ├── storage.js  # namespaced localStorage helpers
    │   ├── songs.js    # shared song loader, daily pick and player
    │   ├── rain.js     # browser-generated rain audio
    │   └── ui.js       # sheet/modal, toast, randomPick, IST date, youtubeId
    ├── features/
    │   ├── home.js
    │   ├── theme.js      # light/dark toggle, persistence, room swap
    │   ├── fireflies.js  # dark-mode firefly ambience
    │   ├── room.js       # cozy room hotspots -> existing feature buttons
    │   ├── newspaper.js  # daily edition renderer
    │   ├── meet.js       # date-phase + persisted date checklist
    │   ├── softday.js    # breathing, signals, soft mode, rain
    │   ├── cycle.js      # local-only period tracker and prediction
    │   ├── itinerary.js
    │   └── hug.js
    └── games/
        ├── flappy.js
        └── snake.js
```

## Screens

IDs: `home`, `itinerary`, `hug`, `game`, `snake`, `quiet`.

All screens exist in `index.html` and are hidden with `opacity: 0; pointer-events: none`. `showScreen(id)` in `js/navigation.js` toggles `.active` / `.exit` and sets `#app` background via `bgMap`.

Layout rule: screens use `justify-content: flex-start` with `.screen-content { margin: auto 0; }` to avoid top-clipping on mobile when content overflows.

`js/state.js` holds `currentScreen`. `showScreen()` stops running features before leaving: `stopHugHearts()`, `stopFlappy()`, `stopSnake()`. Add new teardown calls here.

## Game modules

Each exports `setupX()`, `startX()`, `stopX()`, `resizeX()`. Setup binds events once from `main.js`. Loops save their `requestAnimationFrame` id in `state` (`gameLoopId`, `snakeLoopId`), and `stopX()` cancels it. `resizeX()` accounts for `devicePixelRatio`.

Best scores: `localStorage` keys `flappyBest`, `snakeBest`.

## Palette

Palette tokens live in the `:root` block near the bottom of `style.css`: lavender-white paper (`--cream`), mauve (`--beige`), pastel pink (`--baby-pink`), lavender (`--dusty-pink`), deep lavender accent (`--soft-red`), plum text (`--brown`), plus `--pastel-blue`, `--pastel-blue-deep`, `--lavender-deep`, `--pink-deep`, `--plum-soft`, `--lamp` and `--sage`. Dark overrides live in `:root[data-theme="dark"]`; `js/features/theme.js` toggles `data-theme` on `<html>`, saves `warmcorner:theme`, updates theme-color, and swaps `assets/room.svg` / `assets/room-dark.svg`. Games read `document.documentElement.dataset.theme` for their canvas palettes.

## Data layer

`js/data/config.js` holds non-secret settings (including the Instagram DM handle for the sad/silly contact links). `js/lib/songs.js` accepts a JSON path for `getSongs`, `fetchSongs` and `dailySong`; it defaults to `data/songs.json`, and rose days passes `data/soft-songs.json`. `js/data/content.js` holds all editable text arrays. `data/songs.json` is fetched at runtime because owner mode commits to it directly. `js/lib/storage.js` prefixes every key with `config.storagePrefix`; `js/lib/ui.js` provides `openSheet()`, `toast()`, `randomPick()`, `istParts()` and `youtubeId()`.

The period tracker (`js/features/cycle.js`) is intentionally local-only. It stores `starts`, `cycleLength`, `periodLength` and the `logs` object under `warmcorner:cycle` and never sends them anywhere. Export/import writes/reads a local `period-tracker.json`. Clearing site data deletes it. Do not add sync, fertility/ovulation predictions, or medical claims without an explicit product decision.

## Owner mode

Hidden panel (long-press on the music card or `?owner=1`). Stores a fine-grained GitHub token in `localStorage` only, never in the repo. Commits new songs to `data/songs.json` on `main` via the Contents API, with SHA retry on conflict. Scope needed: Contents read/write on `ChitKaAlt/warm-corner`.

## Global listeners in main.js

- `resize` (debounced 200 ms) → resize the active game canvas
- `touchmove` → `preventDefault()` unless target is inside `.scrollable`
- `click` → spawn a `.tap-heart` element at the cursor; removed after 1000 ms
- `deal-check` keydown → Enter/Space triggers click

## Naming conventions

- Screen elements: `id="screen-<name>"`
- Buttons that navigate: `id="btn-..."`; back buttons use class `.back-btn`
- Game DOM: `id="<game>-canvas"`, `-score-display`, `-high-display`, `-overlay`, `-retry-btn`, `-back-btn`
- Colors are hardcoded hex values in CSS; `:root` tokens are defined at the bottom for reference

## Adding a screen

1. Add `<div id="screen-x" class="screen">` inside `#app` in `index.html`.
2. Add `x: $('screen-x')` to `screens` in `js/navigation.js` and an entry in `bgMap`.
3. Add state fields to `js/state.js` if needed; add teardown in `showScreen()` if it animates.
4. Create `js/features/x.js` exporting `setupX()`.
5. Import and call `setupX()` in `js/main.js`; bind a button to `showScreen('x')`.

## Adding a game

1. Add `id="screen-x" class="screen game-screen"` with `.game-header`, `.game-canvas-wrap`, canvas, `.game-tap-hint`, `.game-overlay`, and `.back-btn`.
2. Add `xLoopId: null` to `js/state.js`.
3. Create `js/games/x.js` with the four exports; save frames to `state.xLoopId`.
4. Add `stopX()` to `js/navigation.js` teardown.
5. Call `setupX()` in `main.js`, add `resizeX()` to the resize listener, bind a button to `showScreen('x')` followed by `startX()`.

## PWA and metadata

`assets/room.svg` is the illustrated room home; `assets/softday-nook.svg` is the rose days hero scene (dark variant: `softday-nook-dark.svg`). Hotspots are positioned in CSS over both. `manifest.webmanifest` and the icons let the site be added to a home screen. There is deliberately **no service worker**: `sw.js` is only a kill switch for old clients, and `main.js` unregisters any existing worker and clears caches. This avoids stale-content bugs. Do not re-add caching without a robust versioning strategy. Icons and the share image are in `assets/` (generated with System.Drawing). `404.html` is a styled fallback, `og.png` is the Open Graph image, and `.nojekyll` prevents Jekyll processing on Pages. `robots: noindex, nofollow` keeps it out of search.

## Preview

ES modules require HTTP(S); `file://` will not work. Serve the folder with any static server.
