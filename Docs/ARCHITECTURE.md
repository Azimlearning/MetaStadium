# Architecture — MetaStadium

**Status:** v0.2, matches the code
**Last updated:** 2026-12-30

---

## 1. Design constraint that drives everything

Hand-modelling a stadium in Blender takes days per venue and produces an asset nobody can
maintain or query. If every new venue costs a week of 3D work, the project dies at venue two.

So: **venues are data, not models.** A venue is a JSON file of a few hundred lines describing bowl
geometry parametrically. A generator turns that into seat positions and a renderable mesh at load
time. Adding Stadium Darul Aman becomes an afternoon of measurement research, not a modelling job.

Everything below follows from that decision.

---

## 2. Stack

| Layer | Choice | Reasoning |
|---|---|---|
| Frontend | Next.js 14, App Router, TypeScript | Known stack, good static/SSR mix, deploys clean to Vercel |
| 3D | `three` + `@react-three/fiber` | R3F keeps the scene declarative and inside React state. Loaded only after the figures are on screen. |
| Styling | Tailwind CSS | Consistent with existing projects |
| Solar | `suncalc` | Small, no dependencies, gives azimuth + altitude from lat/lon/time |
| Persistence | Firebase: Firestore + Auth | Obstruction reports only, called straight from the browser. Off until a project is configured. |
| Compute | The browser | See § 2.1 |
| Hosting | Vercel | Free tier is enough for MVP traffic |

### 2.1 Why there is no server at all

Every answer is geometry on a small venue file, and the browser already has both. So `next build`
writes plain files (`output: 'export'`) and there is nothing to run, scale, pay for or patch. A
traffic spike before a big match is the host's file cache's problem.

The first version did this work in Route Handlers. That cost a round trip per answer, read venue
files from a path that would not exist on Vercel, and worked out event times in the server's time
zone, which put the sun 8 hours out on any host running in UTC.

Obstruction reports are the one thing that needs shared storage. The browser talks to Firestore
directly and `firebase/firestore.rules` decides what is allowed (DATA_MODEL.md § 3).

**Introduce a backend when one of these becomes true:** photos need processing, reports need spam
scoring, or any scheduled job appears.

---
---

## 3. System shape

```text
data/venues/*.json      the few numbers a person can source and review
        |  imported at build time
        v
@metastadium/geometry   compileVenue: ovals -> outlines, rings -> blocks, roofs, rim
        |               seatPosition, sightlineMetrics, cValue, sunDirection, isShaded
        v
frontend/lib            describeSeat, sunWindow, blockSun, findGroupSeating, plan (localStorage)
        |
        +-- components/BowlPlan      SVG from above: home page, loading state, no-WebGL fallback
        +-- components/scene/*       3D, loaded separately
        +-- figures and pages        in the HTML before any script runs

lib/reports/store       Firestore + Google sign-in, loaded only when somebody reports or moderates
```

---

## 4. The geometry engine

This is the core of the product. Everything else is UI around it.

### 4.1 Coordinate system

- Right-handed, Y-up, metres.
- Origin `(0, 0, 0)` at **pitch centre, at pitch surface level**.
- `+X` runs along the pitch's long axis. Its compass bearing is the venue's `orientationDeg`.
- `+Z` is 90° clockwise from `+X` seen from above. Right-handed and Y-up force this: with `+X`
  north, `+Z` is **east**. (An earlier version of this page said west, which is a mirror image.)
- All venue JSON is authored in this space. No per-venue transforms.

### 4.2 Bowl generation

A venue is a list of **tiers**. Each tier is described by:

| Field | Meaning | Typical value |
|---|---|---|
| `footprint` | Closed 2D polyline `[x, z][]` tracing the **front edge of row 0** | venue-specific |
| `rows` | Number of rows in the tier | 20–45 |
| `rowRun` | Horizontal depth per row (tread), metres | 0.80 – 0.90 |
| `rowRise` | Vertical gain per row (riser), metres | 0.35 (lower) – 0.60 (upper) |
| `baseY` | Height of row 0 tread above pitch level, metres | 1.0 – 25.0 |
| `seatWidth` | Metres per seat along the row | 0.48 – 0.52 |
| `eyeHeight` | Seated eye height above the tread | 1.20 |

**Generation algorithm:**

