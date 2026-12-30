# Project Checklist: MetaStadium

Phases follow `Docs/ROADMAP.md`. Updated 2026-12-30. What changed in December and how it was
checked: `Docs/IMPROVEMENTS.md`. The August version of this list is summarised in `LOG.md`.

**Where it stands:** live at https://metastadium.vercel.app and passing its checks there. Nobody has
compared a drawing with a photo from a known seat.

## Waiting for Azim

- [ ] **Sit in a known seat at Stadium Perak and compare a photo with the drawing.** Most valuable next step
- [x] Carry on despite JTicketing: yes, decided 2026-12-30
- [x] Logo: B, "Your block". Kit in `Docs/brand/kit`
- [x] Code on GitHub, public: https://github.com/Azimlearning/MetaStadium
- [x] Site on Vercel. A push to `main` publishes it
- [x] Reports on: Firebase project `metastadium-my`, database in Singapore, Google sign-in
- [ ] **Sign in once at https://metastadium.vercel.app/moderate, then add yourself as a moderator.** Until then
      nobody can approve reports
- [ ] Major upgrades: Next 16, Firebase 13, Vitest 5

## Phase 0: venue data
- [x] Capacity, coordinates, outlines, pitch direction, roof outlines and gates: sourced for all three
- [x] Names updated for the March 2026 renaming
- [x] Block numbers from current seat maps for both Kuala Lumpur venues
- [ ] Row counts, stand heights and steepness: **no public source, estimated.** Rows are chosen so the totals fit
- [x] Levels and roofs checked by eye against public photos: TM Stadium Nasional matches; Stadium Perak was missing its east roof, now added as an estimate
- [ ] Stadium Perak's real block names: not found. Ours are descriptions
- [ ] **Exit check: rows within 3 of the truth. Not met, cannot be checked without a visit**
- [x] Exit check: seats within 10% of published capacity (+0.3%, +4.1%, -1.2%)

## Phase 1: geometry
- [x] Seats, sightlines, C-value, sun direction and shade, with no dependencies
- [x] 60 tests with worked values
- [x] `npm run validate-venues` passes for all three

## Phase 2: seat view
- [x] Venue page, seat page, rows, targets, block search
- [x] `~` on every estimate; works without 3D and without JavaScript
- [x] Nothing drawn while idle; 115 kB of JavaScript before a seat page is usable
- [x] Online
- [ ] Loads in under 2.5 s on a phone over 4G: text in about 1.3 s, 3D in 3.4 to 3.8 s on a simulated slow phone
      without a graphics chip. Needs a real phone to settle
- [ ] **Photo check at Stadium Perak**

## Phase 3: sun and shade
- [x] Sun direction checked against a separate NOAA formula, within 0.04 degrees
- [x] Coloured bowl with a time slider, and a timeline for each seat
- [x] Event times: small sample only. Four listed Bukit Jalil events all start after sunset
- [ ] Shadows compared with a real photo at a known time

## Phase 4: obstruction reports
- [x] Four-step form, Google sign-in, moderation page, public totals
- [x] Rules: five a day per person, final decisions, one vote per person. 7 rule tests
- [x] Whole flow run against local emulators
- [x] Real Firebase project
- [ ] First moderator added
- [ ] First 10 real reports
- [ ] Photos: need Firebase's paid plan, so left out

## Phase 5: launch
- [x] Group finder and compare
- [x] Getting started steps, saved plan with a countdown, guided tour
- [ ] Walking and car park times: never found, so not shown
- [ ] 10 people try it before a real ticket purchase
- [ ] Public launch

## Later: inside a ticket seller's checkout
Azim's long-term goal, `Docs/PRD.md` § 8. Not started: it waits for the photo check, real users and one
seller who asks.
