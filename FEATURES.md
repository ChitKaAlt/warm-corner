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
| 21 | Mini games: hugs & kisses, love 2048, catch my hearts, bubble wrap | ✅ | `feat(games): ...` |
| 22 | Cozy sensory toys & garden: squishy slime, little chimes, kitty cuddles, tiny garden (10 games total) | ✅ | `feat(sensory): ...` |
| 23 | Two-finger slime, gentler/longer deformation, livelier poppable bubbles, flirty 2048 labels | ✅ | `feat(cozy): ...` |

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
- UI sound toggle, **on by default** (tap the speaker button to mute; chime when re-enabled)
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
- Tap hints: every room and nook hotspot gets a CSS-only twinkling star + glow mote at its centre (brighter/larger on coarse pointers), with a star pop on press; paused when the screen is inactive or soft mode is on, static under reduced motion

### Mini games
- Ten games live behind the room TV sheet and the home cards (`js/games/launch.js` holds the list, `openGame(id)` opens one): flappy heart, love snake, hugs & kisses, love 2048, catch my hearts, bubble wrap, squishy slime, little chimes, kitty cuddles, tiny garden
- **hugs & kisses** (`tictactoe.js`): you are 💋, the site is 🤗; starter alternates each round; minimax AI takes wins/blocks but gets "distracted" ~20–32% of the time so she can win; winning cells glow; tally saved in `warmcorner:tttTally`
- **love 2048** (`love2048.js`): 4×4 slide/merge with milestone labels (16 kiss → 32 hug → 64 sweetheart → 128 my person → 256 cutieee → 512 babyyyy → 1024 hottie → 2048 my love); arrow keys/WASD + swipe/drag; one-step undo; win overlay with "keep going"; game-over overlay; best in `warmcorner:love2048Best`
- **catch my hearts** (`catcher.js`): 45-second canvas round; drag/tap or ←/→ to steer the jar; hearts +1, stars +2, golden hearts +5, rain clouds −2 and break the combo; combo x2 at 4 catches, x3 at 8 (reset on a missed good item); best in `warmcorner:catcherBest`
- **bubble wrap** (`bubble.js`): 63 sheets in seven sizes, dealt from a shuffled bag so every sheet appears before any repeats; sheet name + count show in the hint/counter, done card text is dynamic
  - patterns & packs: classic, frame, checker, diagonal, confetti (5-wide) · jumbo, big heart, cookie, donut (4-wide) · big pack (48), spiral, polka, waves, double heart, bubble ring, k for khushi (6-wide) · mega (56, 7-wide) · mega pack (64, 8-wide) · big bubbles (12, 3-wide)
  - mini shapes — quick pops with chunky bubbles: mini star, mini heart, mini gem, mini ring, mini smiley, mini moon, mini love letter, mini flower, mini butterfly, mini home, mini kiss, mini cupcake, mini music note, mini mushroom, mini bunny, mini lips, mini cloud, mini daisy, mini rainbow, mini arrow (9–22 bubbles, 5–6 wide)
  - detailed shapes (10 wide, 34–90 bubbles): heart, star, smiley, moon, gem, ring, home, love letter, flower (tulip with stem + leaves), butterfly, bunny (90), kiss, cupcake, mushroom, music note, lips, cloud, rainbow, arrow, sun, bear, kitty, crown, daisy
  - tap or drag across to pop; each sheet hides notes on ~1 in 6 bubbles (3–10 per sheet, no repeats in a sheet), split ~45% flirty/suggestive ("hot", "sexy", "naughty", "tease me", "tasty", "cuddle", "bedtime", "tempting", "good girl", "take me", "want you", "you're mine", "neck kiss", "slow kiss", …) in rose and ~55% sweet ("cute", "kiss", "mwah", "sweet", "cozy", …) in lavender via `data-tone`. Notes sit inside the bubble on ≤8-wide sheets; on the detailed 10-wide sheets they float up out of the bubble as a small pill (`.bubble-float`) so the words stay readable even though the bubbles are tiny
  - colour: every bubble gets one of her favourite shades via `data-tint` — blue (sky, ice, periwinkle), pink (blush, rose, bubblegum) or purple (lilac, lavender, violet); each sheet balances all three families and scatters them, then picks a random shade within the family. Colours live in `--c1/--c2/--c3` RGB triples per tint; popped bubbles keep a flat tint of their original colour, prize bubbles turn milky so the note stays readable, and dark mode uses deeper jewel-toned versions
  - column count drives gap, bubble size and note length (`--bubble-cols`, `--bubble-gap`: 3-wide gap 10, 4/5-wide 8, 6-wide 6, 7-wide 5, 8-wide 4, 10-wide 3; 6/7/8-wide sheets only pick shorter words so everything fits; long notes shrink via `data-long`); all-time count in `warmcorner:bubbleTotal`
  - pop sound: `sfxPop()` layers a band-passed noise snap + pitch-dropping sine "pock" + soft low thump, with jittered pitch per pop; prize bubbles also get `sfxPrize()` (two-note sparkle)
