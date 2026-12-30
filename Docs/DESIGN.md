# Design — MetaStadium

**Status:** v0.2, matches the app
**Last updated:** 2026-12-30

---

## 1. The design problem

Someone is mid-checkout on a ticketing site. They have a second tab open with a seat map they
don't understand. They come here, they need a verdict, they go back and buy.

That's the whole job. Not engagement, not exploration, not a beautiful 3D experience. **A verdict,
fast, on a phone.**

Two consequences that shape everything:

1. **The metrics panel outranks the 3D scene.** The scene is what makes people believe the
   metrics. But if the WebGL context fails, the product must still fully work.
2. **Nothing gates the answer.** No sign-up wall, no interstitial. Deep link straight to
   `/venues/bukit-jalil/112?row=20` and the answer is there. The one exception, added 2026-12-30:
   three skippable welcome slides on a first visit to the **start page** only. The tour is behind a
   "Tour" button everywhere else.

---

## 2. Visual direction

**Reference feel:** a technical instrument. Aviation seat maps, surveying tools, architectural
section drawings. Not a ticketing site, not a travel app, not a sports fan product.

The reason: the value proposition is *precision the ticketing sites don't give you*. If it looks
like another consumer ticketing app, it reads as another opinion. If it looks like a measuring
instrument, the numbers carry weight.

### Palette

Dark by default. A dark UI makes a 3D bowl render read as the focal point, and the product is
mostly used in the evening, before or around events.

| Token | Value | Use |
|---|---|---|
| `--bg` | `#0B0D10` | Page background |
| `--surface` | `#14181D` | Cards, panels |
| `--surface-raised` | `#1C2228` | Modals, elevated |
| `--border` | `#2A323B` | Hairlines, dividers |
| `--border-strong` | `#66727F` | Edges of buttons and fields. `--border` is too faint for these (§ 5 asks for 3:1) |
| `--text` | `#E6EAEF` | Primary text |
| `--text-dim` | `#8A97A5` | Labels, secondary |
| `--accent` | `#4FD1C5` | Interactive, selected seat, focus rings |
| `--sun` | `#F6C453` | Sunlit blocks in heatmap |
| `--shade` | `#3E5C76` | Shaded blocks in heatmap |
| `--warn` | `#E8873A` | Reported obstruction |
| `--alert` | `#DC5B4A` | Confirmed obstruction, severe |
| `--good` | `#5FBF7F` | Good C-value, clear metrics |

Rule: `--sun` and `--shade` are reserved for the shade heatmap. Never reuse them as generic UI
accents, or the heatmap loses its read.

### Typography

- **Display / headings:** a geometric sans with real character. `Space Grotesk` fits the technical
  register without being cold.
- **Body / UI:** `Inter`.
- **All numerics:** a monospace with tabular figures — `JetBrains Mono`. Every metric, distance,
  angle, and C-value renders monospaced. This is the single strongest signal that the numbers are
  computed rather than editorial.

```css
--font-display: 'Space Grotesk', system-ui, sans-serif;
--font-body: 'Inter', system-ui, sans-serif;
--font-mono: 'JetBrains Mono', ui-monospace, monospace;
```

### Spacing and shape

- 4px base scale. `4 / 8 / 12 / 16 / 24 / 32 / 48 / 64`.
- Border radius: `4px` on small elements, `8px` on cards. Nothing more rounded — soft corners
  pull it toward consumer-app territory.
- Hairline borders over drop shadows. Instruments have edges, not elevation.

### What this design is not

- No gradient meshes, no glassmorphism, no glow.
- No stock stadium photography. Renders only, or real user-submitted seat photos.
- No club crests, sponsor logos, or venue map artwork. IP risk, and it dates the product.
- No illustration. Every visual on this site is either data or a render of data.

---

## 3. Screens

### 3.1 Venue index — `/`

Three venue cards. Each shows the bowl from above, the venue name, its former name, city and
capacity. Under them, "Getting started": four steps (open a block, slide to your row, save two
seats, add your event) that turn into "Your plan" with a countdown. That is the reason to return.

Above them, one line of copy explaining what this is. One line, not a hero section.

### 3.2 Venue overview — `/venues/[venueId]`

**Layout, mobile:** vertical stack. **Desktop:** 3D viewport left (60%), controls right (40%).

- **3D bowl,** orbitable, viewed from outside. Blocks are tappable surfaces.
- **Mode switcher** — pill group, three states:
  - `Blocks` — blocks coloured by tier/category
  - `Sun & shade` — blocks coloured `--sun` → `--shade` by exposure, timeline scrubber appears
  - `Obstructions` — blocks coloured by report status, `--warn` / `--alert`
