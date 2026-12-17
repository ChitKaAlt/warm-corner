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
    │   ├── ui.js       # sheet/modal, toast, randomPick, IST date, youtubeId
    │   └── viewMode.js # shared site-wide 2D/3D preference (warmcorner:room3d)
    ├── features/
    │   ├── home.js
    │   ├── theme.js      # light/dark toggle, persistence, room swap
    │   ├── fireflies.js  # dark-mode firefly ambience
    │   ├── room.js       # cozy room hotspots -> existing feature buttons + 2D/3D toggle
    │   ├── room3d.js     # lazy Three.js main-room clay diorama (2D SVG is the default)
    │   ├── newspaper.js  # daily edition renderer
    │   ├── meet.js       # date-phase + persisted date checklist
    │   ├── softday.js    # breathing, signals, soft mode, rain
    │   ├── nook3d.js     # lazy Three.js rose-days nook diorama (SVG fallback)
    │   ├── cycle.js      # local-only period tracker and prediction
    │   ├── itinerary.js
    │   └── hug.js
    └── games/
        ├── flappy.js
        ├── snake.js
        ├── tictactoe.js  # hugs & kisses (tic-tac-toe)
        ├── love2048.js   # love 2048
        ├── catcher.js    # catch my hearts (45s canvas round)
        ├── bubble.js     # bubble wrap sheets (63 layouts incl. detailed 10-wide shapes, colored bubbles, pop sound + haptics)
        ├── slime.js      # squishy slime soft-body blob (30 shapes, two-finger squish/pinch/stretch, mold memory, blob-monster goo meter, expressions, 3 flavours, livelier poppable bubbles/bokeh/hearts/ripples backdrop)
        ├── chimes.js     # little chimes pastel glass wind chimes (5-note pentatonic)
        ├── kitty.js      # kitty cuddles petting toy (purr audio, boop, naps, 5 coats, hearts/bokeh, persisted cuddle count)
        ├── garden.js     # tiny garden (8 plots, 12 blooms, tap to plant / rain-cloud drag to water, butterflies, flower book, saved bed)
        └── launch.js     # game list + openGame(id)
```

## Screens

IDs: `home`, `itinerary`, `hug`, `game`, `snake`, `tictactoe`, `love2048`, `catcher`, `bubble`, `slime`, `chimes`, `kitty`, `garden`, `quiet`.

All screens exist in `index.html` and are hidden with `opacity: 0; pointer-events: none`. `showScreen(id)` in `js/navigation.js` toggles `.active` / `.exit` and sets `#app` background via `bgMap`.

Layout rule: screens use `justify-content: flex-start` with `.screen-content { margin: auto 0; }` to avoid top-clipping on mobile when content overflows.

`js/state.js` holds `currentScreen`. `showScreen()` stops running features before leaving: `stopHugHearts()`, `stopFlappy()`, `stopSnake()`, `stopTictactoe()`, `stopLove2048()`, `stopCatcher()`, `stopBubble()`, `stopSlime()`, `stopChimes()`, `stopKitty()`, `stopGarden()`. Add new teardown calls here.

## Game modules

Each exports `setupX()`, `startX()`, `stopX()`, `resizeX()`. Setup binds events once from `main.js`. Loops save their `requestAnimationFrame` id in `state` (`gameLoopId`, `snakeLoopId`, `catcherLoopId`, `slimeLoopId`, `chimesLoopId`, `kittyLoopId`, `gardenLoopId`), and `stopX()` cancels it. `resizeX()` accounts for `devicePixelRatio` (canvas toy games cap it at 2; the DOM-based games export a no-op).

`js/games/launch.js` lists every game (`GAMES`) and exports `openGame(id)`, which switches screen and starts the game. Home cards and the room TV sheet both go through it.

