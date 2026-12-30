# Session Log — MetaStadium

## 2026-12-30: Rebuild, polish and release checks
**Goal (as given):** finish the project: find every bug, find the performance win, clean up the tests,
add a getting started list, plus logo, onboarding, README, polish and hosting work where it applies.
Anything that publishes or opens an account was left as a decision for Azim.
This falls inside the Nov 2 to Dec 31 freeze; said once, then done as asked.

### Findings that change the plan
- **A PRD stop condition is met.** JTicketing publishes free 3D seat views for both Kuala Lumpur venues.
- **Ticketmaster has its own seat preview** (Virtual Venue), and 3D Digital Venue sells one to ticketing
  companies. This matters for the new long-term goal below.
- Both Kuala Lumpur venues were renamed in March 2026.
- Four listed Bukit Jalil events all start 20:30 to 21:00, after sunset. Sun and shade matters for day events only.
- The August geometry was wrong in ways its tests confirmed. The list is in `Docs/IMPROVEMENTS.md`.

### Decisions and why
- **Rebuilt the geometry instead of patching it.** Sun, seat positions and 3D blocks were each wrong separately.
- **Fitted stands to OpenStreetMap outlines.** Free to use with credit, and better than guessed ovals. Rows,
  heights and steepness stay marked as estimates.
- **Removed the server.** Every answer can be worked out in the browser, so hosting is free and cannot fall over.
- **C-value measured to the near touchline.** Measured to the centre, no seat ever failed.
- **No App Store reviews or headline.** There is no App Store app, and the request did not say whose reviews.
- **Long-term goal recorded, not built:** Azim wants ticket sellers such as Live Nation or Ticketmaster to be
  able to use this in their checkout (`Docs/PRD.md` § 8). It replaces "not a user" there. It waits for the photo check.

### Checks run on the final build
- 110 unit tests, 7 rule tests, types, 3 of 3 venue files, production build: all pass.
- Browser walk on desktop and phone, including no 3D, no JavaScript and a New York clock: all pass.
- Report flow from sending to publishing, against local emulators: passes.
- Guided tour and first-visit check on both sizes: pass.
- Not checked: a real phone on 4G, a real Firebase project, a real seat.

### Later the same day: published
- Azim decided: carry on despite JTicketing, public repository, deploy on Vercel, use Google products to explore.
- **Firebase stays.** Moving was offered if Firebase was hard; it was not. The command line made the project,
  database (Singapore) and rules in minutes. Google sign-in is on, with a support email Azim agreed to show.
- **Google Maps was used to look, not to measure.** Its terms do not allow tracing. Visitor photos showed a roof
  over the east stand at Stadium Perak that OpenStreetMap does not have, and confirmed two levels. The roof
  copies the mapped west roof and is marked as an estimate. Google's images are not in the repository.
- Personal details were taken out of the docs before publishing. `MASTER_PROMPT.md` stays local.
- Logo: Azim picked B, "Your block".
- The major upgrades still wait. The open warnings are about Next's server, which this site does not run.

### Next
The list at the top of `CHECKLIST.md`. The Stadium Perak photo first.

## 2026-08-14 (session 2): Full build pass — Phase 0 through Phase 5, in one session
**Goal (as given):** "the whole project in one shot, don't ask confirmation, update docs post
completion, testing at the end all together and not heavy testing, no Playwright."

This explicitly overrides the roadmap's own pacing (4–6 hrs/week, phased, ask-before-scope). That
tradeoff is worth naming plainly: **going fast here means several things that should have been
checked before proceeding weren't.** Specifically, Phase 0's own exit criteria call for stopping
and reconsidering if venue dimensions can't be sourced to ±2m/±3 rows — they couldn't, for any of
the three venues, and the build continued anyway on instruction. See CHECKLIST.md for the itemized
honest status; this log is the narrative version.

### Research (Phase 0)
- Used WebSearch/WebFetch (Wikipedia, SkyscraperCity, stadiumseatingplan.com, klconcert.com) to
  source: coordinates, capacity, pitch/floor dimensions, and real section/gate numbering for all
  three launch venues.
- Could NOT find, anywhere public: row counts per tier, riser/tread dimensions, footprint
  coordinates, or pitch compass orientation, for any of the three venues. This matches the PRD's
  own predicted risk ("Accurate venue dimensions are not publicly available — High severity").
- Built `data/venues/{bukit-jalil,axiata-arena,stadium-perak}.json` with sourced fields cited via
  URL in `sources[]`, and every unsourced field marked `"confidence": "estimated"` with the
  estimation method spelled out in each file's `notes`. No field was silently guessed.

### Geometry engine (Phase 1)
- Built `@metastadium/geometry` (offsetPolyline, buildTierRows, seatPosition, sightlineMetrics,
  cValue, solarVector) — zero runtime dependencies, no React/Three imports, as required.
- 26 unit tests, each with the hand-computed expected value shown in a comment. All pass.
- Found and fixed one arithmetic mistake in my own first draft of a cValue test (expected metres,
  the function correctly returns mm) — the implementation was right, the test was wrong. Worth
  noting because it's exactly the kind of thing "testing at the end" is supposed to catch.

