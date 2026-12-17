# Features roadmap ♡

This is the plan for warm-corner. One feature per commit, tested locally, then pushed to `main`.

Status legend: ✅ done · 🔜 next · 💡 later

| # | Feature | Status | Commit |
|---|---------|--------|--------|
| 0 | Feature roadmap | ✅ | `docs: add feature roadmap` |
| 1 | Foundation (content/config/lib/shared UI) | ✅ | `f1e3e11` |
| 2 | Home: time-aware greeting + hub layout | ✅ | `feat(home): ...` |
| 3 | Daily note | ✅ | `feat(daily-note): ...` |
| 4 | Reasons jar | ✅ | `feat(reasons): ...` |
| 5 | Open-when letters | ✅ | `feat(open-when): ...` |
| 6 | Love coupons | ✅ | `feat(coupons): ...` |
| 7 | Mood check-in | ✅ | `feat(mood): ...` |
| 8 | Little reminder (replaced countdown) | ✅ | `feat(counter)` → `fix(reminder)` |
| 9 | Songs: random from playlist on each page open | ✅ | `feat(music)` → `fix(songs)` |
| 10 | Owner mode (add songs) | ✅ | `feat(owner): ...` |
| 11 | Atmosphere: day/night, petals, hold-to-hug | ✅ | `feat(atmosphere): ...` |
| 12 | PWA, icons, share card, 404, noindex | ✅ | `chore(finish): ...` |
| 13 | Virtual kiss | ✅ | `fix(kiss): ...` |
| 14 | Cozy room home + everything drawer | ✅ | `feat(room): ...` |
| 15 | The Khushi Times daily edition | ✅ | `feat(newspaper): ...` |
| 16 | 19 December date plan | ✅ | `feat(meet): ...` |
| 17 | Light / dark theme toggle | ✅ | `feat(theme): ...` |
| 18 | Dark-mode fireflies | ✅ | `feat(theme): ...` |
| 19 | Period comfort page | ✅ | `feat(softday): ...` |
| 20 | Period tracker (local cycle log) | ✅ | `feat(cycle): ...` |

## Feature specs

### Foundation
- `js/data/config.js`: name, timezone, meet date, playlist, repo settings, storage prefix
- `js/data/content.js`: all editable text (daily notes, reasons, open-when letters, coupons, moods)
- `js/lib/storage.js`: namespaced localStorage helpers
- `js/lib/ui.js`: modal/sheet, toast, random-without-repeat, date helpers
- `data/songs.json`: song rotation (written by owner mode)
- Shared CSS components: paper note, ticket, envelope, jar, mood pill, sheet
- Acceptance: existing screens still work; no visible change

### Home
- Time-aware greeting in IST ("good morning / afternoon / you're up late")
- Short warm intro; full "one of those days" paragraph moves to the rough-day flow in Quiet
- Hub cards stay scannable and 2-column
- Acceptance: greeting changes with time; no console errors; existing navigation intact

### Daily note
- One short note per date, stable until midnight IST
- Card on home; tap opens a paper-note sheet
- Content: `dailyNotes` array in `js/data/content.js`
- Acceptance: same note all day; changes next day; reduced-motion respected

### Reasons jar
- SVG jar + folded notes; tap shakes jar and one note pops out
- No immediate repeat; notes come from `reasons` array
- Screen: `screen-reasons`, home card `btn-reasons`
- Acceptance: 5 taps give 5 different notes (if list ≥5); back button works

### Open-when letters
- Envelope grid: sad, can't sleep, miss me, stressed, need a laugh
- Tap → wax seal breaks, paper unfolds, letter content appears
- Screen: `screen-open-when`, home card `btn-open-when`
- Content: `openWhen` array (id, label, emoji, title, body, optional song)
- Acceptance: all 5 letters open and close; keyboard accessible

### Love coupons
- Ticket cards, redeem → stamp + date saved locally
- Hidden reset for the owner
- Screen: `screen-coupons`, home card `btn-coupons`
- Content: `coupons` array
- Acceptance: redeem persists across reload; reset clears

### Mood check-in
- "how's my girl?" row of 4–5 mood pills on home
- Tap → tailored response sheet with suggested next action
- Content: `moods` map
- Acceptance: each mood shows its own message and at least one working action

### Little reminder (replaced countdown)
- Rotating line from `reminders` in `js/data/content.js`, no repeats back-to-back
- Subline: "no countdown, no conditions. just you."
- Acceptance: changes across reloads; no date math

