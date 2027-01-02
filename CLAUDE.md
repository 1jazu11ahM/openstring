# CLAUDE.md — Open String (guitar fretboard trainer)

Notes for Claude. Read this before changing anything in this repo.

## Who this is for

Open String is Ijaz's own app for learning every note on the guitar neck, on his iPhone and iPad (Home Screen app). He plays a Yamaha FG800 acoustic in standard tuning. He owns this repo.

- Call him Ijaz. Write in plain, simple English and explain what changed and why in a few lines. He is learning to code, so no jargon without a short explanation.
- He wants changes done, not plans.

## Ask first before you

- Force-push or rewrite history on `main`.
- Delete saved progress, or change how it is saved so that old progress no longer loads.
- Remove a feature Ijaz didn't ask to remove.
- Change the Supabase database (tables, rules), sign-in settings, or add a paid service.
- Change anything outside this repo.

## How to make a change

0. Read the top of `CHANGES.md` to see what other chats changed recently.
1. Start from the newest `main` (`git pull`).
2. Make the change.
3. Run `python3 tests/smoke.py`, plus `python3 tests/mic.py` if you touched `pitch.js`, `sound.js`, `practice.js` or `runner.js`, and `python3 tests/sync.py` if you touched `sync.js` or `storage.js`. Fix what you broke.
4. Keep the notes current in the same commit:
   - Add one line at the top of the list in `CHANGES.md` (`- YYYY-MM-DD — what changed`).
   - If you moved, added or removed a file, or changed how something works, update this file. Update `README.md` for features people use.
5. Commit, push, and tell Ijaz in a few lines what changed.

GitHub Pages serves `main` at https://1jazu11ahm.github.io/openstring/ a minute or two after a push. The Home Screen app picks up the new version the next time it's opened (sometimes the second time).

## Where things are

- **No build step.** `index.html` holds the HTML of every page and loads `css/app.css` and the files in `js/` with plain `<script src>` tags, **in order** (shared global scope, `'use strict'` at the top of each file). Code that runs at startup can only use names from its own file or earlier files. Functions called later (on taps, timers) can live anywhere.
- `js/` — one file per area, in load order:
  | File | What's in it |
  |---|---|
  | `pitch.js` | `detectPitch()` (YIN method: sound in, frequency out) and `NoteGate` (turns shaky readings into one clear note). No page code |
  | `core.js` | `$`, tuning `BASE` (MIDI numbers, low E first), string names `SN`, `NAT` (natural notes), `GAP` (days to wait per level), `pc()`, `key()`, `today()` |
  | `storage.js` | saved state `S`, `merge()`, `save()`, `noteName()`, `box()` |
  | `lessons.js` | `PATHS` (what each string teaches), `pathPool()`, `streak()`, `current()` (string being learned), `home()` (Today page), `chips()` |
  | `neck.js` | `neck()` draws the guitar neck: upright on phones, sideways from 800 px; `mark()` |
  | `sound.js` | `pluck()`, `say()`, microphone: `micOn()`, `micOff()`, `listen()` |
  | `practice.js` | a Practice round `R`: `choose()` (spaced repetition), `next()`, `heard()`, `answer()`, `finish()`, `setMode()` |
  | `exercises.js` | `EX`, the 13 course exercises. `g()` returns the steps |
  | `course.js` | Course page, exercise page, "Watch it" demo, `upNext()`, `sketch()` (small picture of an exercise) |
  | `runner.js` | plays an exercise `C`: metronome `tick()`, `judge()` (taps), `runMic()` (guitar), `endRun()` |
  | `map.js` | Neck page: notes and progress colours |
  | `tuner.js` | Tuner page |
  | `settings.js` | Setup page, reset, "Move my progress" |
  | `router.js` | tabs and `show(page)`; leaving a page stops the mic, metronome and demo |
  | `cloud.js` | only for the older copy on claude.ai. Does nothing here |
  | `sync.js` | Supabase sign-in and sync: `initSync()`, `sync()`, `drawSync()` |
  | `boot.js` | connects everything, offline support, first page. **Loaded last** |
- `css/app.css` — all styles, in sections named at the top. Colours are variables in `:root`, each with a light and a dark value.
- `sw.js` — offline support. Network-first, so updates show right away. **When you add, rename or remove a file in `css/`, `js/`, `fonts/` or `icons/`, add it to `SHELL` and bump `CACHE`** (`smoke.py` fails if `SHELL` is missing a file). It only clears caches named `openstring-…`, because Flip and QuizCraft share the same web address.
- `supabase/setup.sql` — creates the `openstring` table and its rules. Run once.
- `fonts/` — Nunito (SIL Open Font License), stored here so it works offline. `icons/icon.svg` is the source of the app icons.
- Formatting: Prettier (`.prettierrc.json`). After editing, run `npx -y prettier@3 --write "js/*.js" css/app.css sw.js`.

