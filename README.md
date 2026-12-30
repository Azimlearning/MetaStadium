<div align="center">

<img src="Docs/brand/kit/png/readme-logo.png" width="300" alt="MetaStadium">

# MetaStadium

**See the view from a seat before you buy the ticket.**<br>
Pick a block and row at a Malaysian venue and get the view, the sightline over the head in front, and the sun, with every estimate marked as one.

<p>
  <a href="https://metastadium.vercel.app"><img src="https://img.shields.io/badge/Live-metastadium.vercel.app-E6EAEF?style=for-the-badge" alt="Live at metastadium.vercel.app"></a>
  <img src="https://img.shields.io/badge/Venues-3-4FD1C5?style=for-the-badge" alt="3 venues">
  <img src="https://img.shields.io/badge/Tests-117_passing-2ea44f?style=for-the-badge" alt="117 tests passing">
  <img src="https://img.shields.io/badge/Status-not_checked_against_a_real_seat_yet-E8873A?style=for-the-badge" alt="Status: not checked against a real seat yet">
</p>

<sub>built with</sub>

<p>
  <img src="https://img.shields.io/badge/Next.js_14-000000?style=flat&logo=nextdotjs&logoColor=white" alt="Next.js 14">
  <img src="https://img.shields.io/badge/React_18-20232a?style=flat&logo=react&logoColor=61dafb" alt="React 18">
  <img src="https://img.shields.io/badge/TypeScript-3178c6?style=flat&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Three.js-000000?style=flat&logo=threedotjs&logoColor=white" alt="Three.js">
  <img src="https://img.shields.io/badge/Tailwind_CSS_3-06b6d4?style=flat&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 3">
  <img src="https://img.shields.io/badge/Firebase-optional-DD2C00?style=flat&logo=firebase&logoColor=white" alt="Firebase, optional">
  <img src="https://img.shields.io/badge/Vitest-6e9f18?style=flat&logo=vitest&logoColor=white" alt="Vitest">
</p>

</div>

---

A flat seat map tells you the price of a zone. It does not tell you how far away you are, whether the
head in front is in your way, or that one side of the stadium sits in the sun until 7 pm.
MetaStadium works those out from the shape of the stands. One rule it never breaks: it does not
present a guess as a measurement. Estimates carry a `~`, and a block nobody has reported on says
"No reports yet", never that the view is fine.

<p align="center">
  <img src="Docs/readme/seat.jpg" width="820" alt="The view from Blok 112, row 20 at TM Stadium Nasional, with distance, viewing angle, position and C-value beside it">
</p>

> Independent project. Not affiliated with any venue, club or ticket seller. It does not sell tickets, collect prices or show which seats are left.

## Run it locally

Requirements: Node 20 or newer. No keys or accounts.

```bash
cd MetaStadium
npm install
npm run dev      # http://localhost:3000
```

## What it does

| | |
|---|---|
| **Seat view** | Stand in any block and row, look around, and slide through the rows. Look at the pitch, a goal or a concert stage. |
| **The figures** | Distance, viewing angle, position and C-value: how far your view passes above the eyes in front. All plain text, so they work without 3D. |
| **Sun and shade** | Give a date and start time and see which blocks are in the sun, every half hour. |
| **Compare** | Two seats side by side, the better figure in green. The link remembers both. |
| **Group finder** | Blocks where your group fits in one row, under a roof, in the shade or near a gate. |
| **Your plan** | Save seats and your event in this browser. It counts down and compares them for you. |
| **Reports** | "There was a pillar." Signed-in visitors report, a moderator checks, the block shows the total. |

Venues: **TM Stadium Nasional** (Bukit Jalil), **Unifi Arena** (formerly Axiata Arena) and **Stadium Perak**, Ipoh.

## Screens

<table>
  <tr>
    <td width="50%"><img src="Docs/readme/venue.jpg" alt="The stadium in 3D, blocks coloured by sun and shade"><br><sub>Sun and shade across the bowl</sub></td>
    <td width="50%"><img src="Docs/readme/compare.jpg" alt="Two seats compared side by side"><br><sub>Compare two seats</sub></td>
  </tr>
  <tr>
    <td><img src="Docs/readme/group.jpg" alt="Group finder with matching blocks lit on the plan"><br><sub>Find seats for a group</sub></td>
    <td><img src="Docs/readme/home.jpg" alt="Start page with three venues and a saved plan"><br><sub>Start page with a saved plan</sub></td>
  </tr>