### Songs + playlist
- `data/songs.json` is seeded from the real YouTube playlist (100 songs)
- A random song is picked every time the page opens; shuffle re-rolls
- Thumbnail + play button opens a `youtube-nocookie` embed modal, no autoplay on load
- Labelled "songs" everywhere, never "our songs"
- Playlist links: YouTube + YouTube Music from `config.playlist`
- Screen: `screen-music`, home card `btn-music`
- Acceptance: different song on reload; artwork and title visible; playlist links open

### Owner mode (add songs)
- Hidden via long-press on music card or `?owner=1`
- One-time fine-grained GitHub token (Contents: read/write on `ChitKaAlt/warm-corner`), stored only in that browser
- Form: title, artist, YouTube link, optional note → commits to `data/songs.json`
- Handles SHA conflicts with retry; "forget token" button
- Screen: `screen-owner`
- Acceptance: adding a song updates `songs.json` on `main`; token never committed

### Atmosphere
- Day/night palette by IST hour
- Slow floating hearts/petals, respecting `prefers-reduced-motion`
- Hold-to-hug: press and hold → progress ring + tighter hug
- Optional UI sound toggle, off by default
- Acceptance: reduced-motion disables movement; hug still works normally

### Cozy room
- Home uses an SVG room with transparent hotspot buttons over the furniture
- Window → daily note + weather; lamp → new reminder; record → songs; jar → reasons; bed → quiet; door → open-when; couch → hug; mirror → kiss; TV → games; clipboard → checklist; corkboard → coupons
- Calendar and table newspaper are visual only until their features land
- "show everything" drawer keeps the old card grid for discoverability and keyboard access
- Acceptance: every hotspot opens the right screen; sticky reminder cycles; drawer works; reduced motion respected

### Virtual kiss
- Screen `screen-kiss`, home card `btn-kiss`
- Tap sends a kiss: floating 💋/♡ particles, pop animation, count stored locally
- "show me cute kisses ♡" shows random cat/couple kiss GIFs from `kissGifs`, with "another one ♡"
- Acceptance: count persists across reload; GIFs load; reduced-motion disables particle movement

### The Khushi Times
- Short daily edition opened from the coffee-table newspaper or the drawer card
- Masthead/date/edition number; date-seeded headline, weather and horoscope
- Song of the day is a stable daily pick from `data/songs.json` and opens the shared player
- 19 Dec automatically renders the `meetEdition` special
- Copy lives in `js/data/newspaper.js`; ~30 lines per section
- Each section rotates one line per day, so consecutive editions never repeat a line
- Acceptance: same edition all day; special edition on meet date; song stable/playable; consecutive days differ

### 19 December date plan
- `js/data/meet.js`: date label, before/today/after titles, note, footer, checklist items
- `js/features/meet.js`: phase from IST date, checkbox persistence, glow on the day
- Screen `screen-meet`, calendar hotspot `room-calendar`, drawer card `btn-meet`
- Before: "the day i finally see you"; on: "today's the day" + TODAY stamp; after: "the day we met" + WE MADE IT stamp
- Acceptance: phases correct; ticks persist; all-done footer; calendar glows only on the meet date

### Light / dark theme
- Toggle beside the sound button; defaults to light
- Saves `warmcorner:theme`; early head script applies dark before paint
- `js/features/theme.js` swaps `assets/room.svg` / `assets/room-dark.svg`, updates theme-color and dispatches `themechange`
- Dark tokens in `:root[data-theme="dark"]`; games read `document.documentElement.dataset.theme`
- Acceptance: toggle persists, no flash, all screens readable, room/game palettes switch
- Dark mode spawns 16 fireflies inside the room (9 static when reduced motion is on)

### Rose days
- Entry: hot water bottle on the bed + `rose days ♡` drawer card
- Bed-nook hero scene with window (rain), record player (soft songs), letter (note) — clay-pastel SVG light/dark pair, plus a lazy-loaded Three.js 3D diorama (pastel clay bed, cat, lamp, fairy lights, shelf plant, rain sky, dust/steam) with crossfade and SVG fallback
- The nook's 3D follows the shared 2D/3D view preference; it only loads when the site is in 3D mode and Rose Days is opened. In 2D mode the SVG stays and no Three.js module is fetched
- 3D nook: follow theme via `themechange`, dim/hold in soft mode, static frame for reduced motion, CSS hotspots repositioned with `.nook-3d-ready`; no CDN (three vendored in `js/vendor/`)
- Lamp easter egg: tapping the nook pendant toggles lamp/glow/light-cone (dimmed SVG fallback); stays in sync across theme changes
- Generated 3D hotspots: `.nook-lamp` projected from camera
- Comfort menu, 4-7-8 breathing, Instagram signal buttons
- Soft mode pauses room animation/dims the room; optional browser-generated rain with on-screen rain drops
- Soft song card: random pick from `data/soft-songs.json`, album art, in-site player, YouTube + full playlist links; shuffle re-rolls
- No tracking, no cycle prediction, no medical advice, no purchase links
- Acceptance: page opens from room/drawer; breathing works; signals copy + open IG; rain toggles; soft mode persists; both themes readable

