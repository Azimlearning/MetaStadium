# CLAUDE.md — Working rules for MetaStadium

Read this before touching anything in this repo.

---

## What this project is

A 3D seat-view preview tool for Malaysian venues (Bukit Jalil, Axiata Arena, Stadium Perak).
Users check what they'd actually see from a seat — sightline, obstructions, sun exposure, exit
route — before buying a ticket.

Read in this order before any substantial work:
1. `Docs/PRD.md` — scope boundaries and non-goals
2. `Docs/ARCHITECTURE.md` — the geometry and solar engines
3. `Docs/DATA_MODEL.md` — schemas
4. `Docs/DESIGN.md` — visual and interaction rules
5. `CHECKLIST.md` — what's actually done vs. outstanding, right now

---

## Hard rules

### 1. Never invent a venue measurement
Every dimension, capacity, coordinate, and orientation in `data/venues/*.json` must be either
sourced (with a URL in `sources[]`) or explicitly marked `"confidence": "estimated"`.

If you don't know Bukit Jalil's lower-tier row count, **do not write a plausible number**. Write
`null`, add a `TODO` in `notes`, and flag it to Azim. A confidently wrong dimension propagates into
every metric the product shows and is worse than a visible gap.

### 2. Never render "clear view"
Absence of obstruction reports means "no reports yet", never "clear view". This is a product
honesty rule and a liability rule at the same time. It appears in `Docs/DESIGN.md` § 4 and is not
negotiable.

### 3. No scraping
Do not write, suggest, or scaffold any code that automatically collects data from Ticket2u, venue
portals, resale sites, or any ticketing platform. Price comparison is an explicit non-goal
(`Docs/PRD.md` § 5) pending a legal answer. If a task seems to require it, stop and ask.

### 4. No venue IP
No club crests, sponsor logos, venue wordmarks, or reproductions of official seat map artwork. All
geometry is independently generated from parameters. Venue and block names as plain text only.

### 5. Geometry stays framework-free
`@metastadium/geometry` has zero runtime dependencies and no React, no Three.js imports. It takes
plain numbers and returns plain numbers. Every function in it gets a unit test with a hand-computed
expected value. This is the part of the codebase that must be verifiably correct.

### 6. Confidence propagates to the UI
If a venue field is `estimated`, every metric derived from it renders with the `~` prefix and the
dotted underline defined in `Docs/DESIGN.md`. Don't strip this for visual cleanliness.

---

## Conventions

| Thing | Convention |
|---|---|
| Units | Metres and degrees everywhere internally. Convert at the display layer only. |
| Coordinates | Y-up, right-handed, origin at pitch centre at surface level |
| Rows and seats | 1-indexed, matching what's printed on tickets. Arrays are 0-indexed; convert at the boundary and name variables accordingly (`rowIndex` vs `rowNumber`). |
| Language | TypeScript, `strict: true`. No `any` without a comment explaining why. |
| Ports | Frontend 3000. If FastAPI ever lands, 8000. |
| Env | `frontend/.env.local`, never committed. Keep `.env.local.example` current. |
| Venue files | Hand-authored, validated by `scripts/validate-venue.ts`, reviewed as diffs. Never generated. |
| Commits | Conventional commits. `feat(geometry):`, `fix(venue):`, `docs:`. |

---

## Working style Azim expects

- **Ask before assuming scope.** If a request has more than one reasonable interpretation, ask
  first. Don't produce 300 lines that miss the point.
- **Structured output, clear headers.** Not walls of prose.
- **Say when something is uncertain.** Guessing dressed as confidence is the failure mode that
  costs the most time here.
- **Push back on scope creep.** The non-goals table in the PRD is binding. If a request would add a
  venue, add price data, or add a feature outside the current phase, say so before building it.
- **Prefer the smallest correct thing.** This project has ~4–6 hours a week. A working slice beats
  a half-finished system.

---

## Phase discipline

Check `Docs/ROADMAP.md` for the current phase and `CHECKLIST.md` for granular status before
starting work. Do not build Phase 4 features during Phase 2 because they seemed quick. The phases
exist because the time budget is real.

Frozen periods (Nov 2 – Dec 31, 2026) mean frozen. If asked to build during a freeze, say so once,
then do what's asked.

---

## Things that would change the plan

Flag these loudly if you encounter them:

- Venue dimensions cannot be sourced to the accuracy Phase 0 requires
- Generated seat counts diverge from published capacity by more than 15%
- The shadow-map shade sampling can't hold the performance budget client-side
- An existing product already does this well for Malaysian venues

---

## After every session

Update `CHECKLIST.md` (tick what's done), `CHANGELOG.md` (what changed), and `LOG.md` (session
notes, research findings, decisions and why). These three files are how continuity survives
between sessions that are days or weeks apart.
