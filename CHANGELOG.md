# Changelog — MetaStadium

All notable changes to this project will be documented in this file.

## [Unreleased] - 2026-12-30 (rebuild and polish)
Details and before/after pictures: `Docs/IMPROVEMENTS.md`.

### Fixed
- Sun direction (east and north were swapped) and event times (now always Malaysian time).
- C-value: measured to the near touchline, from the eye in front. It no longer passes every seat.
- Back rows drifting sideways, 3D blocks turned 90 degrees, stands larger than the building.
- Report form (always failed), "near a gate" filter (did nothing), venue files that would not load once hosted.
- 14 findings from an independent review, including a crash when typing a year in the date box.

- Stadium Perak's east stand was shown as uncovered. Public photos show a roof there, now added as an estimate.

### Added
- Live site at https://metastadium.vercel.app, published from `main`.
- Logo "Your block" in the header, tab icon, phone icon and link preview.
- Obstruction reports switched on for the live site.
- All 102 blocks at TM Stadium Nasional, 50 at Unifi Arena, 32 at Stadium Perak.
- Stands, roof, pitch markings and people in the seat view. Pitch, goal and stage targets.
- Sun timeline per seat, pickers and "better" marks on Compare, sun filter in the group finder.
- Saved plan with a countdown, four getting started steps, welcome and guided tour.
- Google sign-in, moderation page, database rule tests, one vote per person.
- Menu, 404 page, error page, favicon, Vercel headers, three logo options.

### Changed
- The site is plain files. No server, no API routes.
- 3D loads after the text and is drawn only when something moves.
- Venue names follow the March 2026 renaming.
- Tests: 26 became 110, plus 7 for the database rules. Tests that confirmed bugs were replaced.

### Removed
- `app/api/*`, the server-side shade code, `drei`, and invented gates, price categories and block names.

## [Unreleased] - 2026-08-14 (session 2: full build pass)
### Added
- `data/venues/bukit-jalil.json`, `data/venues/axiata-arena.json`, `data/venues/stadium-perak.json`
  — all three launch venues, sourced fields cited, estimated fields flagged and explained.
- `packages/geometry` (`@metastadium/geometry`): `offsetPolyline`, `buildTierRows`, `seatPosition`,
  `seatsInRow`, `sightlineMetrics`, `cValue`/`cValueBand`, `solarVector`/`sunDirection`. 26 unit
  tests, all hand-computed and passing. Zero runtime dependencies.
- `scripts/validate-venue.ts` — structural + advisory venue validation.
- `frontend/` — full Next.js 14 App Router app: venue index, venue overview (3D bowl, tappable
  blocks, block search, sun/shade heatmap mode), seat view (locked-camera 3D scene, row slider,
  verdict strip, confidence badges, non-WebGL fallback, sun check, obstruction flags), compare
  view, group finder, obstruction report form, and the API routes backing all of it
  (`/api/venues`, `/api/venues/[id]`, `/api/venues/[id]/shade`, `/api/blocks/.../aggregate`,
  `/api/reports`, `/api/group-search`).
- `firebase/firestore.rules`, `firebase/storage.rules` — Phase 4 schema/security rules (not deployed).
- Root `package.json` npm workspace wiring `packages/*` + `frontend`.

### Changed
- `bukit-jalil.json` / `axiata-arena.json` / `stadium-perak.json` tier `rows` recalibrated after
  `validate-venue.ts` showed generated seat counts 53–138% over published capacity — see LOG.md.

### Known incomplete (see CHECKLIST.md for the full itemized list)
- No venue's footprint or `orientationDeg` is sourced from satellite imagery — all placeholders.
- No Stadium Perak ground-truth check (photo vs. render) has happened.
- Firebase is not provisioned — obstruction reporting is scaffolded, not live.
- Nothing is deployed to Vercel.

## [Unreleased] - 2026-08-14 (session 1: naming cleanup)
### Changed
- Renamed project from "SeatSight MY" to "MetaStadium" throughout `Docs/` (PRD, ARCHITECTURE,
  DATA_MODEL, DESIGN, ROADMAP) for consistency with `CHECKLIST.md`, which already used the new name.
- Renamed the geometry package everywhere it's referenced: `@seatsight/geometry` →
  `@metastadium/geometry`.

### Added
- `README.md`, `CLAUDE.md`, `MASTER_PROMPT.md` at repo root (previously drafted as
  `Docs/README (1).md` / `Docs/CLAUDE (1).md`, and the master prompt only existed pasted in chat).
  Consolidated and moved to their conventional root locations per the repo layout in `README.md`.

### Removed
- `Docs/README (1).md`, `Docs/CLAUDE (1).md` — superseded by the root-level files above.

## [Unreleased] - 2026-08-13
### Added
- `CHECKLIST.md`: Initial project tracking based on roadmap.
- `CHANGELOG.md`: This file.
- `LOG.md`: For session notes and research findings.