</table>

## How it works

<p align="center">
  <img src="Docs/readme/architecture.png" width="520" alt="Venue files feed the geometry package, which feeds the app; only reports use Firebase">
</p>

<details>
<summary>Diagram source (Mermaid)</summary>

```mermaid
flowchart TB
    json["Venue files<br/>numbers with sources"]
    subgraph browser["In the visitor's browser"]
        geo["Geometry package<br/>seats, sightlines, sun"]
        text["Figures and plan<br/>plain text and SVG"]
        scene["3D view<br/>loaded after"]
        plan[("Saved plan<br/>this browser only")]
    end
    subgraph fb["Firebase, optional"]
        rules["Rules"]
        reports[("Reports and totals")]
    end
    json --> geo --> text
    geo --> scene
    text --- plan
    text -- "report, moderate" --> rules --> reports
```

</details>

A venue is one small JSON file: a few ovals, row counts and roof outlines, each with its source. The
geometry package turns that into every seat position, with no dependencies and hand-checked tests.
The site is plain files; there is no server. More in [ARCHITECTURE.md](Docs/ARCHITECTURE.md).

## Honest limits

- **Nobody has compared a drawing with a photo from a known seat yet.** Until then this is a good estimate, not a verified view. Levels and roofs were checked by eye against public photos of TM Stadium Nasional and Stadium Perak.
- Mapped or published: building outlines, pitch direction, roof outlines, total seats, and block numbers at the two Kuala Lumpur venues.
- Estimated: how steep and how high each level is, how many rows it has, and where each block starts.
- Stadium Perak's block names are ours. We found no public seat map that numbers them.
- Pillars, railings, nets and screens are not in the drawing. That is what reports are for.
- Most events we found at Bukit Jalil start after sunset, so sun and shade matters for day events only.

Every venue page lists its own sources and guesses.

## Tests

Run from `MetaStadium/`.

| What | Command | Last run |
|---|---|---|
| Geometry and app logic | `npm test` | 110 pass |
| Venue files against their sources | `npm run validate-venues` | 3 of 3 pass |
| Types | `npm run typecheck` | clean |
| Database rules (needs Java 11+ and the Firebase CLI) | `npm run test:rules` | 7 pass |

## Turning on reports

The live site has this on. In your own copy, the app is complete without it, except that the report
form is hidden.

1. Create a Firebase project. Turn on Firestore and Google sign-in, and add your site's address under Authentication, Settings, Authorized domains. The free plan is enough.
2. Copy `frontend/.env.local.example` to `frontend/.env.local` and fill in the four values.
3. Publish the rules and index: `firebase deploy --only firestore --project <your project>`.
4. Sign in on `/moderate`. It shows your user id. In the Firebase console, add an empty document with that id to a `moderators` collection.

## Deployment

Live at [metastadium.vercel.app](https://metastadium.vercel.app). A push to `main` publishes it.

Any static host works: `npm run build` writes the site to `frontend/out`. For your own copy on Vercel,
import the repository and set the root directory to `MetaStadium/frontend`; headers are in `vercel.json`.

## Repository layout

```text
Docs/                         product, architecture, data model, design, roadmap, improvements
MetaStadium/
  data/venues/                one JSON file per venue: numbers and their sources
  packages/geometry/          seat positions, sightlines, sun and shade. No dependencies
  frontend/                   the site (Next.js)
  firebase/                   database rules and their tests
  scripts/validate-venue.ts   checks a venue file against its published figures
CHECKLIST.md  CHANGELOG.md  LOG.md
```

| Doc | What's in it |
|---|---|
| [PRD](Docs/PRD.md) | What this is, who it is for, what it will not do |
| [Architecture](Docs/ARCHITECTURE.md) | Geometry, sightline and sun calculations |
| [Data model](Docs/DATA_MODEL.md) | Venue file format and report storage |
| [Design](Docs/DESIGN.md) | Visual rules and copy |
| [Improvements](Docs/IMPROVEMENTS.md) | The December 2026 rebuild: what was wrong, what changed, what is left |

## Credits

Building, pitch, roof and gate outlines © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
Fonts: Space Grotesk, Inter and JetBrains Mono, SIL Open Font License.

## Author

| | |
|---|---|
| Fakhrul Azim | [github.com/Azimlearning](https://github.com/Azimlearning) · [portfolio](https://portfolio-fakhrul-azim.vercel.app) |
