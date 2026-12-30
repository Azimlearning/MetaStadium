# Data Model — MetaStadium

**Status:** v0.2, matches the code
**Last updated:** 2026-12-30

Two data layers, deliberately separated:

- **Static (in repo, versioned):** venue geometry. Changes rarely, must be reviewable in a diff.
- **Dynamic (Firestore):** obstruction reports and their aggregates. Changes constantly, user-written.

---

## 1. Venue spec — `/data/venues/{venueId}.json`

The entire content layer of the product. One file per venue.

The types are in `packages/geometry/src/venue.ts`. A file holds only numbers a person can check;
`compileVenue` turns them into outlines and blocks.

```jsonc
{
  "schemaVersion": 2,
  "id": "bukit-jalil",                   // stays put when a sponsor renames the venue
  "name": "TM Stadium Nasional",
  "formerName": "Stadium Nasional Bukit Jalil",
  "type": "outdoor_bowl",                // outdoor_bowl | indoor_arena
  "location": { "lat": 0, "lon": 0, "timezone": "Asia/Kuala_Lumpur",
                "orientationDeg": 0,     // compass bearing of +X
                "orientationConfidence": "sourced" },
  "publishedCapacity": 0,
  "modelledSeats": 0,                    // optional: when only part of the capacity is modelled
  "buildingHalfExtentsM": [143, 112.5],  // from the mapped outline; every tier must fit inside
  "field": { "type": "football", "lengthM": 105, "widthM": 68,
             "focus": { "label": "the near touchline", "lengthM": 105, "widthM": 68 } },  // for C-values
  "targets": [{ "id": "centre", "label": "Pitch centre", "kind": "field", "point": [0, 0, 0] }],
  "tiers": [{ "id": "l1", "label": "Level 1", "rows": 22, "rowRun": 0.8, "rowRise": 0.3, "baseY": 1.5,
              "seatWidth": 0.5, "eyeHeight": 1.2, "confidence": "estimated",
              "footprint": { "straightHalfM": 45, "endRadiusM": 50 } }],  // front row, as an oval
  "sections": [{ "tierId": "l1", "count": 34, "labelPrefix": "Blok", "firstNumber": 101, "arcZeroSection": 5 }],
  "blockNames": { "confidence": "sourced", "note": "Shown to users." },
  "rowLabels": "number",                 // number | letters_skip_io
  "roofs": [{ "outer": {}, "inner": {}, "y": 42, "planConfidence": "sourced", "heightConfidence": "estimated" }],
  "gates": [{ "id": "A", "label": "Pintu A", "position": [0, 0] }],   // only gates found on a map
  "station": { "name": "Bukit Jalil LRT", "position": [0, 0] },
  "sources": [{ "field": "publishedCapacity", "url": "https://…", "accessed": "2026-12-30", "note": "…" }],
  "lastValidated": null,                 // set after a visit, not after running a script
  "accuracy": ["Plain sentences shown under every page."]
}
```

*(Values above show the shape only. Real ones are in the files.)*

### Rules for this file

1. **Every numeric field is either sourced or explicitly marked `estimated`.** No silent guesses.
   The `confidence` flag propagates to the UI.
2. **`sources[]` is mandatory** for capacity, coordinates, and orientation. A venue file with an
   empty `sources` array fails validation.
3. **Outlines are convex and fit the mapped building.** Validator enforces.
4. **Blocks come from `sections`**, evenly spaced around a tier, never listed by hand. One source of
   truth for the bowl shape. If a venue's sections turn out uneven, extend `sections`.
5. **A gate, block name or station nobody could source is left out**, not guessed.
6. Files are hand-authored + validated, then committed. Treat them like code: reviewed diffs.

---

## 2. Derived types (runtime, not persisted)

`SeatView` (`frontend/lib/seat.ts`): the eye, the eye in front, the target, `SightlineMetrics`,
position in words, under a roof or not, nearest mapped gate.
`SunWindow` (`frontend/lib/sun.ts`): sun direction every 30 minutes of the event, and sunset.

The visitor's plan (saved seats, event, checklist progress) is in `localStorage` under
`metastadium.plan.v1`, validated on every read by `parsePlan`.

---
---

## 3. Firestore

### 3.1 `obstruction_reports/{uid}_{day}_{0-4}`

Raw submissions. Readable by their author and moderators only.

```ts
{
  venueId: string;
  blockId: string;
  rowStart: number;
  rowEnd: number;                   // the form sends one row; the range is allowed
  obstructionType: 'pillar' | 'railing' | 'screen' | 'camera_platform'
                 | 'safety_net' | 'standing_crowd' | 'other';
  area: number;                     // 0 to 8: cell of a 3 x 3 grid over the view
  description: string;              // max 300 chars, never public
  day: number;                      // days since 1970, UTC
  submittedBy: string;              // Firebase uid, never exposed to other users
  submittedAt: Timestamp;           // the server's
  moderationStatus: 'pending' | 'approved' | 'rejected';
}
```

The id holds the person, the day and a slot. A used id cannot be created twice, so five slots is a
limit of five a day without a server or a counter.

### 3.2 `block_aggregates/{venueId}_{blockId}`

What the public reads. Written by a moderator's browser in the same transaction as the approval, so
two moderators working at once cannot lose a count. A decision is final: the rules refuse a second one.

**One vote per person.** If somebody reports the same block more than once, only one of their approved
reports counts, so nobody can reach "Confirmed" alone.

```ts
{
  venueId: string;
  blockId: string;
  approvedCount: number;            // people with an approved report, not reports
  agreeingCount: number;            // approved reports naming the most common type
  status: 'unknown' | 'reported' | 'confirmed' | 'disputed';
  dominantType: string | null;
  updatedAt: Timestamp;
}
```

**Status derivation:**

| Condition | Status | UI copy |
|---|---|---|
| `approvedCount === 0` | `unknown` | "No reports yet" |
| `agreeingCount ≥ 3` | `confirmed` | "Confirmed: pillar, 3 reports" |
| `approvedCount` 1 or 2, or a type has a majority | `reported` | "1 report: pillar" |
| `approvedCount ≥ 3` and no type has a majority | `disputed` | "Mixed: 3 reports that do not agree" |

**Never render "clear view" from absence of reports.** Absence of evidence is not evidence.

### 3.3 Security rules

`firebase/firestore.rules`, tested by `npm run test:rules` in the local emulator.

```text
obstruction_reports  create: signed in, own free slot for today, every field checked, status 'pending'
                     read:   the author, or a moderator
                     update: a moderator, only moderationStatus, only while pending
                     delete: never
block_aggregates     read: everyone      write: moderators
moderators/{uid}     added by hand in the Firebase console; a person can only check themselves
```

---
---

## 4. API surface

None. See ARCHITECTURE.md § 2.1. What used to be six routes is now functions in `frontend/lib`:
`describeSeat`, `sunWindow`, `blockSun`, `findGroupSeating`, and `lib/reports/store`.