```
for each tier:
  for r in 0 .. rows-1:
    offsetPath = offsetPolylineOutward(footprint, r * rowRun)
    y          = baseY + (r * rowRise)


a seat at front-row position `arc`, row r:
  seatPos = the point on offsetPath directly behind the front row's point at `arc`
  eyePos  = (seatPos.x, y + eyeHeight, seatPos.z)
```

A block is a wedge, so positions are always measured along the **front** row and projected back.
Measuring `arc` along each row's own, longer path slides back rows sideways by tens of metres.

`offsetPolylineOutward` is a standard 2D polygon offset. For convex-ish stadium footprints a
naive per-segment normal offset with mitred joints is sufficient. For concave corners (some arena
footprints) use a proper offsetting routine — Clipper.js is the escape hatch if the naive version
produces self-intersections.

**Curved corners:** represent them in the footprint as short chained segments, not as arc
primitives. Keeps the offset routine simple and the whole file plain JSON.

### 4.3 Sightline metrics

Given an eye position `E` and a target `T` (pitch centre by default, stage centre for concert
config):

**Distance** — `d = ‖E − T‖`

**Depression angle** — how far down you're looking:
```
horizontal = √((Ex−Tx)² + (Ez−Tz)²)
θ_dep = atan2(Ey − Ty, horizontal)   → degrees
```
Rough interpretation bands (to validate, not assert): under ~15° reads as low and flat, 15–30° is
the comfortable range for following play, above ~35° starts feeling like looking down a well.

**Position** — where the seat is against the lines of the pitch, as a plain label: level with the
middle third is `halfway`, further along is `off halfway`, past the goal line is `corner`, or
`behind goal` when it is also within the width of the pitch.

**C-value** — the real venue-design sightline metric, and the differentiator no ticketing site
exposes. It measures how far your line of sight clears the head of the person in the row in front.

```
C = ( D × (N + R) ) / (D + T) − R

  D = horizontal distance from the eye IN FRONT to the point of focus (m).
      The point of focus is the NEAREST edge of the playing area, not its centre.
  N = riser height of your row (rowRise)
  T = row depth / tread (rowRun)
  R = height of the eye IN FRONT above the point of focus (m)
```

From your own eye, that is your distance minus `T` and your height minus `N`. Using your own eye for
`D` and `R` reads about 5% low, a mistake the December review caught.

Bands, from FIFA's stadium guidelines as reported in secondary sources (60 mm minimum, 90 mm
recommended, 120 mm optimum). We have not read the primary document:

- **C < 60 mm** poor: expect to lean around the head in front
- **60 to 90 mm** acceptable
- **90 to 120 mm** good
- **C ≥ 120 mm** excellent

Measured to the centre of the pitch instead, every seat in every venue scores as excellent, which
is how the first version hid the problem it was built to show. No band claims that you can see over
someone standing: 120 mm does not clear a person who stands up.

This single number is the strongest "why would I use this" hook in the product. It's a real
industry metric, it's computable from parameters we already need, and nobody shows it to buyers.

### 4.4 Rendering the seat view

- `PerspectiveCamera` at the computed eye position, `fov: 65`. Tune against real photos.
- Position locked, rotation only. Turning your head is stored relative to the target, so sliding
  through rows keeps whatever you were looking at.
- All stands are **one mesh**, a sloped strip per row with colours per vertex: one draw call.
  Hovering or colouring by sun repaints vertices without rebuilding anything.
- `frameloop="demand"`: a frame is drawn only when something changes. Idle costs nothing.
- The people one row down are drawn at real size, pitch markings follow the Laws of the Game, and a
  1.7 m figure stands at the target for scale.

### 4.5 Performance budget

| Metric | Budget |
|---|---|
| Time to interactive 3D, mid-range Android on 4G | < 2.5s |
| Sustained framerate during orbit | ≥ 30fps |
| Venue JSON payload | < 150KB gzipped |
| Total JS for the seat-view route | < 400KB gzipped |

Fallback: without WebGL, the same place shows the plan from above with your seat and sightline on
it, and blocks on the venue plan are ordinary links. Every figure still works.

The seat page needs 115 kB of script (gzipped) for its figures; 3D follows after. The 2.5 s target
on a real phone over 4G is still unmeasured because nothing is deployed.

---

## 5. The solar engine

### 5.1 Getting the sun's position

```ts
import SunCalc from 'suncalc';

const pos = SunCalc.getPosition(eventDateTime, venue.lat, venue.lon);
// pos.altitude — radians above horizon
// pos.azimuth  — radians, measured from SOUTH, increasing westward
```

