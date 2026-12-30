# PRD — MetaStadium

**Status:** Draft v0.1
**Owner:** Azim
**Last updated:** 2026-12-30

> **Decided 2026-12-30: carry on.** A stop condition in § 6 was met, "someone else already ships this for
> Malaysian venues": [JTicketing](https://www.jticketing.com/guides/tm-national-stadium-3d-seat-view)
> publishes free 3D seat views for TM Stadium Nasional and
> [Unifi Arena](https://www.jticketing.com/guides/unifi-arena-3d-seat-view), aimed at concerts. Photo-based
> sites cover both too. What they do not show, as far as we could see: football sightlines, C-values, sun and
> shade, what is estimated, or Stadium Perak.
> Azim chose to continue and build a better version on exactly those points.

---

## 1. Problem

Malaysian ticket buyers make a spatial decision using non-spatial information.

Every major local ticketing flow (Ticket2u, official FAM/venue portals, resale groups) presents a
2D coloured seat map with category labels. Nothing in that interface tells you what you will
actually see, or what you will actually endure, from the seat you're paying for.

Four failure modes, in rough order of how much money they waste:

1. **Distance surprise.** A "Kategori 1" seat in a 87k-capacity bowl can still be 120m from the
   halfway line. Category price correlates with zone, not with sightline quality.
2. **Obstruction.** Older Malaysian stands have genuine structural pillars and roof supports.
   These are never marked on the official map.
3. **Sun exposure.** Daytime events (athletics meets, sports carnivals, afternoon-gate concerts)
   have one side of the bowl in full equatorial sun and the other in deep shade. Same price.
4. **Egress.** Which gate you exit from determines whether you're home in 30 minutes or 90.

### Evidence to gather before committing further
This section is currently reasoned-from-first-principles, not validated. Before Phase 2, collect:
- 30+ responses from Malaysian event-goers on which of the four problems they'd pay attention to
- Screenshots of 5 real Malaysian ticketing flows, to confirm none already solve this
- Photos of actual obstructed views at Stadium Perak / Bukit Jalil to prove the pillar problem is real

> The `SurveySim` idea in the pipeline is explicitly *not* a substitute here. Use it to iterate on
> question wording, then run the real survey.

---

## 2. Users

### Primary — "The one-big-match buyer"
Buys 1–4 tickets a year for something that matters (Malaysia vs Vietnam, a Coldplay-tier concert,
a cup final). High price sensitivity per ticket, high regret cost. Will spend 10 minutes
researching a RM180 decision. **This is the user we design for.**

### Secondary — "The group organiser"
Booking for 4–10 people. Cares less about the perfect seat, more about *seats together* + fair
price + everyone can find the entrance. Drives the group-finder feature.

### Tertiary — "The season regular"
Attends 10+ matches. Already knows the venue by feel. Low need for the 3D view, high value as a
**contributor** of obstruction reports and photo evidence. Design the contribution flow for them,
not the primary user.

### Later, not a user of v1: ticket sellers
Azim's long-term goal (2026-12-30) is for sellers such as Live Nation or Ticketmaster to show this
inside their own checkout. See § 8. v1 stays a consumer tool, because a seller will ask for proof that
the views are right, and v1 is how we get it.

---

## 3. Product principles

1. **Answer the question in under 15 seconds.** Someone lands on a block page mid-checkout on
   another tab. They need the verdict fast. The 3D scene is the payoff, not the gate.
2. **Approximate but honest.** The geometry is parametric and therefore approximate. Every
   numeric output carries a stated confidence. Never present a modelled figure as measured truth.
3. **Data is the moat, not the renderer.** The Three.js scene is a few days of work. Accurate
   venue parameters and real obstruction reports take months. Invest accordingly.
4. **Mobile-first.** People check this on a phone, standing up, with one hand, on 4G. The 3D
   scene must degrade gracefully to a pre-rendered still if WebGL is slow or unavailable.
5. **No scraping without a legal answer.** See § Non-Goals.

---

## 4. Scope — MVP (v1.0)

### 4.1 Venue coverage
Exactly three venues. Not four, not "and more coming".

| Venue | Location | Type | Why it's in the MVP |
|---|---|---|---|
| TM Stadium Nasional (Stadium Nasional Bukit Jalil until March 2026) | Kuala Lumpur | Open bowl, multi-tier | Biggest audience, most events |
| Unifi Arena (Axiata Arena until March 2026) | Kuala Lumpur | Indoor arena | Tests the indoor/stage-config code path |
| Stadium Perak | Ipoh | Open bowl, older build | Home venue, and the best pillar-obstruction test case |

> All venue specifications (capacity, tier counts, dimensions, coordinates) must be sourced and
> cited during Phase 1. Do not build on remembered figures.

### 4.2 Core flows

**Flow A — Explore a venue**
Land on venue page → 2D orbit-view seat map → tap a block → 3D seat view + metrics panel.

**Flow B — Compare two blocks**
From a block page, "compare" → side-by-side 3D stills + metrics diff table. Max 2 blocks.

**Flow C — Sun & shade check**
Set event date + start time → bowl heatmap shades every block by sun exposure at 30-minute
intervals across the event window → scrub timeline.

**Flow D — Report an obstruction**
From a block page → "Report something in the way" → row, type, tap where on the view, optional note
→ submit for moderation. Photos are left out until Firebase Storage's paid plan is decided.

**Flow E — Group finder**
Set party size + filters (shaded / covered / near gate) → ranked blocks where that many fit in one
row. No price filter (see § 5) and no live availability.

### 4.3 Metrics shown per block

| Metric | Unit | Source |
|---|---|---|
| Distance to target | metres | Computed — geometry |
| Depression angle | degrees | Computed — geometry |
| Horizontal offset | degrees + label ("behind goal", "corner", "halfway") | Computed |
| C-value | mm | Computed — see ARCHITECTURE § 4.3 |
| Under cover? | boolean | Venue data |
| Sun exposure at event time | % of event duration in direct sun | Computed — solar engine |
| Obstruction reports | "No reports yet" / reported / confirmed + count | Crowdsourced |
| Nearest mapped gate and station | straight-line metres | Venue data (OpenStreetMap) |

---

## 5. Non-goals for v1.0

Each of these is a deliberate cut, with a reason.

| Cut | Reason |
|---|---|
| **Live price comparison / scraping** | Ticketing platform ToS almost certainly prohibits automated collection, and resale listings are volatile and often scam-adjacent. Shipping a scraper into a public consumer product is a legal and reputational risk with no fallback. Revisit only via official API or partnership. |
| **Actually buying tickets** | Payments, refunds, fraud, and a whole compliance surface. Deep-link out to the official seller instead. |
| **Photoreal rendering** | Diminishing returns. A clean low-poly view with correct geometry answers the question; a photoreal one just costs weeks. |
| **User accounts for browsing** | Anonymous browse, auth only for submitting reports. Reduces friction on the primary flow. |
| **More than three venues** | Adding venues is the easy, tempting work. It is not the risky work. Prove the model on three first. |
| **Native mobile app** | PWA-quality responsive web covers it. |
| **Concert stage configurations beyond one generic centre/end-stage** | Every tour has a custom rig. Model two canonical layouts and label them as approximations. |

---

## 6. Success criteria

### Phase 1 (technical proof)
- One venue fully modelled from JSON, seat positions generated, no hand-placed geometry
- 3D view loads and is interactive in under 2.5s on a mid-range Android over 4G
- Computed distance from at least 5 known seats is within ±5m of a real measurement or a
  verifiable published figure

### Phase 2 (product proof)
- 3 venues live
- 20+ genuine obstruction reports submitted by real users
- 10 people who used it before a real ticket purchase say it changed or confirmed their choice

### What would tell me to stop
- Fewer than 3 of 10 surveyed buyers say any of the four problems matter to them
- Venue parameters cannot be sourced accurately enough to hit the ±5m target
- Someone else already ships this for Malaysian venues and does it well

---

## 7. Open risks

| Risk | Severity | Mitigation |
|---|---|---|
| Accurate venue dimensions are not publicly available | **High** | Phase 1 spike: try to source Bukit Jalil tier specs. If it fails, the whole approach needs rethinking, so test this first. |
| Sun/shade is low-value because most Malaysian football is played at night under floodlights | **Medium** | Confirm event-time distribution early. May demote sun/shade below obstruction in priority. **Small check, 2026-12-30:** four listed Bukit Jalil events all start 20:30 to 21:00, after sunset. |
| Cold-start on crowdsourced obstruction data | **Medium** | Seed manually with own photos from Stadium Perak. Ask friends and student groups for reports. |
| Venue seat maps and logos are IP | **Medium** | Never reproduce official seat map artwork. Generate all geometry independently. Use plain text names, no crests or logos. |
| Scope creep into a ticketing product | **Medium** | The non-goals table is binding. Anything that touches money is out. |
| Time: a side project of 4 to 6 hours a week | **High** | See ROADMAP for the deliberately small phase sizing. |

---

## 8. Long-term direction: inside the ticket seller's checkout

**Goal, set by Azim on 2026-12-30:** a seller such as Live Nation or Ticketmaster can use this so
customers see their view while they are buying, for concerts, matches and other events.

**Status: direction only. Nothing here is built or scheduled.**

### Who already does this

- **Ticketmaster has its own.** Virtual Venue launched in 2017 with
  [110 North American venues](https://www.engadget.com/2017/05/11/ticketmaster-shows-view-any-seat/), modelled from
  CAD documents, site surveys and photos. In June 2025 it reached its
  [first arena outside North America](https://news.pollstar.com/2025/06/25/co-op-live-manchester-launches-ticketmasters-virtual-venue/),
  Co-op Live in Manchester.
- **[3D Digital Venue](https://3ddigitalvenue.com/venue-mapping-solutions/)** sells 2D maps, 3D maps and
  360-degree seat views to teams, venues and ticketing platforms.

So the idea is proven, and Ticketmaster is the hardest first customer. We have not checked whether
either one covers the three venues here. The better opening is probably a seller or venue in Malaysia
that has no seat preview. What we could offer that those pages do not mention: sun and shade, the
sightline over the head in front, and saying what is estimated.

### What already fits

- Any seat is one link: `/venues/bukit-jalil/112?row=20&at=stage`. A seller could link to it today.
- It is plain files with no server, no account and no cost per visitor.
- A venue is a data file, so adding one is research, not 3D modelling.

### What a seller would need that is missing

| Gap | Why it matters |
|---|---|
| **Views proven against real photos** | A seller showing a wrong view gets refund claims. This blocks everything else |
| Measurements from the venue (drawings or a survey) | Row counts and heights are estimates today |
| Exact seat, not only block and row | Checkout sells seat 14, not a row |
| Their seat ids matched to our blocks and rows | Otherwise it cannot follow what the customer clicks |
| The real stage for each show | Every tour differs; v1 has generic stages |
| A version that sits inside their page | The hosting settings refuse this today, on purpose, until there is a partner to allow |
| An agreement covering accuracy, venue names and maps | Rule 4 in `CLAUDE.md` still applies: no official artwork without permission |

### Order

1. Pass the Stadium Perak photo check.
2. Get real buyers using the free site, and record whether it changed what they bought.
3. Show one local venue or seller a working link. Build the embedded version only once one of them asks.

Buying, payments and prices stay out (§ 5): the seller does that part.