Best scores / tallies: `localStorage` keys `flappyBest`, `snakeBest`, `warmcorner:tttTally`, `warmcorner:love2048Best`, `warmcorner:catcherBest`, `warmcorner:bubbleTotal`, `warmcorner:slimeSquishes`, `warmcorner:slimeFlavor`, `warmcorner:slimeShape`, `warmcorner:slimeGoo`, `warmcorner:chimeNotes`, `warmcorner:kittyCuddles`, `warmcorner:kittyCoat`, `warmcorner:gardenBed`, `warmcorner:gardenBlooms`, `warmcorner:gardenFlowers` (new games use `getStore`/`setStore` from `js/lib/storage.js`, which JSON-parses/serialises values so arrays/objects are stored directly). `js/lib/sfx.js` has tiny WebAudio helpers (`sfxTone`, `sfxNotes`, `sfxPop`, `sfxPrize`, `sfxChime`, `sfxSquelch`, `sfxMew`, plus the looping kitty purr `setPurr(level)` / `stopPurr()`); sound is on by default and the speaker toggle (`warmcorner:soundOn`) mutes everything. `vibrate(pattern)` in `js/lib/ui.js` is the single haptics helper (wraps `navigator.vibrate`, accepts a duration or pattern, no-ops on iOS).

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

1. Add `id="screen-x" class="screen game-screen"` with `.game-header`, the stage markup (canvas or DOM board), optional `.game-overlay`, and `.back-btn`.
2. Add `xLoopId: null` to `js/state.js` if it runs a loop.
3. Create `js/games/x.js` with the four exports; save frames to `state.xLoopId`.
4. Add `stopX()` to `js/navigation.js` teardown and the screen + `bgMap` entry.
5. Call `setupX()` in `main.js`, add `resizeX()` to the resize listener, and add the game to `GAMES` in `js/games/launch.js` (the TV sheet and home cards pick it up from there).

## PWA and metadata

`assets/room.svg` is the illustrated room home; `assets/softday-nook.svg` is the rose days hero scene (dark variant: `softday-nook-dark.svg`). Hotspots are positioned in CSS over both. The Rose Days nook and home room share one site-wide 2D/3D view preference (`js/lib/viewMode.js`, stored in `warmcorner:room3d`, 2D default; `#room-view-toggle`, the round `2d` / `3d` button beside the theme toggle, flips both and fires `viewmodechange`). When 3D is on, opening Rose Days lazily builds `js/features/nook3d.js` over the nook and crossfades it in; in 2D mode the SVG stays and no Three.js module is fetched. The SVG is the instant fallback if WebGL or the module fails. Three.js + RoundedBoxGeometry are vendored under `js/vendor/` and resolved through the import map in `index.html` (no CDN at runtime). Reduced-motion users get a single static 3D frame, and soft mode dims/holds the 3D scene via CSS + the animation loop. The 3D-ready hotspots get separate percentages in `style.css` (with 44px minimum tap boxes and a mobile media query); the base `.nook-*` rules stay tuned for the SVG fallback. Mobile conventions: every scroll container is `.scrollable` (plus `.sheet` / `.sheet-body`), the global `touchmove` guard in `main.js` allows those; `.screen` gets top clearance for the floating back/theme/sound buttons under 500px; 3D renderers cap DPR at 1.5 on phones and ignore touch-driven parallax. The home room loads `js/features/room3d.js` only when 3D is requested; while in 3D, `room3d.js` projects each scene object's box onto the canvas and writes scoped hotspot percentages, and syncs the sticky note + `#reminder-main`. Switching back to 2D hides both 3D canvases via their `-ready` classes so each screen shows SVG again. Tapping the nook lamp toggles a lamp-off state (`nooklamp` event + `.lamp-off` class). Both 3D scenes freeze their static shadow map, cap pixel ratio, throttle canvas-sky redraws, and draw nothing while off-screen. `manifest.webmanifest` and the icons let the site be added to a home screen. There is deliberately **no service worker**: `sw.js` is only a kill switch for old clients, and `main.js` unregisters any existing worker and clears caches. This avoids stale-content bugs. Do not re-add caching without a robust versioning strategy. Icons and the share image are in `assets/` (generated with System.Drawing). `404.html` is a styled fallback, `og.png` is the Open Graph image, and `.nojekyll` prevents Jekyll processing on Pages. `robots: noindex, nofollow` keeps it out of search.

## Preview

ES modules require HTTP(S); `file://` will not work. Serve the folder with any static server.
