# GrazeTrack field-first audit design

## Intent

Help a farmer using a phone outdoors quickly answer “Which paddock should I
consider next?” and “What has the herd grazed?” The home view should guide the
next action without treating a rest-day target as proof of forage readiness or
turning the app into a reporting dashboard.

## Goals

- Put a clear, explainable next-paddock recommendation and a fast grazing-log
  action on the daily path.
- Use one readiness calculation in Today and the Rotation Planner.
- Make local-save and cloud-sync state visible without implying that local save
  means cloud sync succeeded.
- Remove friction and ambiguity from list-to-boundary-edit, grazing capture,
  and automatic split preview.
- Keep core field workflows legible, touch-friendly, and operable without
  pointer-only map gestures.

## Non-goals

- Add a full rotation calendar, new analytics/reporting surfaces, or a pasture
  growth/forage prediction model.
- Replace React/Vite, Leaflet, Supabase, or the current local-first storage
  path in this phase.
- Change authentication, ownership, local/cloud schemas, stable IDs, or backup
  compatibility.
- Promise offline basemap imagery or change tile-provider caching rights.
- Claim WCAG conformance based on static review alone.

## Anti-goals

- Do not label a paddock agronomically “ready” solely because a rest target has
  elapsed; say “rest target met” or “consider next.”
- Do not silently use future dates for a newly recorded grazing move.
- Do not compare raw head/ha with `maxAUperHa` until its units and animal-unit
  conversion are confirmed.
- Do not report a successful cloud sync when only the local write succeeded.
- Do not add passive charts, recurring alerts, or extra steps that slow down a
  field recording.

## Approaches considered

1. **Field-first daily flow — selected.** Make Today the entry point, show one
   transparent candidate and the basis for it, and put the grazing action and
   saved/sync state in easy reach. Keep the map central to spatial work, but
   make it a supporting route from the daily decision rather than a prerequisite.
   This best matches the two urgent field questions.
2. **Targeted repairs.** Keep the existing information architecture and fix
   recommendation disagreement, boundary-edit routing, split-preview
   ambiguity, and sync visibility. This is lower risk but leaves the daily
   decision and move log fragmented.
3. **Map-first.** Keep the map as the default and improve map/edit/split
   interactions first. This best serves boundary work but leaves readiness and
   “what was grazed?” slower to reach.

## Current implementation and constraints

The app renders from account-scoped `localStorage`; Supabase synchronization is
debounced by 2.5 seconds and reacts to online, focus, visibility, auth, and
dirty-state events. Sync errors are represented in the existing status model,
but the status is inside the collapsed Sidebar’s “Farm & data” disclosure.
The PWA precaches the app shell; remote OSM/Esri basemap tiles are not bulk
cached. Existing local-first records and exports must remain compatible.

The source audit found that Today and the Rotation Planner calculate candidate
paddocks differently, boundary editing from list mode calls a map ref while
the map is hidden, the grazing form’s end date defaults seven days ahead, and
split “Size (ha)” values act as weights rather than guaranteed resulting
areas. The stocking warning compares animal count per hectare with a field
named `maxAUperHa`; the correct livestock-unit semantics remain unresolved.

The existing redesign blueprint and Phase 1 plan are uncommitted workspace
files. This document supplements them and must not replace or discard them.
Reconcile overlaps when planning; preserve their unrelated changes.

## Proposed experience

### Today and readiness

Use the existing Today/Dashboard surface as the starting point. Show one
candidate with its last-grazed date, configured rest target, and whether that
target is met. Distinguish no paddocks, no grazing history, waiting, and
candidate states. Exclude active or future-planned events as candidates. Use
the latest completed event by end date, then start date, and calculate rest
from its end date, falling back to its start date if needed. If one or more
paddocks have met their recorded rest target, suggest the most overdue one,
breaking ties by paddock name. Otherwise show the paddock with the fewest days
remaining, again breaking ties by paddock name; paddocks without history are
not candidates. Today and Rotation Planner must use the same domain helper and
tie-breaking rules. Selecting a candidate opens its paddock context; the
visible action starts grazing capture with that paddock selected.

```text
┌ Farm                                  Saved here · Sync pending ┐
│ Consider next: North 3                                      │
│ Last grazed 18 days ago · 16-day rest target met            │
│ [Log grazing]                                                │
│ Recent moves · paddocks waiting                              │
└ Today · Paddocks · Plan · Milk · More                        ┘
```

