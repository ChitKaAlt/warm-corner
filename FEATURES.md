# Features roadmap ♡

This is the plan for warm-corner. One feature per commit, tested locally, then pushed to `main`.

Status legend: ✅ done · 🔜 next · 💡 later

| # | Feature | Status | Commit |
|---|---------|--------|--------|
| 0 | Feature roadmap | ✅ | `docs: add feature roadmap` |
| 1 | Foundation (content/config/lib/shared UI) | 🔜 | `feat(foundation): ...` |
| 2 | Home: time-aware greeting + hub layout | 🔜 | `feat(home): ...` |
| 3 | Daily note | 🔜 | `feat(daily-note): ...` |
| 4 | Reasons jar | 🔜 | `feat(reasons): ...` |
| 5 | Open-when letters | 🔜 | `feat(open-when): ...` |
| 6 | Love coupons | 🔜 | `feat(coupons): ...` |
| 7 | Mood check-in | 🔜 | `feat(mood): ...` |
| 8 | Next-meet counter | 🔜 | `feat(counter): ...` |
| 9 | Daily song + playlist | 🔜 | `feat(music): ...` |
| 10 | Owner mode (add songs) | 🔜 | `feat(owner): ...` |
| 11 | Atmosphere: day/night, petals, hold-to-hug | 🔜 | `feat(atmosphere): ...` |
| 12 | PWA, icons, share card, 404, noindex | 🔜 | `chore(finish): ...` |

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

### Next-meet counter
- `config.meetDate = '2026-12-19'`, IST
- Days remaining, singular/plural, "today's the day" handling
- Soft line: "a couple of months of us, and counting" (no invented day count)
- Acceptance: correct number today; no date math errors

### Daily song + playlist
- `data/songs.json`: title, artist, youtube, optional note
- One song per IST day; today's pick cached locally so later additions don't change it
- Thumbnail + play button opens a `youtube-nocookie` embed modal, no autoplay on load
- Shuffle overrides only today
- Playlist links: YouTube + YouTube Music from `config.playlist`
- Screen: `screen-music`, home card `btn-music`
- Acceptance: works with empty list (gentle placeholder state); playlist links open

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

### Finish
- Manifest + service worker + PNG icons (192/512)
- Custom favicon, Open Graph image, cute 404 page
- `noindex, nofollow`, `.nojekyll`
- Accessibility pass: focus states, aria-live, focus trap in sheets
- Acceptance: installable, share preview renders, 404 returns same style

## Content to replace

All personal text lives in `js/data/content.js` (or `data/songs.json`). Initial values are placeholders.

- [ ] 10–20 reasons for the jar
- [ ] 5 open-when letters
- [ ] 6 coupons
- [ ] 10–15 daily notes
- [ ] Starter songs in `data/songs.json`
- [ ] Playlist link (already set in `config.js`)
- [ ] Meet date (already set: 19 Dec 2026)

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
