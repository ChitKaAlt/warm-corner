# warm corner ♡

A little corner of the internet made for Khushi. Mobile-first, vanilla HTML/CSS/JS, no build step — deployed straight to GitHub Pages.

## What's inside

- **Home** — a soft place to land, with cards for everything
- **Today's checklist** — a very short itinerary and a deal checkbox
- **Virtual hug** — hearts everywhere
- **Flappy Heart** — a tiny canvas game with a saved best score
- **Love Snake** — swipe/tap/button controlled snake, also with a saved best score
- **Quiet room** — for the days you don't want to talk

The paper texture, pattern overlay, palette and tap-to-heart burst come from an earlier little letter site. More things will be added here over time.

## Structure

```
/
├── index.html          # every screen lives here as <div class="screen">
├── style.css           # one design system (palette at the bottom :root)
├── README.md
└── js/
    ├── main.js         # entry point: setup, global listeners, button bindings
    ├── state.js        # current screen, loop ids, flags
    ├── utils.js        # $() helper + canvas roundRect polyfill
    ├── navigation.js   # showScreen() handles transitions + stopping active features
    ├── features/
    │   ├── itinerary.js
    │   └── hug.js
    └── games/
        ├── flappy.js
        └── snake.js
```

ES modules are used natively in the browser (`<script type="module">`), so there is no bundler.

## How it works

### Screens

All screens are already in `index.html` as `<div id="screen-..." class="screen">`. They are hidden with `opacity: 0` and `pointer-events: none`; `showScreen(id)` in `js/navigation.js` adds `.active` to the requested one and `.exit` to the rest.

Screens use `justify-content: flex-start` with `.screen-content { margin: auto 0; }` — that avoids the flexbox bug where tall content gets clipped at the top on mobile.

### Leaving a screen

`showScreen()` stops anything that keeps running:

- Hug particles → `stopHugHearts()`
- Flappy → `stopFlappy()`
- Snake → `stopSnake()`

When adding a new animated feature, add its stop function here too.

### Games

Both games follow the same pattern:

1. `setupGame()` binds events once, called from `main.js`
2. `resizeGame()` scales the canvas for `devicePixelRatio`
3. `startGame()` resets state and starts `requestAnimationFrame`
4. `stopGame()` cancels the frame and hides the overlay
5. The loop saves its frame id in `state`

Best scores use `localStorage` keys `flappyBest` and `snakeBest`.

## Adding a new screen

1. **HTML:** add `<div id="screen-thing" class="screen">...</div>` inside `#app` in `index.html`, plus a button that leads to it.
2. **State:** if it needs tracking, add a field to `js/state.js`.
3. **Navigation:** add `thing: $('screen-thing')` to the `screens` map in `js/navigation.js` and a background colour in `bgMap`. Add a stop call in `showScreen()` if it animates.
4. **Logic:** create `js/features/thing.js` exporting `setupThing()`.
5. **Main:** import it in `js/main.js`, call `setupThing()`, and bind the button with `showScreen('thing')`.

## Adding a new game

1. Add a `<div id="screen-tetris" class="screen game-screen">` with `.game-header`, `.game-canvas-wrap`, the overlay, and a `.back-btn`.
2. Add `tetrisLoopId: null` to `js/state.js`.
3. Create `js/games/tetris.js` exporting `setupTetris()`, `startTetris()`, `stopTetris()`, `resizeTetris()`; save frames to `state.tetrisLoopId`.
4. Update `js/navigation.js` to call `stopTetris()` when leaving.
5. Call `setupTetris()` in `main.js`, add `resizeTetris()` to the resize listener, and bind the button.

## Local preview

ES modules need a server (opening `index.html` directly from disk won't work). From this folder:

```powershell
python -m http.server 8000
```

then open `http://localhost:8000`. Any static server works.

## Deploy

Push to `main` on GitHub. In the repo settings: **Pages → Build and deployment → Source: Deploy from a branch → main / root**. The live site will be at `https://<owner>.github.io/warm-corner/`.
