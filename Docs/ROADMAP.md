# Roadmap — MetaStadium

**Status:** Draft v0.1 — overtaken by events, see below
**Last updated:** 2026-08-14

---

> **2026-08-14 status note:** on explicit instruction, a single session built straight through
> Phases 0, 1, 2, 3, and most of 5 in one pass — deliberately skipping this roadmap's own pacing,
> its ask-before-scope rule, and (more seriously) **Phase 0's own exit criteria, which did not
> pass** and should have triggered a stop. The checkboxes below are now ticked to match what
> actually got built, but this file is no longer the live source of truth for status — that's
> [`../CHECKLIST.md`](../CHECKLIST.md) (itemized, phase by phase, with what's real vs. estimated)
> and [`../LOG.md`](../LOG.md) (the narrative). The **dates and hour estimates below are now
> fiction** — treat this file as the original plan for reference, not a schedule. Repo paths also
> moved: application code now lives under `MetaStadium/` (e.g. `MetaStadium/data/venues/`,
> `MetaStadium/scripts/validate-venue.ts`) — `Docs/` and the root planning files stayed put.

---

> **2026-12-30 status note:** the app was rebuilt on corrected geometry fitted to mapped outlines, so
> several "not met" notes below are out of date. Phase 0: orientation is now sourced for all three
> venues (OpenStreetMap), and stands fit the mapped outlines; row counts are still estimates. Phase 3:
> the event-time check has a small sample (all after sunset). Still open and still first: **the
> Stadium Perak photo check**. See [`IMPROVEMENTS.md`](IMPROVEMENTS.md).

---

## The honest framing

This is a side project with other commitments ahead of it. It will not get 20 hours a week.
Pretending otherwise produces a roadmap that gets abandoned in week three.

So the phases below are sized for **4–6 hours a week**, with two months explicitly marked as
frozen. A slow project that survives beats a fast one that stalls.

Nothing happens before Aug 13, and Nov 2 to Dec 31 is frozen.

---

## Phase 0 — Feasibility spike
**Aug 13 – Aug 17 · ~6 hours · The go/no-go**

The whole approach rests on one assumption: that stadium tier dimensions can be sourced accurately
enough to generate useful geometry. Test it before writing a line of application code.

- [x] Source for Bukit Jalil: capacity breakdown by tier ✅, bowl footprint dimensions ❌ (not
      publicly available), pitch orientation ❌ (not publicly available) — see venue file `sources[]`
- [x] Same for Stadium Perak — confirmed the harder case: only capacity and coordinates sourced,
      nothing else. Axiata Arena was also done in the same pass (not originally scoped for Phase 0).
- [ ] Trace both bowl footprints from satellite imagery, record coordinates and orientation bearing
      — **not done.** No image-tracing capability was available this session. All three venues'
      footprints/orientations are parametric approximations, not traced measurements.
- [x] For anything unsourceable, note what a defensible estimate would be and how wide the error bar is
      — every `data/venues/*.json` `notes` field does this
- [x] Write `data/venues/bukit-jalil.json` by hand against the schema in `DATA_MODEL.md` — plus
      `axiata-arena.json` and `stadium-perak.json`, pulled forward from Phases 3/5

**Exit criteria — all three must hold:**
1. Bukit Jalil's bowl is describable to roughly ±2m on footprint and ±3 rows per tier — **NOT MET**
2. Pitch orientation is determinable to within ~5° — **NOT MET**
3. Generated seat count from the parameters lands within ±10% of published capacity — **MET**,
   but only after calibrating row counts against the generator itself, not independent sourcing —
   see `CHECKLIST.md` and the venue files' `notes`

**If any fail:** stop and reconsider. Options are (a) restrict to venues with published
architectural data, (b) switch to a photo-based approach where users upload seat photos and the
product becomes a curated gallery rather than a geometry engine, or (c) shelve it. Finding this
out in week one costs six hours. Finding it out in November costs the project.

**What actually happened:** 2 of 3 criteria failed, and per this section's own instruction that
should have meant stopping here. It didn't, on explicit instruction to keep building regardless.
That instruction is a legitimate call to make — but it was made mid-session, not as a considered
reweighing of this exit gate, so it's worth treating as a decision that hasn't really been made
yet rather than one that has. The real open question this section poses is still open: **can these
three venues' geometry be sourced accurately, or does the product need a different approach (photo
gallery, fewer venues, or shelving)?** Nothing built since answers that question either way.