- **squishy slime** (`slime.js`): canvas soft-body blob — 40 boundary points on anchor + neighbour springs, a wobbly jelly reaction to pokes, press-and-hold flattening toward the finger, and drag-to-stretch (5 weighted boundary points grab toward the pointer and snap back on release). **Multi-touch (up to 2 fingers on the blob):** each finger is tracked in `sim.pointers` (`pointerId` → press/grab with its own grabbed points + pointer capture) — two presses squish/flatten between fingers, two grabs dragged apart stretch wide, two grabs pushed together pinch-squish (grab targets are clamped to a small radial minimum so the sides can't cross inside-out); each finger pokes on down (+ squish counter, goo) and releases its own mold pose + goo + squelch/burst, while the other keeps working. Any finger landing on a visible bubble pops it instead (below). Hint: `squish, stretch or pinch with two fingers`
  - **30 rest shapes** dealt by "fresh blob ♡" from a shuffled bag (never the same twice in a row), each a radial shape function in `SHAPES` normalised to `R * extent` and mean-centred: classic, heart, star, cube, teardrop, bunny, kitty, goo, flower, sparkle, snow, clover, cloud, crescent, spade, diamond, egg, pill, triangle, hexagon, crown, bow, peach, berry, mushroom, ghost, paw, butterfly, sun, fish. The face sits on the shape's own origin (so it lands in the bunny/kitty head; `faceNudge`/`faceShift` fine-tune), the chosen shape is remembered (`warmcorner:slimeShape`), and switching re-seeds the glitter inside the new silhouette with a springy pop-in + sparkle burst. The hint names the current shape (e.g. "bunny slime ♡ · squish, stretch or pinch with two fingers")
  - **mold / lasting deformation**: every point carries a small "mold" offset (`mx, my`, normalised to R) added to its rest anchor. A poke dents the mold slightly (`POKE_DENT = 0.032`, scaled by monster level); releasing a press or stretch captures 10% / 24% of the current deformation (`moldPose`, ×`1 + 0.9·monsterLevel` as it grows), smoothed around the ring, mean-removed and capped at `moldLimit()`. The mold relaxes slowly (`MOLD_DECAY = 0.025`/s, slowed by 90% at full monster) so each squish/stretch leaves a gentle warp that gradually melts back to the base shape. Fresh blob resets the mold; reduced-motion halves the mold strength
  - **blob monster**: a hidden `goo` meter (0–1, stored in `warmcorner:slimeGoo`) rises with every interaction — finger poke +0.015, press release +0.02, stretch release +0.04 (each finger earns its own share, so two-finger play is a little faster) — and slowly calms down when ignored (`GOO_DECAY = 0.0035`/s). It reaches monster later (~13 single-finger stretches instead of ~7), but deforms much further: as goo climbs from 0.2 → 0.7 (`monsterLevel()`) the mold cap grows from `MOLD_CUTE = 0.17` to `MOLD_MONSTER = 0.62`, so warps pile up into a deeply lumpy, lopsided, drippy silhouette — purely deformation, no extra monster features (the face and expressions stay the normal cute ones). At goo ≥ `GOO_MONSTER = 0.7` it officially becomes a **blob monster**: the hint flips to "blob monster ♡ · squish it more or fresh blob to tame it" with a small squelch + haptic + sparkle burst, and the mold barely relaxes any more (90% slower decay). Goo persists across visits; "fresh blob ♡" resets goo + mold to 0 and deals a fresh cute blob (if left alone it slowly calms back below the threshold and the hint reverts)
  - **expressions**: `happy` (dot eyes + smile, default), `blink` (every 2.4–5s, 0.13s), `squish` (`>_<` + "o" mouth while any finger presses or the blob wobbles hard), `stretch` (`^ ^` happy arcs + open mouth with tongue while any finger grabs), `surprised` (round eyes + "o" after a poke, 0.32s), `star` (✦ ✦ sparkle eyes + open mouth, on fresh blob / idle), `cheer` (`^ ^` + open mouth, on flavour switch / idle), `cozy` (`^ ^` content closed eyes + soft smile, idle pool), `wink` and `tongue` (idle pool every 4.5–9s). Eyes also follow the pointer/touch (`lookX/lookY` eased, drifts back to centre after ~2.4s)
  - **cozy details**: dreamy backdrop with two slow-drifting pastel colour clouds, twinkling bokeh dust drifting upward and **6 soapy bubbles that lazily orbit the blob** (varying speeds/directions, radial wander, bob, pop-in respawn); glossy blush streaks on the cheeks, a tiny breathing twinkle star on the big highlight; every poke leaves soft expanding ripples inside the jelly; dragging spawns a little heart/star sparkle trail at each fingertip; floating hearts, stars and dots drift up from the blob every ~3s; every 5–8.5s of calm the blob does a tiny contented jelly jiggle on its own; "fresh blob ♡" toasts `fresh <shape> ♡` with a soft `sfxChime` sparkle (flavour switches add a quiet chime too). **Poppable bubbles:** a finger landing on a bubble that's visible outside the blob outline (point-in-polygon test so bubbles hidden behind the jelly don't pop by accident) pops it — expanding ring + droplets/sparkle, `sfxPop(0.6)`, tiny haptic, and it respawns from the outer ring ~0.6–1.1s later; the popping finger is consumed (no poke/squish/goo/counter). Reduced motion skips the idle jiggle and fingertip trail, freezes bubble orbit/bokeh drift (bubbles still pop) and thins/slows the floating hearts
  - colours: 3 flavours from her palette — blue raspberry, strawberry, grape — via round swatches (`warmcorner:slimeFlavor`); glossy blob with blush, glitter specks + tiny hearts/stars that follow the deformation via an affine fit of the boundary, sweat highlight, soft shadow, sparkle bursts. Counters: squishes this visit + all-time (`warmcorner:slimeSquishes`); hint dims after the first squish
