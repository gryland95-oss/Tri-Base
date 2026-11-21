# Tri Base

Training planner, workout library and diary for beginner triathletes. It does not record workouts.
Target: App Store and Google Play, January 2028.

TypeScript + Capacitor, phone-first and offline-first. The web version is published to GitHub Pages
and can be installed on an iPhone from Safari (Share → Add to Home Screen).

## Project layout

```
src/
  data/workouts.json   Workout library (all workouts live here, nothing in code)
  types.ts             Data shapes: Workout, Profile, Week, DiaryEntry
  library.ts           Loads and checks workouts.json
  planner.ts           Week builder, week analysis, "Fits well with", swap
  zones.ts             Personal zone targets from CSS / FTP / run threshold
  storage/             Storage layer (everything saved goes through here)
    kv.ts              On-device key-value store (Capacitor Preferences)
    store.ts           Load/save, schema version and migrations, backup export/import
  state.ts             App state and save helpers
  ui/                  The four screens and the bottom sheets
  actions.ts           Taps and form input
  main.ts              Start-up, offline support
tests/                 Unit tests, incl. parity with the v0.1 prototype
scripts/make-icons.py  Draws the app icons (placeholder until Phase 1 design)
```

## Commands

```
npm install        once
npm run dev        local dev server
npm test           unit tests
npm run build      typecheck + production build into dist/
```

Pushing to `main` runs the tests and publishes to GitHub Pages (`.github/workflows/deploy.yml`).

## Workout data file

Each workout in `src/data/workouts.json`:

| Field | Meaning |
|---|---|
| `id` | Unique, never reuse (saved plans refer to it) |
| `sport` | `swim`, `bike`, `run`, `strength`, `mobility` |
| `type` | Easy, Long, Technique, Tempo, Threshold, Intervals, Hills, Brick, Run-walk, Endurance, Open water, Speed, Strength, Mobility |
| `minutes` | Total duration |
| `level` | `{ "min": 1, "max": 3 }` — 1 New, 2 Developing, 3 Experienced |
| `intensity` | 1 Easy, 2 Moderate, 3 Hard (threshold or above) |
| `purpose` | Why do it |
| `steps` | `{ "zone": 0–5, "text": "..." }` — zone 0 for drills, strength and mobility |
| `tip` | Optional |

`npm test` checks the file, so a typo fails before it is published.

## Storage

All data stays on the phone for now: Capacitor Preferences (UserDefaults on iOS, SharedPreferences on
Android, browser storage on the web). The `Store` interface in `src/storage/store.ts` is where account
sync plugs in during Phase 5. When the saved shape changes, bump `SCHEMA_VERSION` and add a migration.

## Native apps

`capacitor.config.ts` is set up; the iOS and Android projects are added in Phase 5 with cloud builds.
The `appId` is a placeholder until the name check in Phase 1.