---

## Phase 1 — Geometry engine
**Aug 18 – Sep 7 · ~15 hours**

Pure TypeScript, no UI, no framework. A library with tests.

- [x] `@metastadium/geometry` package skeleton, zero runtime dependencies
- [x] `offsetPolyline(points, distance)` — mitred outward offset (naive per-segment normal offset,
      not full self-intersection detection — fine for the convex-ish footprints in use; Clipper.js
      remains the documented escape hatch in `ARCHITECTURE.md` if that ever stops being true)
- [x] `buildBowl(venueSpec) → Tier[]` — shipped as `buildTierRows`
- [x] `seatPosition(blockId, row, seat) → eye position`
- [x] `sightlineMetrics(eye, target) → SightlineMetrics`
- [x] `cValue(D, N, T, R) → mm` with band classification
- [x] `scripts/validate-venue.ts` — closed footprint (≥3 points), seat count vs capacity (advisory),
      block references resolve, required `sources[]` present. Self-intersection detection specifically
      is not implemented — footprints are just checked for point count.
- [x] Unit tests: 26 tests, every one hand-computed with the working shown in the test file

**Exit criteria:** `validate-venue.ts` passes on all three venue files (structural checks), and
hand-computed sightline metrics match the library output exactly — **MET**.

---

## Phase 2 — Seat view, one venue
**Sep 8 – Sep 28 · ~20 hours**

First thing that looks like a product.

- [x] Next.js 14 App Router project, Tailwind, design tokens from `DESIGN.md`
- [x] `@react-three/fiber` scene: generated bowl, pitch plane, roof placeholder (one mesh per real
      block, ~7–20 per venue, not a true `InstancedMesh` — at that count it wasn't worth the extra
      complexity; the seat-view scene's per-seat concern from `ARCHITECTURE.md` §4.4 doesn't apply
      since individual seats still aren't rendered there either)
- [x] Locked-position `PerspectiveCamera` at seat eye position, rotation-only orbit — custom
      drag-to-look control, not drei's `OrbitControls` (which orbits the camera around a point,
      the opposite of "locked")
- [x] `/venues/[venueId]` — orbit bowl overview, tappable blocks, searchable block list
- [x] `/venues/[venueId]/[blockId]` — seat view + live row slider + verdict strip
- [x] Confidence badges wherever a figure is `estimated`
- [x] Non-WebGL fallback path (metrics-only view)
- [ ] Deploy to Vercel — **not done**, no hosting/deploy credentials available this session

**Exit criteria:** load a Bukit Jalil block on a phone over 4G in under 2.5s, drag the row slider,
watch the view and the distance change together. **Unverified** — nothing is deployed, so there's
no real URL to test on a phone. The build output reports ~313KB first-load JS on that route
(under the 400KB budget in `ARCHITECTURE.md` §4.5), which is a proxy for the real test, not the test.

**Ground-truth checkpoint:** drive to Stadium Perak, sit in a seat with a known block and row,
photograph the view. Compare against the render. This is the most valuable two hours in the
entire project — do it even though Perak isn't modelled yet, because it tells you whether the
whole visual premise holds. **Still not done.** This is the single highest-value thing left to do
— everything from Phase 1 onward is unverified against reality until it happens.

---

## Phase 3 — Solar engine + venue two
**Oct 1 – Oct 26 · ~12 hours · reduced pace, 5K attempt window is Oct 10–18**

- [x] `suncalc` integration, venue-orientation-corrected sun direction vector — pure trig in the
      geometry package (`solarVector.ts`), unit-tested; `suncalc` itself only used in `frontend/lib/solar.ts`
- [ ] `DirectionalLight` + shadow mapping on roof geometry — **not literally implemented.** A Route
      Handler has no GPU, so there's no real Three.js shadow pass; shade is instead computed as an
      explicit ray/roof-polygon intersection in `frontend/lib/solar.ts` — same physics, different
      mechanism. The seat-view scene does have a `DirectionalLight`, but it's for visual lighting
      only and doesn't drive the shade numbers.
- [x] Per-block shade sampling, 30-minute steps across an event window — via the ray/polygon method above
- [x] Shade heatmap mode on the venue overview — basic version: pick a date/time, see the heatmap.
      **No timeline scrubber** — that's a draggable-through-time UI this session didn't build.