## How the data works

Everything is in the browser's `localStorage` under one key, `openstring`:

- `items` — Practice progress per note. Key is `string-fret` (string 0 = low E, frets 0–11, since fret 12 repeats the open string). `b` is the level 0–5, `due` is when it comes back.
- `course` — per exercise: `r` rounds passed (0–4), `n` times played, `at` last time.
- `days` — answers per day, for the streak. `set` — settings. `wiped` — time of the last reset.

**Sync (signed in):** one row per user in the Supabase table `openstring` (`user_id`, `data` jsonb), so progress is the same on every device. `sync()` downloads, joins with `merge()` (newer record of each note wins, highest course round wins, a reset wipes older data everywhere), then uploads if something changed. It runs after each answer, when the app opens or closes, when the internet returns, and every 2 minutes. Settings (mic sensitivity, left-handed…) stay per device on purpose. Practice still works offline and catches up later.

- Supabase project ref `qwhdrdbryslzpjoewvli`, shared with QuizCraft and Flip, **separate table**. Never touch their tables (`docs`, `flipclock`).
- Google sign-in needs `https://1jazu11ahm.github.io/openstring/` in Supabase → Auth → Redirect URLs. Ijaz's account is Google only (no password), so the email boxes do not work for him.
- Until he signs in, Safari, the Home Screen app and each device keep separate progress. "Move my progress" copies it by hand.

**Practice levels:** right first time and quick = up one level, but only when the note is due (or still at level 0–1). A miss = down two. Waits: 0, 0, 1, 3, 7, 21 days. Colours: red 0, orange 1, yellow 2, light green 3, dark green 4–5.

**Course misses:** a wrong note in Course (not just late) sets `m: 1` and `due` = now on a note at level 2 or higher (`bringBack()` in `practice.js`). Practice then asks for it again; right keeps the level, wrong drops it as usual. Course never raises a level, so My progress shows only what Practice proved.

**Course:** four rounds (no clock, 40, 60, 80 BPM). Light pass over all exercises first, then faster, because Ijaz doesn't want to get stuck on one. 85% passes a round. Nothing is locked.

## Microphone: things that broke before

- On iPhone, make the audio context **after** the mic opens, keep a reference to the source node, and connect it through to the speakers (muted). Otherwise the mic light is on but the app gets silence.
- Turn off echo cancelling, noise suppression and auto gain. If the sound is pure silence, `micRetry()` reopens with the phone's defaults.
- iPhone input is quiet, so the loudness limit follows the noise in the room.
- The mic hears pitch, not which string was played. Don't claim otherwise in the app.
- The mic mishears octaves on a real guitar, so any octave of the right note counts in Practice and Course (Ijaz asked for this). Don't bring back an "another octave" message.
- A ringing note must not answer the next question: that's what `gate.hold()` does. It also ignores the held note in other octaves, unless the sound gets louder (a new pluck).
- Tests use computer-made sounds. Only Ijaz can check a real guitar.

## Design rules ("Six Colours", chosen by Ijaz on Dec 31, 2026)

- **Every string has its own colour, everywhere:** low E red, A orange, D yellow, G green, B blue, high E purple. Put `data-s="0…5"` on an element and use `--sc` (colour), `--si` (text on it) and `--sl` (the string's line on the neck). `data-s="6"` = sharps / no string. Never use a string's colour to mean another string.
- Apple style: large titles, rounded white cards on light grey (black in dark mode), rounded system font (Nunito where Apple's isn't available), tab bar on phones, sidebar from 800 px.
- Four tabs: Today, Course, Neck, Tuner. Setup is behind the button on Today (phones) or at the bottom of the sidebar. One main button per screen.
- Tap / Guitar / Name is switched inside the practice screen (`drawModes()`, `setMode()` in `practice.js`), not before it.
- Text weights live in one block at the end of `app.css`: 900 for the note and page titles, 700–800 for buttons and headings, 500–600 for names and settings, 400 for explanations. Don't make everything bold.
- Phone first, big buttons (44 px or more), few words. Check light and dark.
- The canvas with all three design proposals is in Ijaz's claude.ai artifacts: "Open String redesign: 3 proposals". Night Stage and Pedalboard were not chosen.
- Don't copy Fret Pro's name, look or artwork.