Convert to a scene-space direction. This needs the venue's **true orientation**: the compass
bearing of the pitch's long axis (`venue.orientationDeg`, degrees clockwise from true north).
Getting this wrong rotates every shadow in the venue, so it must be sourced from satellite imagery
per venue and recorded with its source.

```ts
// Scene azimuth, corrected for how the venue sits relative to north
const sceneAzimuth = (SunCalc azimuth converted to compass bearing) - venue.orientationDeg;

// +X is the zero bearing and +Z is 90° clockwise, so cos goes with X and sin with Z.
sunDir = [
  cos(altitude) * cos(sceneAzimuth),
  sin(altitude),
  cos(altitude) * sin(sceneAzimuth)
];
```

### 5.2 Turning that into shade

A seat is out of direct sun when one of these holds (`isShaded` in the geometry package):

1. The sun is at or below the horizon.
2. The line from the seat to the sun crosses a roof, at the roof's height.
3. The sun is lower than the back edge of the stand on that side.

Each block is sampled at 9 points (front, middle and back row; both edges and the centre), every 30
minutes for 3 hours. That is plain arithmetic, so it runs in the browser as you type the date. An
event time always means the clock **at the venue**, whatever zone the phone is in.

### 5.3 Equatorial caveat worth being honest about

Bukit Jalil sits around 3°N. The sun passes close to overhead near midday, and altitude changes
fast near sunrise/sunset. Two consequences:

1. **Midday events:** shade is almost entirely a function of roof overhang depth, not which side
   of the bowl you're on. The east/west split people expect from European stadiums barely applies.
2. **Late-afternoon events:** the split appears sharply and briefly, then the sun is gone.

Also: a large share of Malaysian football kicks off after dark under floodlights, where sun/shade
is irrelevant. This feature may matter far less than the original idea sketch assumed. **Validate
the event-time distribution before investing in it** — see PRD § Open risks.

*Checked on 2026-12-30, small sample:* the four Bukit Jalil events we found listed start between
20:30 and 21:00, and sunset is 19:00 to 19:30 all year. For those, the honest answer is "the sun is
down", and the app says so.

Where it clearly does matter: daytime athletics, school sports carnivals, day-gate concerts, and
outdoor tournaments.

---

## 6. Obstruction data model (behaviour, not schema)

Schema lives in `DATA_MODEL.md`. The behaviour that matters here:

- A report is `(venue, block, row range, obstructionType, area of the view, optional note)`
- Reports are **not trusted individually**. A block's obstruction state is derived:
  - `0 reports` → `unknown` (say "no reports yet", never "clear view")
  - `1–2 reports` → `reported`
  - `3+ agreeing reports` → `confirmed`
  - Conflicting reports → `disputed`, shown honestly as such
- Every report passes a moderator before it counts. Only totals are public: never the note.
- No photos yet. Firebase Storage needs a paid plan, and photos would need the same review.
- Never display a contributor's identity publicly. Reports are anonymous to other users.

---

## 7. Venue authoring workflow

The hardest, least glamorous, most important part.

1. **Source dimensions.** Published venue specs, architectural press, official capacity breakdowns.
   Record every source URL in the venue JSON's `sources` array. If a figure can't be sourced,
   estimate it, mark `"confidence": "estimated"`, and say so in the UI.
2. **Measure orientation and footprint** from satellite imagery. Trace the bowl's inner edge.
3. **Derive tier parameters.** Row counts from seat map row labels where published; rise/run from
   building-code typicals where not.
4. **Validate.** `npm run validate-venues` checks: outlines are convex, every tier fits inside the
   mapped building (±1 m), the generated seat count is within ±10% of the published one, ids are
   unique, and capacity, coordinates and orientation have a source. It fails, not warns.
5. **Ground-truth.** Visit, sit in a known seat, photograph the view, compare against the render.
   Stadium Perak is a 20-minute drive from Seri Iskandar — this is the cheapest validation
   available. **Still not done.**

---

## 8. What could break this

| Assumption | If it's wrong |
|---|---|
| Venue tier dimensions are sourceable to useful accuracy | Everything downstream is wrong. **Test this first.** |
| Parametric bowls approximate real venues closely enough | Corners and irregular stands may need per-tier overrides; budget for an `overrides` block in the schema |
| Shade sampling is fast enough client-side | It is: see IMPROVEMENTS.md for the timing |
| People will contribute obstruction reports | Cold start stays cold; seed manually and treat crowdsourcing as upside, not a dependency |