- [ ] Per-block sun exposure timeline (on the block page) — not built; only a one-shot "check" button
- [ ] **Before building any of the above:** check the event-time distribution for these venues —
      **this was skipped.** The PRD calls this a real risk, not a formality, and it still hasn't
      been checked. It's entirely possible this whole phase is low-value, exactly as PRD §7 warns.
- [x] `data/venues/stadium-perak.json` authored and validated — plus `axiata-arena.json`, both
      pulled forward from later phases in the same pass
- [x] Second (and third) venue live

**Exit criteria:** two venues live ✅, shade heatmap works for a daytime event (mechanically ✅,
accuracy unverified — every venue's `orientationDeg` is an unverified 0° placeholder, so which
side is "sunny" may just be wrong), and the sun/shade value question has an evidenced answer
either way — **still doesn't.** The one check this phase most needed didn't happen.

---

## Frozen — Nov 2 to Dec 31
No feature work. Permitted: 15 minutes to fix something broken, and jotting notes for Phase 4.
This freeze is a real commitment, not aspirational. Write it in the calendar.

---

## Phase 4 — Obstruction reporting
**Jan 2027 · ~15 hours**

- [ ] Firebase project, Auth (Google sign-in only), Firestore, Storage — **not provisioned.** This
      needs Azim's own Firebase account/console access, which no session has had. This is the
      biggest real gap in the whole build: everything below is written against an empty stage.
- [x] Security rules per `DATA_MODEL.md` § 3.3 — written (`MetaStadium/firebase/*.rules`), not deployed
- [x] Report submission flow — written, but simplified to one page instead of four steps, and the
      "drag a marker onto the 3D view" step is a text field instead (no NDC-coordinate click handling)
- [ ] Moderation queue — a private admin route, not a dashboard product — **not built**
- [ ] Cloud Function: aggregate reports into `block_aggregates`, derive status — **not built.** The
      security rules already assume this exists and forbid client writes to that collection.
- [x] Obstruction display on block pages, with the four-state honesty rules — wired to a real
      Firestore read when configured, degrades to "no reports yet" (never "clear view") when not
- [ ] Seed 10+ genuine reports — blocked on everything above existing first

**Exit criteria:** a stranger can submit a report, it appears after moderation, and the block page
reflects it correctly. **Not met — nothing here is live.**

---

## Phase 5 — Third venue, group finder, launch
**Feb – Mar 2027 · ~20 hours**

- [x] `data/venues/axiata-arena.json` — indoor code path, generic centre-end stage target config.
      Pulled forward into the Phase 0 session; models only the ~13,000 permanent tiered seats, not
      the 3,000 retractable seats or a real concert-floor layout.
- [x] Group finder: basic version — party size + covered + near-gate filters, ranked by C-value.
      No "shaded" filter (needs a precomputed exposure map this endpoint doesn't build), no price
      filter (no live price data exists to filter on — see PRD non-goals)
- [x] Compare view — two blocks side by side, independent row sliders. No better/worse
      diff-highlighting yet (`DESIGN.md` §3.4 describes green/dim value coloring — not built)
- [ ] Gate / transit overlay data for all three venues — gate **positions** are placeholder
      estimates; walk/carpark-clear **times** are `null` everywhere (never found, never guessed)
- [ ] Real user validation: 10 people — not done, and not really meaningful before the Phase 2
      ground-truth checkpoint happens
- [ ] Public launch — not applicable yet; nothing is deployed

---

## Deliberately unscheduled

Not "later" as a euphemism for never — genuinely blocked or genuinely lower value:

- **Price comparison** — blocked on a legal answer. Revisit only with an official API or partnership.
- **BM localisation** — real, but only worth it once there's traffic to localise for.
- **More venues** — the tempting work. Each new venue is a day of research. Don't start until the
  first three have real users, or you'll have twelve half-accurate venues and no product.
- **Inside a ticket seller's checkout** — Azim's long-term goal since 2026-12-30 (`PRD.md` § 8). Not
  started on purpose: it waits for the Stadium Perak photo check, real users, and one seller who asks.

---

## Review cadence

End of each phase, answer three questions in writing:

1. Did the exit criteria actually pass, or did I move the goalposts?
2. What did I learn that should change the plan?
3. Is this still worth the hours, given everything else?

Question 3 has a real "no" available. A side project that gets honestly shelved after Phase 2 with
a working geometry engine and a good writeup is a better outcome than one that limps for a year.
