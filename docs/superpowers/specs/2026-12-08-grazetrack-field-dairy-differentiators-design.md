# GrazeTrack Field + Dairy Differentiators

## Intent

Make GrazeTrack more useful than a record-keeping dashboard at the moment a
farmer is deciding where to move stock. The first release serves both
mixed/beef and dairy farms: combine a clear next-move choice, a practical
temporary strip-fence layout, and a reviewable link between grazing and milk
records. A high-contrast glove-friendly field mode supports the whole workflow.
The sidebar should stay calm and predictable: opening one section closes the
others, and its buttons and menus share clear, field-usable states.

The competitive distinction is the connected, offline-capable workflow, not
the feature labels alone. AgriWebb markets integrated livestock/paddock
records and stocking insights. PastureMap markets offline use, move/rest
records, and pasture forecasting. MaiaGrazing could not be verified from its
public site in this research pass, so no product-specific claim is made. See
the [AgriWebb product site](https://www.agriwebb.com/) and
[PastureMap overview](https://grassrootscarbon.com/pasture-map/).

## Goals

- Help a farmer choose and log a paddock move with minimal field interaction.
- Preview a temporary daily break using locally stored paddock geometry and a
  farmer-entered area target.
- Let dairy users review a suggested camp link for a milk record rather than
  silently attributing yield.
- Improve outdoor legibility and gloved touch use without creating a second,
  denser dashboard.
- Make sidebar disclosures mutually exclusive and polish sidebar/menu control
  states without changing the app's wider navigation structure.
- Keep core calculations available with zero connectivity.

## Non-goals

- Estimating grazing days remaining or issuing residual-grass alerts without
  measured forage/residual data.
- Adding another independent season slider; the map already has an NDVI date
  timeline.
- Saving a temporary wire line as a permanent paddock boundary.
- Automatically asserting that a paddock caused a milk-yield change.
- Changing existing rest-target eligibility or recommendation semantics.

## Constraints

- `FieldGeometry` currently represents Polygon/MultiPolygon boundaries.
  `splitGeometry.ts` already calculates area-weighted polygon splits locally;
  the strip feature needs a temporary LineString-style overlay and a meter
  measurement, not a mutation of the field polygon.
- `getNextPaddockRecommendation` currently returns one choice. Add a separate
  top-candidates helper or equivalent without changing its existing contract.
- `GrazingEvent` has a herd label but no stable animal-group ID. `MilkRecord`
  already carries `groupId`, `fieldId`, and `date`; reliable event matching
  requires a stable group link for newly logged events. Old events without
  that link must remain eligible for manual milk entry, not be guessed from
  similar names.
- `localStore.ts` is the offline source of truth. `gt:dirty` schedules a
  background Supabase push after a debounce, and records are merged by ID and
  update/deletion timestamps. Persistent record changes must round-trip
  through local storage, backup import/export, and sync. Do not make screens
  wait for sync.
- Keep service-worker caching behavior unchanged. Remote basemap/NDVI content
  must remain optional; locally stored geometry and grazing data remain useful
  without tiles.

## Approaches

1. **Field-first pair — not selected.** Deliver the top-three move workflow
   and strip planner, with field mode as a usability baseline. This is the
   smallest broad release, but postpones the dairy-specific differentiator.
2. **Field + dairy loop — selected.** Deliver the field-first pair and add
   dairy-only, confirm-before-save milk attribution. This better serves both
   target segments, at the cost of stable group linkage and more compatibility
   tests.
3. **Prediction-led dashboard — rejected.** Lead with grazing-days-remaining,
   residual alerts, and a new season scrubber. Current records have no forage
   measurements for trustworthy countdowns, and a second map timeline would
   compete with the existing NDVI timeline.

## Selected experience

### Next paddock and move logging

Show one primary recommendation with a short reason, then two alternatives
behind a disclosure. Do not present three equal cards. Rank using existing
local field/event data and the current eligibility semantics. Each option
opens grazing capture with the paddock preselected. Preserve an explicit
review-and-save step. Use a preselected group only when it is unambiguous; if
multiple groups are possible, require an explicit group choice rather than
claiming a universal two-tap flow.

### Daily strip / poly-wire preview

The farmer selects a paddock and enters target break area in hectares. Generate
an editable temporary line on the map, display its estimated length in meters,
and ask the farmer to confirm water access. The first version does not claim
to validate trough reach spatially because the farm model has no water-point
assets. Treat the line and water confirmation as a temporary planning view,
not a saved boundary or a new synced record.

### Milk-to-paddock suggestion

On the Milk screen, suggest a camp only when a recent grazing event has an
unambiguous match to the selected animal group. Show the group, paddock, and
grazing date; the farmer confirms or changes the camp before saving. No match,
an old event without a group ID, or multiple plausible events keeps the
existing manual selection. Because milk records contain a date but no time,
use a date-only lookback of up to two calendar days before the milk-record date.
If more than one grazing event qualifies, do not choose one automatically.
This is a record association for review, not a causal yield claim.

### High-contrast glove mode

Provide a simple field-mode preference for stronger contrast, larger type, and
at least 48px primary touch targets. Keep status meaning in text/icons as well
as color, preserve visible keyboard focus, and avoid changing the information
architecture. Keep the preference device-local unless a later requirement
calls for cross-device sync.

### Sidebar disclosures and menu controls

The current sidebar uses independent native `<details>` sections for Map tools
and layers, Paddocks, Selected paddock, and Farm and data. Make the top-level
sections an exclusive accordion: opening one closes any other open section.
When a paddock is selected, Selected paddock may open automatically and close
the previously open section. If that closes the section containing keyboard
focus, move focus to the Selected paddock summary; otherwise, do not steal
focus. Preserve native disclosure semantics and keyboard operation; do not
replace summaries with custom clickable containers. At mobile widths, desktop
collapsed state must not hide the close action for an open mobile sidebar.
Polish button appearance and active, hover, and focus states only within the
sidebar/menu surfaces. Do not redesign unrelated app-wide buttons.

## Accessibility and clutter guardrails

- One primary recommendation; alternatives stay available but visually
  secondary.
- Field mode must not rely on color alone and must preserve keyboard operation.
- New map controls need visible focus and thumb-sized targets without covering
  the selected-paddock panel or map status.
- Sidebar disclosures and menu actions need visible focus, sentence-case
  labels, and clear open/closed/selected states; the open state is not conveyed
  by color alone.
- Milk suggestions must use plain language and an explicit confirmation.
- Empty, ambiguous, and offline states explain what the farmer can still do.

## Visual direction

Keep the existing self-hosted Inter and pasture identity; make field mode a
more legible operating state, not a second branded app.

| Token | Proposed value | Use |
|---|---|---|
| Pasture ink | `#173F2D` | High-contrast text and primary action in light mode |
| Paper | `#F5F2E8` | Quiet light surface |
| Deep soil | `#121B15` | Dark field surface |
| Leaf | `#B5D9BD` | Dark-mode primary-action surface |
| Fence ochre | `#E5A33B` | Temporary-line center stroke and dark-mode focus accent, never small text |
| Chalk | `#FFFFFF` | Text on pasture ink and map-line halo |

Use Inter at 16px or larger for field instructions, with 18px or larger action
labels and strong weight rather than condensed type. Keep page content and
decision text left-aligned. The line itself is the memorable element: a thick
ochre dashed fence stroke composed of an 8px Pasture ink casing, 5px Chalk
keyline, and 3px Fence ochre center, all sharing the same dash pattern. At
least one casing edge must remain at 3:1 contrast on light, dark, and mixed
map areas; verify this against actual basemap styles before shipping. Give the
line an opaque, theme-appropriate label with its length and “Temporary wire”:
Pasture ink text on Paper in light mode, and Chalk text on Deep soil in dark
mode, both with at least 4.5:1 contrast. Status must also use words or symbols,
not color alone.
Use Pasture ink for light-mode focus, ochre for dark-mode focus, and specify a
3:1 contrast against adjacent surfaces. In dark mode, put Deep soil text on a
Leaf primary action; use Chalk on a Pasture ink action in light mode.

```text
┌ Next move ─────────────────────────┐
│ North 4                            │
│ Rest target met · 3 days ago       │
│ [Log move]            [2 options ▾]│
└───────────────────────────────────┘

┌ Strip break · North 4 ─────────────┐
│ Target break area   [ 0.8 ha ]     │
│                                    │
│        map with editable           │
│        dashed wire · 42 m          │
│                                    │
│ [ ] Water access checked           │
│ [Adjust line]                      │
└───────────────────────────────────┘
```

Keep the first card visually singular and compact. The strip controls belong
in the map workflow, not on Today. Every interactive control in the map
workflow — including map zoom, tool/view toggles, area input, line adjustment,
water confirmation, and save/cancel/close actions — needs a 48 by 48 CSS-pixel
target, visible focus, and reduced-motion-safe previews. Where a map gesture
has no target, retain an equivalent operable control or list alternative.

## Verification expectations

- Unit tests cover top-three ordering, no/active/planned history, and preservation
  of existing single-recommendation semantics.
- Geometry tests cover irregular polygons, requested break area, line placement,
  meter length, invalid inputs, and zero writes to permanent field geometry.
- Milk tests cover same-day and two-calendar-day boundaries, ambiguous matches,
  old events without group IDs, user override, and local save while offline.
- Export/import and sync tests preserve the optional grazing group ID and
  maintain compatibility with older records.
- Field-mode checks cover light/dark/high-contrast contrast, keyboard focus,
  reduced motion, and touch target size.
- Sidebar checks open every disclosure by pointer and keyboard, verify only one
  remains open, confirm selected-paddock auto-open behavior without leaving
  focus inside a closed disclosure, and ensure an open mobile sidebar always
  has an operable close action regardless of desktop collapsed state.
- Browser checks cover narrow phones and desktop layouts, both themes, and
  map-tile failure with local geometry still available.
