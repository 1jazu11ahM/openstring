# Open String

Learn every note on the guitar neck. Made for iPhone and iPad, and works on a computer too.

**Live:** https://1jazu11ahm.github.io/openstring/

## Features

- **Practice:** the app names a note and a string, and you find it. Tap the neck, play your real guitar into the mic, or name a lit fret
- **Spaced repetition:** missed notes come back soon, known notes wait 1, 3, 7, then 21 days
- **Course:** 13 exercises in four rounds: no clock, then 40, 60 and 80 BPM with a metronome. "Watch it" shows an example first
- **Neck map:** see where every note is, and your progress in colour
- **One progress everywhere:** sign in with your QuizCraft/Flip account on each device
- **Tuner** for standard tuning
- **Six Colours design:** each string has its own colour on every screen; tab bar on phones, sidebar on iPad
- Left-handed neck, sharps or flats, spoken notes, day streak, light and dark
- Works offline. Sound is processed on your device and never recorded

The mic checks the note name, not the string or the octave, so keep to the string it asks for.

## Put it on your Home Screen

Open the live link in Safari → Share → Add to Home Screen. Then sign in under Setup so every device shares one progress.

## Setup (once)

GitHub → Settings → Pages → Deploy from a branch → `main` / root.

For sync: run `supabase/setup.sql` in Supabase → SQL Editor. For Google sign-in, add the live URL to Supabase → Authentication → URL Configuration → Redirect URLs.

## For developers

No build step. See `CLAUDE.md` for how the code is organized and `CHANGES.md` for recent changes. Tests need Python and Playwright: `python3 tests/smoke.py` and `python3 tests/mic.py`.