Do not imply that the recommendation is a forage measurement. Keep unrelated
analytics out of this screen; milk logging remains available through the
existing destination/action.

### Grazing capture

Carry the selected/recommended paddock into the form. Preselect a saved group
only when exactly one group exists; when several exist, make group choice
explicit. A newly started entry must not silently default
its end date into the future. Keep required fields, validation, and local-save
confirmation clear. “Saved on this device” and cloud sync status are separate
states.

### Paddock and boundary editing

Map and list selection must share the same paddock detail/context. Invoking
boundary edit from list mode must take the farmer to a visible map editor with
the intended paddock selected, rather than calling an editor on a hidden map.
Provide both directional vertex-nudge controls and precise coordinate fields
for defining and editing boundaries, with clear focus and completion/cancel
states. Use a one-metre adjustment for each directional nudge.

### Automatic splitting

Keep the common path focused on split count and preview. Treat orientation and
advanced tuning as secondary controls. Preserve the existing relative-weight
behavior, but label it as “Relative size” rather than hectares; show each
resulting area from the generated geometry before committing. Keep names and
per-paddock rest overrides optional until needed, and make invalid geometry or
area results visible before save.

### Stocking display

Show measured density as head/ha only when area and count are valid. Do not
compare it with `maxAUperHa`, imply an AU conversion, or show an over-limit
warning until the field’s unit and livestock conversion rules are confirmed.
Keep existing stored/exported fields unchanged in this phase.

### Offline and sync feedback

Expose a concise persistent status for local save and cloud sync, with distinct
saved-here, pending, synced, and needs-attention states. Make retry available
when the existing sync path reports an error, and reflect reconnect progress
without requiring the farmer to open Settings. Preserve app-shell caching and
be explicit that basemap imagery and fresh forecasts may be unavailable
offline.

This phase adds visible status and a user-triggered retry action; it does not
claim a durable outbox or guarantee pending writes survive browser termination.
IndexedDB plus a durable outbox, migration, conflict handling, and
restart/reconnect guarantees remain a separate offline-resilience phase.

## Field design and accessibility constraints

- Treat the UI as a field instrument: strong readable paddock names, quiet
  supporting data, one clear action color, and no repeated equal-weight card
  grid.
- Keep primary targets at least 44 by 44 CSS pixels, with strong daylight
  contrast and no color-only status.
- Preserve visible keyboard focus and reduced-motion behavior. Provide
  keyboard alternatives for map operations, label controls and errors, and
  announce meaningful save/sync changes without announcing rapid progress.
- Verify mobile reflow and light/dark states; do not claim WCAG 2.2 AA until
  runtime keyboard, browser, and assistive-technology checks are performed.

## Acceptance criteria

- Today and Rotation Planner agree on candidate and waiting states for the
  same farm data, including no history and active/future events.
- A farmer can open the suggested paddock’s grazing form without reselecting
  its paddock; a new entry does not silently end in the future.
- From list mode, boundary edit opens a visible map/editor state for the
  requested paddock; a keyboard user can edit vertices with directional nudge
  controls or coordinate fields without pointer drawing.
- Split preview presents actual resulting areas and accurately describes any
  size/weight input before save.
- Local-save and cloud-sync outcomes are visually and textually distinct;
  pending/error is visible outside the collapsed farm disclosure.
- Stocking UI does not compare head/ha against `maxAUperHa` while units remain
  undefined.
- No extra dashboard/report surface is introduced; mobile daily actions remain
  reachable without horizontal page scrolling.

## Decisions left to implementation

- Reuse existing components and status mechanisms where sound; keep the
  implementation dependency-free unless an identified test gap warrants a
  separately approved addition.
- Choose exact component placement and wording consistent with the existing
  navigation and approved visual tokens.
- Preserve all unrelated dirty worktree changes. Use focused tests for the
  shared recommendation logic and split calculation, plus existing build and
  lint checks. Complete manual mobile, keyboard, offline/reconnect, and
  screen-reader checks when the app can be run.

## Approval gate

This is a design proposal only. No product implementation or dependency change
may start until the user approves this document. After approval, write a
separate implementation plan before editing product code.