- **Event setup** (collapsed by default) — date, start time, duration. Only expands the shade mode.
- **Block list** — searchable, so someone with "Blok B4" printed on their ticket finds it by typing,
  not by hunting on a 3D model.

### 3.3 Seat view — `/venues/[venueId]/[blockId]` — the core screen

**Above the fold on a phone, in order:**

1. **The view.** 3D render from the seat, roughly 45% of viewport height. Rotation only, position
   locked. A subtle horizon crosshair and a 1.7m human figure at pitchside for scale.
2. **Row selector.** Horizontal slider, `Row 1 → Row N`. Moving it moves the camera live. This is
   the interaction that sells the product — watching the view rise as you drag through rows.
3. **The verdict strip.** Four metrics, monospace, one line each, no chrome:
   ```
   DISTANCE          62 m
   VIEWING ANGLE     22° down
   POSITION          Off halfway, west side
   C-VALUE           94 mm good
   ```
4. **Flags row.** Only shown when true. Covered / uncovered. Sun exposure, if an event time is set.
   Obstruction status, if any reports exist.

**Below the fold:**

5. Sun and shade for this seat, every half hour of the event
6. Obstruction reports: type and count only
7. Nearest mapped gate and station in straight-line metres. Always: "Go in by the gate printed on
   your ticket." No walking or carpark times until somebody measures them
8. `Compare with another block` and `Report an obstruction` actions
9. **Confidence footer** — plain text stating which venue figures are estimated and which are
   sourced, with links. Not hidden in a tooltip.

### 3.4 Compare — `/venues/[venueId]/compare?a=B4&b=C2`

Two seat views side by side (stacked on mobile), with a metrics diff table underneath. Better
values in `--good`, worse in `--text-dim`. Maximum two blocks — three columns on a phone is
unreadable and the decision is almost always binary anyway.

### 3.5 Report an obstruction

Four steps, one screen each, with a progress dots row:

1. Which row were you in?
2. What was in the way? (pillar, railing, screen, camera platform, safety net, standing crowd, something else)
3. Tap where it was: a 3 × 3 grid over the rendered view, so it also works by keyboard and without 3D
4. A note (optional) → submit. Photos wait on a paid Firebase plan

Confirmation copy is explicit: *"Thanks. This goes to review before it appears publicly, usually
within a day."* Don't imply instant publication.

### 3.6 Group finder — `/venues/[venueId]/group`

Form → results. Party size and toggles: under the roof, out of the sun, near a gate. One plan
lights up the blocks that fit, with a ranked list under it. No price field: we hold no prices.

---

## 4. Interaction rules

| Rule | Why |
|---|---|
| Camera position locked in seat view, rotation only | Flying out of the seat destroys the premise |
| Row slider updates the camera live, not on release | The live movement *is* the demo |
| Every computed number shows its unit inline | These are measurements, not scores |
| Estimated figures carry a small `~` prefix and a dotted underline | Honesty about approximation, per PRD principle 2 |
| Never say "clear view" | We can only say "no obstruction reports". Absence of evidence is not evidence. |
| Shade heatmap requires an event date + time | Without a time it's meaningless; prompt rather than defaulting to noon |
| Loading state is the bowl from above, not a spinner | It is useful while 3D loads, and is the fallback without WebGL |
| Full functionality without WebGL | Metrics panel is the product; 3D is the persuasion |

---

## 5. Accessibility

- All metrics available as text, independent of the 3D canvas. A screen reader user gets the full
  answer from the verdict strip.
- Sun/shade and obstruction states never rely on colour alone — always paired with a text label or
  icon. Colour-blind users are a meaningful share of a sports audience.
- Row slider is keyboard operable with arrow keys, and announces the row and updated distance.
- Target contrast: 4.5:1 on body text, 3:1 on large text and UI borders, against `--bg`.
- Respect `prefers-reduced-motion` — disable camera transitions and orbit inertia.

---

## 6. Copy tone

Plain, factual, slightly clipped. Like a spec sheet that happens to be readable.

- Good: `"62m from pitch centre. 22° down. Behind the north goal."`
- Bad: `"You'll enjoy a fantastic elevated view of all the action!"`

Malay venue and block names stay in Malay — `Blok B4`, `Kategori 2`, `Pintu 3`. That's what's
printed on the ticket, and matching the ticket is the entire point. Interface chrome stays English
for v1; a full BM localisation is a Phase 4 question.
