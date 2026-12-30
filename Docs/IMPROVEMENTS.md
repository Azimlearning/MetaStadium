# Improvements, December 2026

What was wrong with the August build, what changed, and what is left. Written 2026-12-30.

## Summary

The August build ran, but its main answers were wrong: the sun came from the wrong side, almost every
seat scored "clears standing", and the seat view showed no stadium. The geometry was rebuilt from
mapped outlines, the screens were rebuilt on top of it, and the tests that had locked in wrong
behaviour were replaced.

**Still true: nobody has compared a drawing with a photo from the real seat.** The sums are checked.
The buildings are not.

| | Before | After |
|---|---|---|
| Unit tests | 26, some confirming bugs | 110 |
| Database rule tests | none | 7 |
| Blocks at TM Stadium Nasional | 21, old numbering | 102, current numbering |
| Seats modelled against published capacity | not comparable, a sample of blocks | +0.3%, +4.1%, -1.2% (row counts are chosen to fit this) |
| Frames drawn in 3 s with nobody touching the venue page | 98 | 0 |
| Busy time in those 3 s, venue page | 105 ms | 2 ms |
| JavaScript before a seat page is usable | 313 kB | 115 kB |
| All JavaScript, once the 3D view has loaded (uncompressed) | 1,116 kB | 1,240 kB |
| Server needed | yes | no, plain files |

The last two size rows go in opposite directions on purpose: the text and figures arrive much sooner,
but the total grew, because there is more in the app.

## Before and after

![Venue page before and after](improvements/venue.jpg)
![Seat page before and after](improvements/seat.jpg)
![Compare page before and after](improvements/compare.jpg)
![Start page before and after](improvements/home.jpg)

<details>
<summary>Seat page on a phone</summary>

![Seat page on a phone, before and after](improvements/seat-phone.jpg)

</details>

## Bugs found in the August build

### Wrong answers

| Bug | Effect |
|---|---|
| East and north swapped in the sun calculation, and a test expected it | Sun and shade on the wrong stands |
| Event time read in the server's time zone | 8 hours out on a server running in UTC |
| C-value measured to the middle of the pitch | Nearly every seat scored "clears standing" |
| Rows were stretched instead of offset | Back-row seats tens of metres sideways from their block |
| 3D blocks turned 90 degrees; no stands in the seat view; heads in the wrong place | The picture did not show the view |
| Roof shapes wrong, and stands never shaded each other | Shade wrong even with the right sun |
| Stands larger than the mapped building | Distances too long |
| Invented gates, price categories and block names | Shown as fact |
| Only 21 of 102 blocks, with outdated numbers | Most ticket holders could not find their block |

### Broken features

| Bug | Effect |
|---|---|
| The report form always failed | No report could ever be sent |
| "Near a gate" filter did nothing | Same results either way |
| Venue files read from the working folder | Would have failed once hosted |
| No picker on Compare, and notes to developers on screen | Compare only worked from a hand-made link |
| Reduced motion switched off looking around; touch drag fought scrolling | Unusable for some people |
| No error handling, menu, 404 page or favicon; `~` missing on some estimates | Dead ends, and guesses shown as facts |

An independent review of the rebuilt app then found 14 more, all fixed. The worst: typing a year digit
by digit in the date box crashed the page, and kept crashing it after a reload.

## Does every function work?

Checked in a real browser against the final build, at desktop and phone width.

| Function | Works | How it was checked |
|---|---|---|
| Three venue pages, tap or search for a block | yes | Clicked the bowl, searched "112", "sec301" and nonsense |
| Seat view: look around, change row, change target | yes | Mouse and arrow keys; figures, picture and link all follow |
| Figures without 3D, and without JavaScript | yes | Browser with 3D off, then JavaScript off |
| Sun and shade | yes | Sun direction within 0.04 degrees of a separate NOAA formula; same answer with the clock set to New York |
| Compare | yes | Saved pair opens, pickers change the link, target is kept |
| Group finder | yes | Each filter changes the results |
| Plan and getting started steps | yes | All four steps, survives a reload, recovers from damaged data |
| Welcome and guided tour, 6 chapters | yes | Clicked through to the end on both sizes |
| Report, moderate, publish, daily limit | yes, locally | Full run against Firebase's local emulators. Never run on a real project |
| Hosted site | not deployed | The same files served locally pass every check |

## What changed, by theme

- **Geometry** ([packages/geometry](../MetaStadium/packages/geometry/src/)): true parallel rows, sightlines measured to the near touchline, stands and roofs that shade each other, each with a worked example in its test.
- **Venue data** ([data/venues](../MetaStadium/data/venues/)): outlines, pitch direction and gates from OpenStreetMap; 2026 venue names; every estimate marked.
- **Screens** ([frontend](../MetaStadium/frontend/)): all rebuilt, with 3D loaded after the text and drawn only when something moves.
- **A reason to come back**: a four-step getting started list that turns into a saved plan with a countdown.
- **Reports** ([firebase](../MetaStadium/firebase/)): four-step form, moderation page, five a day per person, one vote per person.
- **Hosting**: static files, with security headers ready for Vercel.

## Not done

| What | Why |
|---|---|
| Photo check at Stadium Perak | Needs a person in a seat. Still the most valuable next step |
| Row counts, stand heights and steepness | No public source found. Marked as estimates |
| Deployment, code repository, Firebase project | Each publishes something or opens an account, so they wait for a yes |
| Final logo | Three options in [brand/options](brand/options/) |
| Next 16, Firebase 13, Vitest 5 | Major upgrades. They clear the remaining `npm audit` warnings but need their own round of testing |
| Seat numbers within a row | The view is from the middle of the block |
| Embedding in a ticket seller's checkout | New long-term goal, see [PRD § 8](PRD.md#8-long-term-direction-inside-the-ticket-sellers-checkout) |