- **little chimes** (`chimes.js`): canvas wind chime — a fluffy cloud with a pink bow and 5 pastel glass tubes (blue, pink, purple, pink, blue; lengths decreasing left→right) hanging on strings; each tube is a damped pendulum with a gentle idle breeze. Tapping a tube rings its note and swings it away from the tap side; dragging across rings a glissando (0.11s per-tube cooldown); neighbouring tubes bump and clink with a quiet higher note. Notes are F major pentatonic (F4 G4 A4 C5 D5) via `sfxChime` (4 decaying partials, no audio files). Sparkles drift off ringing tubes; notes counter + all-time (`warmcorner:chimeNotes`); hint switches to "turn the sound on for chimes ♡ · tap anyway" when the speaker toggle is muted; reduced-motion drops the breeze and shortens swings
- **kitty cuddles** (`kitty.js`): canvas pet toy — a round pastel cat loaf on a tasselled cushion with a glossy highlight, forehead stripes, stubby paws, curled tail, whiskers, blush, `ω` mouth and soft shadow; pastel backdrop with drifting colour clouds, twinkling dust and floating hearts/stars. **Pet** by dragging across her: purr builds with stroke speed (looping WebAudio purr `setPurr(level)` — low triangle rumble + soft low-passed noise breath, amplitude-modulated by a ~24–30 Hz LFO, silent when muted), eyes close to happy `^ ^`, blush deepens, ears wiggle, paws knead, head tilts toward the finger and a heart/star trail follows at the fingertip. Every `R · 2.35` px of stroking counts **+1 cuddle** (heart burst, `vibrate(6)`, visit counter + all-time `warmcorner:kittyCuddles`). **Boop** the nose → surprised round eyes + ears perk + little hop + `sfxMew()` two-chirp mew + sparkle burst (`sfxTone` on waking). **Nap** after 20s untouched → eyes softly closed, slow deep breathing, floating `z z`, hint `kitty is napping ♡ tap to wake her`; any tap wakes her (with a surprised face + tiny chirp; booping the nose wakes with a mew). **5 coats** — cream, mochi grey, peach, lilac, tuxedo (with a white blaze, chest + paws) — via round swatches (`warmcorner:kittyCoat`), each with light/dark palettes; switching hops with a sparkle burst + chime. `fresh kitty ♡` gives a happy stretch/hop, clears the purr meter and wakes her (keeps counters). Hint evolves `drag across the kitty to pet her ♡` → `purrrr… boop the nose too ♡`. Reduced motion: gentle cross-fades, minimal sway/hearts, no hopping. `stopKitty()` stops the purr + loop
- **tiny garden** (`garden.js`): canvas garden toy with **8 planting plots** (2 staggered rows of 4, back row slightly smaller) so she can raise a whole bouquet of flowers at once. Pastel dawn sky with glowing sun, slow clouds, rolling hills, a little picket fence and a soil bed with pebbles; dark mode is a dusky lilac night with a cratered moon, stars and fireflies. **Tap the soil** (empty plot) to plant a seed from a shuffled bag of **12 flower kinds** (avoids repeats already in the garden; seed plop + dirt puff + soft haptic). **Drag anywhere** → a cute little cloud cursor with a happy face follows the finger and rains droplets (soft patter ticks, splashes on the soil); any growing plot under the cloud's x gets watered (neighbours partially) and grows through seed → sprout → leaves/stem → closed bud → **bloom** (≈4.2s of full-cloud rain per flower; `WATER_RATE`). Blooms pop open with an overshoot, petal/heart burst, ascending F-major pentatonic `sfxChime` note, haptic pattern, visit + all-time counters (`warmcorner:gardenBlooms`), and a floating name label (new species get a longer `new ♡ <name>` label). **12 blooms**: daisy, cosmos, sunflower, heart bloom, buttercup, clover, cherry blossom, tulip, bluebell, lavender, dandelion puff, rose — shared parametric renderer in `drawBloom()` + per-kind styles (also used for the book icons). **Tap a bloom** → happy wiggle + petals/heart puff + soft chime; tapping a growing sprout gives a tiny nudge. Once anything blooms, 1–3 pastel **butterflies** flutter between blooms (calmer under reduced motion). **Flower book ♡ N/12** button opens a bottom sheet grid of all 12 blooms (raised ones coloured + named, the rest greyed silhouettes with `?`) backed by `warmcorner:gardenFlowers`. **Garden bed auto-saves** as `warmcorner:gardenBed` (slot → `{id, p, b}`) on planting, while raining (throttled) and on leaving, and is restored next visit. **Fresh patch ♡** clears the bed (keeps all-time total, flower book & counters), toasts `fresh patch ♡`; when all 8 bloom the hint reads `full bloom ♡ fresh patch for a new garden?` and the fresh button gets a soft glow (no blocking overlay — the garden stays visible). Hints evolve: `tap the soil to plant ♡ drag to make it rain` → `drag the little cloud over your sprouts ♡` → `beautiful ♡ tap a bloom or plant another` → full-bloom prompt. Reduced motion: fewer droplets/sparkles, calmer butterflies & sway, no cloud bob
- Small shared WebAudio effects in `js/lib/sfx.js` (`sfxTone`, `sfxNotes`, `sfxPop`, `sfxPrize`, `sfxChime`, `sfxSquelch`, `sfxMew`, plus the looping purr `setPurr(level)` / `stopPurr()`); on by default, all silent when the sound toggle is muted
- Haptics: `vibrate()` in `js/lib/ui.js` wraps `navigator.vibrate` (number or pattern, safe on iOS where it is absent); used on back buttons, theme/sound/2D-3D toggles, opening features/sheets, game events (move, merge, catch, combo, cloud hit, win/lose/tie, game over), bubble pops (tiny tick, prize pattern, full-sheet buzz), slime pokes (`5`, second finger `3`), stretch releases (`[4, 16, 6]`), flavour switches (`6`), poppable bubble pops (`3`), chime rings (`6`, soft `3` on neighbour clinks), kitty cuddles (`6`), boops (`7`), coat switches / fresh kitty (`[5, 18, 8]`), garden planting (`4`), blooms (`[5, 18, 6]`), bloom taps (`4`) and fresh patch (`[6, 20, 10]`)
- Acceptance: all ten open from the TV sheet and home cards, controls work on touch + desktop (slime supports two-finger pinch/stretch, bubble pops and multi-touch), leaving a game stops its timer/loop/audio, no console errors, light + dark readable, 390×844 + 320×568 verified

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