### 2D / 3D view (site-wide)
- 2D SVG is the default and costs nothing extra; `#room-view-toggle`, the round `2d` / `3d` button beside the dark-mode toggle, flips the whole site between 2D and 3D (shows the current view)
- Shared preference stored in `warmcorner:room3d` via `js/lib/viewMode.js` (`is3DView`, `set3DView`, `viewmodechange` event); both the home room and the Rose Days nook follow it, including after reloads
- Switching to 3D loads `room3d.js`, and the nook loads `nook3d.js` the next time Rose Days opens; switching back to 2D hides both canvases so both show SVG (3D modules are not fetched in 2D mode)
- Falls back to 2D with a toast if WebGL is unavailable
- Home room 3D: clay-pastel door, window with day/night sky + curtains, corkboard, soft calendar, wall calendar, shelf + reason jar, mirror, fairy lights, lamp, TV/console, sofa, record cabinet + spinning player, bed + cat + hot water bottle, coffee table + newspaper + mug, rug, plant, books, slippers
- Sticky note is rendered in 3D for the room and synced live from `#reminder-main` via MutationObserver; lamp hotspot cycles reminders
- Themes switch live via `themechange`; hotspots auto-computed from object bounds with minimum tap sizes; static shadow map frozen, sky texture throttled, rAF skips work when screen inactive

### Period tracker
- Separate screen opened from the small wall calendar under the corkboard, rose days and the drawer
- Local-only `localStorage` key `cycle`: starts, cycle/period length, daily logs
- Month calendar with logged period days, dashed predicted days, today ring, estimated phase tints (menstrual/follicular/ovulation-ish/luteal)
- Tap a day for flow, cramps, mood, energy, sleep and a note; log dot on the calendar
- Started-today / add-past-date logging, recent history with remove, two-step clear
- Insights: recent cycle range, average and starts logged
- Export/import a local JSON backup
- Prediction averages the last up to 3 gaps, shown as "around X, give or take a couple of days"
- No fertility window, no notifications, no sync, no medical claims
- Acceptance: daily logs persist, phases render, insights/export/import work, both themes readable

### Contact buttons
- Sad and silly mood responses include a "message me ♡" link
- Uses `config.contact.instagramUrl` (`https://ig.me/m/<handle>`), no phone number in source
- Acceptance: link opens Instagram DM in a new tab

### Finish
- Manifest + PNG icons (192/512); no service worker (removed for stale-cache safety)
- Custom favicon, Open Graph image, cute 404 page
- `noindex, nofollow`, `.nojekyll`
- Accessibility pass: focus states, aria-live, focus trap in sheets
- Acceptance: installable, share preview renders, 404 returns same style

### Mobile polish
- Scrollable screens use momentum scrolling with `overscroll-behavior: contain`; home, sheets and forms scroll cleanly on touch
- Top padding on mobile clears the floating back/theme/sound buttons; small-phone layout tuned at 320px
- Tap targets ≥44px for primary controls and 3D hotspots; inputs are 16px to avoid iOS focus zoom
- Safe-area padding + `100dvh`; sheets size to the dynamic viewport and scroll internally
- 3D: mobile camera stays pinch-zoomable, touch drags do not swing the diorama, DPR capped at 1.5 on phones, WebGL context-loss is handled by Three.js

## Content to replace

All personal text lives in `js/data/content.js` (or `data/songs.json`).

- [x] Reasons jar rewritten from her voice / his actual reasons
- [x] 5 open-when letters, laugh letter rewritten
- [x] 4 coupons (movie on Discord, long call, free rant, stackable kiss)
- [x] 14 daily notes rewritten
- [x] 100 real songs seeded from the YouTube playlist
- [x] Playlist link set in `config.js`
- [x] Countdown removed; replaced with a little reminder card

## Later ideas (not in this pass)

💡 Polaroid memory wall (once photos exist)
💡 Voice notes inside open-when letters
💡 Photo booth with frames
💡 Date-night wheel
💡 Memory-match game
💡 "Our timeline"
💡 Secret easter egg (7 taps on the footer heart)

## Commit convention

`feat(<area>): <short description>` for features, `docs: ...` for docs, `chore: ...` for tooling. Each commit updates this file's status in the same change.