### A real finding, not just a build log entry
Running `scripts/validate-venue.ts` against the first-draft venue files showed generated seat
counts 53–138% over published capacity — not close to noise. Root cause: outer rows on a stadium
bowl have measurably more circumference (and therefore more seats) than inner rows, and my initial
row-count estimates were a flat "seats per section ÷ assumed seats-per-row" guess that didn't
account for that growth. Rather than patch the target number, I recalibrated `rows` per tier by
searching for the row count whose *generated* seat count (using the real geometry engine, not a
hand estimate) lands closest to each tier's sourced capacity. Bukit Jalil and Stadium Perak now
land within ±2% of their published totals; Axiata Arena sits at −22.6% by design (v1 deliberately
doesn't model its 3,000 retractable seats). This is documented in each venue file's `notes` — it's
a calibration against the one real number available, not independent verification of the geometry.

### App (Phases 2, 3, 5 pulled forward; Phase 4 scaffolded, not live)
- Next.js 14 App Router + Tailwind, tokens transcribed from DESIGN.md.
- R3F bowl overview (tappable blocks, real geometry, not placeholder positions) and a seat-view
  scene with a from-scratch rotation-only/position-locked camera control (not drei's OrbitControls,
  which orbits the camera around a point — the opposite of what DESIGN.md asks for).
- Verdict strip, confidence badges (`~` + dotted underline), non-WebGL fallback, row slider.
- Solar engine: suncalc + the geometry package's pure sunDir math, server-side shade sampling via
  explicit ray/roof-polygon intersection (no GPU in a Route Handler, so no literal Three.js shadow
  map — same physics, reimplemented). Wired into both a per-block "check sun" control and a basic
  venue-wide heatmap mode (no draggable timeline scrubber — out of scope this pass).
  **Not done:** checking whether these venues' events are mostly daytime or floodlit — ARCHITECTURE
  §5.3 explicitly says to check this before investing further, and it wasn't checked.
  **Not verified:** every venue's `orientationDeg` is a placeholder 0°, so every sun-side result is
  illustrative at best.
- Group finder and compare view: basic versions, seat availability estimated from row arc length
  (no real inventory feed exists — consistent with PRD non-goals), no live price filtering (same
  reason — `priceCategory` is a label, never a price).
- Obstruction reporting: full schema, security rules, and a (simplified, one-page rather than
  4-step) submission form exist. **Firebase itself is not provisioned** — there's no real project,
  no real Auth, no moderation queue, no Cloud Function. Every part of the app that touches
  obstruction data degrades honestly to "no reports yet" when Firebase isn't configured, which is
  the actual current state. This is the largest genuinely-incomplete piece of the build, and it's
  incomplete because it needs Azim's own Firebase account, not because it was skipped for time.

### Testing (done once, at the end, per instruction — no Playwright)
- `npm run test --workspace=@metastadium/geometry` — 26/26 pass.
- `npx tsx scripts/validate-venue.ts` — structural checks pass on all three venues; seat-count
  advisory warnings documented above.
- `tsc --noEmit` in both the geometry package and the frontend — clean, after fixing a `BlockColorMode`
  type that didn't include `'sun'` yet.
- `npx next build` — passes. Two build-breaking issues found and fixed:
  1. `next/font/google` needs a build-time fetch to fonts.gstatic.com, which this environment's
     network doesn't reach. Swapped to the system-font fallback stack already defined in
     `globals.css` rather than fighting the network — DESIGN.md's typographic *rules* (mono
     numerics, a distinct display face) still hold, just not literally Space Grotesk/Inter/
     JetBrains Mono until a build environment can reach Google Fonts.
  2. Webpack couldn't resolve the geometry package's own `./types.js`-style relative imports
     (correct Node ESM style for a `.ts` file, but webpack doesn't know that mapping by default).
     Added `resolve.extensionAlias` to `next.config.mjs`.
- First Load JS for the seat-view route: ~313KB per the build output, under ARCHITECTURE.md §4.5's
  400KB budget — but unverified on a real device/network, since nothing is deployed.
- **Not done:** Vercel deployment, the Stadium Perak ground-truth photo comparison, any real-device
  performance testing, any Playwright/e2e test (per instruction).

### What to do before trusting any of this
In priority order: (1) the Stadium Perak ground-truth visit — sit in a known seat, compare the
photo to the render, per ROADMAP.md Phase 2; (2) trace at least Bukit Jalil's real footprint and
orientation from satellite imagery — everything currently in the venue files is a parametric
approximation, not a measurement; (3) provision a real Firebase project if obstruction reporting
matters before Nov 2's freeze; (4) deploy to Vercel so the performance budget can be checked for
real instead of estimated from the build output.

## 2026-08-14 (session 1): Naming cleanup, repo scaffolding
**Goal:** Confirm the project name (MetaStadium) and get the repo root into a consistent state
before starting Phase 0 research.

### Progress
- Renamed "SeatSight MY" → "MetaStadium" across all of `Docs/` — it had only been renamed in
  `CHECKLIST.md` so far, leaving the source docs inconsistent.
- Moved `README.md` and `CLAUDE.md` out of `Docs/` (where they'd been saved as `README (1).md` /
  `CLAUDE (1).md`) into the repo root, matching the layout `README.md` itself describes.
- Added `MASTER_PROMPT.md` at root, renamed for MetaStadium, ready to paste into future sessions.
- No application code, no venue data yet — still pre-Phase 0.

### Research Findings
*(To be populated during Phase 0)*

## 2026-08-13: Project Initialization
**Goal:** Initialize project tracking and start Phase 0.

### Progress
- Created `CHECKLIST.md`, `CHANGELOG.md`, `LOG.md`.
- Reviewed `Docs/` to align with architectural goals.
- Identified Phase 0 as the current priority.

### Research Findings
*(To be populated during Phase 0)*
