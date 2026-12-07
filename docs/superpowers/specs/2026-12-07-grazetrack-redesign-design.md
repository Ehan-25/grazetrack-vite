# GrazeTrack redesign blueprint

## Intent

Help farmers make faster, better-informed grazing and dairy decisions: see
where grazing has happened, give paddocks effective recovery time, understand
how milk output varies across paddocks and seasons, and keep reliable records
even when mobile service disappears.

The selected organizing idea is a **daily decision home**. It connects a
transparent next-action recommendation to paddock records, the map, weather,
milk observations, and a short rotation plan. It does not replace the map or
turn the product into an opaque agronomy predictor.

## Users, constraints, and operating assumptions

- Primary user: a farmer or farm worker making grazing and milk-recording
  decisions on a phone in the field. Dairy and mixed farms are central to the
  first design; other livestock farms retain useful grazing tools without
  needing milk features.
- The essential offline jobs are recording grazing moves and milk production.
  Existing saved farm records must remain inspectable; fresh forecasts and
  uncached map tiles may be unavailable.
- Keep one farm per authenticated account and no team roles in this redesign;
  that preserves the current farm-profile and ownership model. Multi-farm and
  shared-worker permissions can be considered separately.
- A milk record defaults to one daily total for a herd/group and its primary
  paddock. If several paddocks were used and the farmer cannot confidently
  attribute production, retain the total for herd-level reporting, mark it
  multi-paddock/unattributed, and exclude it from per-paddock ranking. Do not
  invent exposure percentages or require per-milking logging in the first
  release. Only add weighted allocations after field validation.
- Keep the current React/Vite, Leaflet, Supabase Auth/Postgres, PWA, and local-
  first direction. Evolve the current `Field`/paddock, event, group, milk, and
  farm data rather than replacing the application wholesale. Migrate existing
  local and cloud data without loss.
- The repository already has uncommitted changes in UI, local storage, auth,
  theme, and types. Those changes are not part of this proposal and must be
  preserved.

## Current-state audit

The app renders from local storage and schedules Supabase synchronization in
the background; data changes are broadcast through custom browser events.
Records currently cover paddock geometry, area and rest target; grazing dates,
herd, animal type/count and notes; animal groups; daily milk litres, animals
milked, group and one paddock; and farm profile/preferences. A PWA shell is
present, but public basemap tiles are deliberately not bulk-cached.

The live desktop and mobile audit used Playwright with synthetic local-only
records, not a real account or farm data. The real sign-in screen is a polished
split composition on desktop and a narrow single-column form on mobile. In the
authenticated workspace, a large satellite map dominates; the desktop sidebar
and top tab bar expose overlapping navigation. On a 390px mobile viewport the
navigation wraps into two rows. The map is usable but a boundary near the
viewport edge can be clipped. The “Add” action opens a quick grazing form, but
the no-group case requires manual animal type/count/herd/date entry; one create-
group action rendered as an unstyled browser control in the tested flow.

The dashboard offers six KPIs, field statuses, and a weather card, while recent
events and stocking rates are hidden by default. Weather is shown separately
from rotation decisions. Rotation ranks paddocks using a fixed rest-day target
and gives a recommended paddock, but does not create a move plan or explain
forage uncertainty. Milk records are available, but a one-paddock-per-record
shape cannot honestly represent exposure across multiple paddocks. Analytics
and reports exist but do not yet create a reliable, season-aware milk-to-
paddock comparison.

## Goals, non-goals, and anti-goals

**Goals**

- Make “what needs attention today?” the fastest path into the app.
- Connect recommendation → paddock context → action/log → later review.
- Make grazing and milk capture quick, reliable, and explicit about sync state.
- Compare paddock milk observations across seasons with sample counts and
  visible attribution quality.
- Use weather as dated context and, only when defensible, as an explained
  planning signal.
- Treat WCAG 2.2 AA, outdoor readability, keyboard use, and large touch targets
  as design constraints, not a later polish pass.

**Non-goals for the initial redesign**

- An automated pasture-growth, feed-quality, milk-causality, or profitability
  prediction engine.
- Replacing the backend, map provider, or Supabase authentication wholesale.
- Unlicensed offline downloading of third-party map tiles.
- Adding finance, health, inventory, breeding, or supply-chain modules.
- Making every chart or map overlay a first-class navigation destination.

**Anti-goals**

- Never call a paddock agronomically “ready” just because a configured rest-day
  count has elapsed; describe that as a rest target met unless a farmer confirms
  forage conditions.
- Never rank paddocks as milk causes when milk exposure is ambiguous or the
  sample is too small.
- Never show a success state for an unsaved entry or hide a sync failure.
- Never encode grazing status by color alone or make field logging depend on a
  fresh map tile, forecast, or network response.

## Approaches considered

1. **Map-first operations:** Keep the map as home and make each paddock a hub
   for grazing, recovery, weather, and milk history. Lowest disruption and
   strongest for field navigation; whole-farm patterns and seasonal milk
   comparisons remain secondary.
2. **Daily decision home — selected:** Lead with what needs attention today,
   an explained next-paddock suggestion, relevant weather freshness, and fast
   grazing/milk actions; keep map, paddock, plan, and insights one tap away.
   Best balance of quicker decisions and field work without hiding the map.
3. **Rotation planning board:** Center a time-based paddock/herd schedule with
   forecast recovery. Powerful for planning ahead but requires more complete
   data and validated forecasting, increasing scope and the risk of false
   precision.

## Information architecture

Use one consistent primary navigation, not a desktop sidebar plus duplicate
tabs:

- **Today:** farm conditions, one explained “consider next” suggestion, urgent
  exceptions, and the two primary actions: **Log grazing** and **Log milk**.
- **Paddocks:** map/list switch, search and status filters, selected paddock
  detail, geometry editing, history, rest target, and milk observations.
- **Plan:** near-term moves by herd/group and paddock, initially a clear
  readiness/availability list; later a lightweight, editable rotation schedule.
- **Milk:** daily capture, herd/group totals, attribution status, and seasonal
  comparisons by paddock.
- **Patterns:** grazing history, recovery, stocking exposure, season trends,
  and printable/exportable reports.
- **Farm menu/settings:** farm profile, livestock groups, preferences, backup,
  account and sync details. Keep setup/administration out of the daily nav.

On mobile, keep **Today, Paddocks, Plan, and Milk** in the primary navigation;
put **Patterns** and farm administration under **More**. This preserves quick
access to daily work without forcing five long labels into a narrow bottom bar.

The paddock is the shared record context, not a disconnected map feature.
Selecting it from Today, Plan, Milk, or Patterns opens the same detail view:
**Overview · Grazing · Recovery · Milk**. The map and list show the same status
and open that detail. On mobile, details use a bottom sheet; on desktop, a
stable side panel beside the map.

```text
Desktop
┌Farm / Today / Paddocks / Plan / Milk / Patterns────────────Sync status┐
│ Today: next move + why         │ Weather and freshness                │
│ Log grazing   Log milk         │ Paddocks needing attention            │
│ Recent moves / milk signal     │ Map or paddock detail on drill-in      │
└────────────────────────────────────────────────────────────────────────┘

Mobile
┌Farm name                         Saved here / Synced┐
│ Consider Ridge · rest target met · why              │
│ [Log grazing] [Log milk]                            │
│ Weather freshness · recovery list · milk signal     │
└Today────Paddocks────Plan────Milk────Patterns────────┘
```

## High-impact workflows and capabilities

### Daily decision loop

The Today page answers “what should I check or do next?” with one ranked
suggestion and its basis: last grazing date, recorded rest target, herd fit,
planned moves, and forecast freshness where available. It must distinguish
**target met** from **forage verified**. A farmer can accept the suggestion,
open its paddock, choose another, or record that conditions make it unsuitable.
The map is a supporting spatial view, not a prerequisite.

### Paddock recovery and rotation

Show time since last grazing, target window, overlapping/planned events, and
the event history. Rank “consider next” candidates by transparent rules, but
do not fabricate grass growth or readiness. Phase in editable plans with herd,
move date, expected grazing duration, and clear conflicts. A completed plan
becomes a grazing event; a skipped plan captures a reason. Keep planned and
actual events visibly distinct.

### Field logging

Make the selected paddock and active herd defaults explicit and editable.
The common path records paddock, herd/group, animal count, start/end or move
date, and optional note; selecting a saved herd pre-fills its count and type.
Support “move off paddock” as a one-action follow-up to an active event. Do not
silently assume a future event or change historical records.

### Milk capture and seasonal interpretation

Capture a daily group total quickly, with optional per-milking timing. Record
animals milked and the paddock exposure for the relevant feed window. Provide
a one-paddock quick path and a multi-paddock option with explicit known shares;
unallocated multi-paddock totals remain in herd totals but are not attributed
to a single paddock. Compare litres per animal per day and seasonal trends,
showing date range, record count, number milked, and missing/ambiguous exposure.
Do not present small or confounded samples as a definitive “best paddock.”

### Weather and evidence

Show location, provider/source, forecast range, observation time, and stale or
unavailable state together. Keep archived weather context if the provider and
license allow it. Initially weather informs human judgment, not rest readiness.
Any later weather-aware ranking must state the factor and threshold used, allow
farm-specific configuration, and fall back safely when stale or offline.

### Offline reliability

Prioritize Local-first capture of grazing and milk, immediate local
confirmation, and clear **Saved on this device · waiting to sync** / **Synced**
/ **Needs attention** states. Preserve locally entered times and user/account
scope; retry idempotently after reconnect and surface conflicts rather than
discarding or success-shaping them. Append-only event and milk records use
stable IDs to prevent duplicate sync. If the same record is edited differently
on two devices, retain both versions until the farmer resolves the conflict;
deletes use tombstones. Keep recent records, paddock boundaries, and last-known
weather available offline with age labels. Do not promise fresh map imagery or
forecast offline.

The existing local-storage adapter is a useful baseline, but persistent
IndexedDB records plus a durable outbox are the preferred reliability target
before adding more offline features. Before migration, create a recoverable
backup and show a record-count reconciliation preview. Use existing stable IDs
and timestamps; never infer that two similar-looking records are duplicates.
Retain JSON backup/restore, and do not remove unsynced records on sign-out or
account switch without a clear, recoverable warning.

Reuse the current weather source first. Confirm its licensing, location
coverage, freshness, and retention terms before persisting historical weather
or adding another provider. If historical storage is not permitted, retain
only the compliant current forecast and its freshness metadata.

## Data and architecture direction

Keep React/Vite and Supabase. Introduce a typed domain/repository boundary so
screens do not independently derive business rules from local-storage arrays.
Use one local record store and subscription mechanism for paddocks, events,
herds, milk observations, plans, weather snapshots, and sync state. Keep sync
as a separate service with a durable outbox, stable IDs, versions/timestamps,
per-record merge/conflict policy, and observable errors. Preserve existing
Supabase ownership/RLS and export compatibility while adding fields through
backward-compatible migration/normalization.

Core records to evolve:

- **Paddock:** existing geometry, measured area, type, notes, rest target,
  identifiers, and audit timestamps; present as “paddock” in user language.
- **Grazing event:** paddock, herd/group, animal class/count, actual start/end,
  notes, planned-vs-actual state, and timestamps.
- **Milk observation:** herd/group, daily period, litres, animals milked,
  primary paddock or multi-paddock/unattributed state, notes, timestamp.
- **Weather snapshot:** farm location, provider, valid/observed times, values,
  and freshness; never overwrite a fresh forecast with an older one.
- **Plan/move:** intended paddock, herd, dates/duration, basis, status, and
  outcome/skip reason.

Correct unit semantics before decision features: the current model contains
`maxAUperHa`, while parts of the UI calculate animal count / hectares and label
it as head/ha. Do not compare raw head count to an animal-unit threshold. Add
explicit, farm-configurable livestock-unit definitions only with reliable
weights/conversions; otherwise report head/ha and label it as such.

## Visual system and mobile field UX

**Direction: field instrument, not generic farm SaaS.** Let paddock status and
legible field names do the visual work. Use quiet surfaces, a strong map, a
single unmistakable action color, and structured recovery indicators. Avoid
repeated identical cards, ornamental gradients, tiny uppercase labels, and
status conveyed only by red/green.

- Core palette: **Spruce ink `#18382E`**, **Canopy `#286247`**, **Survey
  lime `#D8E96A`**, **Rain slate `#3E7180`**, **Mist `#F1F4EF`**, **Dry-soil
  amber `#A85D22`**. Reserve a high-contrast red for urgent errors, not routine
  recovery. Pair status hues with text, icons/patterns, and shape.
- Type: one locally bundled, highly legible humanist sans (proposed Atkinson
  Hyperlegible) for labels, forms, and body; tabular numerals for hectares,
  dates, counts, and litres. Keep headings sentence case; no microtype for
  critical field data.
- Layout: left-align text, keep labels next to the values they explain, use
  generous whitespace around actions, and reserve compact dense tables for
  Patterns/Reports. Dashboard information should form a purposeful sequence,
  not a grid of six equal-weight cards.
- Mobile: 44×44 CSS-pixel minimum touch targets; thumb-zone **Log grazing**
  and **Log milk** actions; selected-paddock context carried into forms; avoid
  keyboard-covering fields; never make horizontal scrolling the only way to
  discover a primary destination. Keep status text and sync state visible in
  bright sun; support zoom/text enlargement, keyboard focus, reduced motion,
  screen readers, and WCAG 2.2 AA contrast/reflow.

## Phased delivery and gates

### Phase 1 — Coherent daily decision loop

Make Today the entry point; consolidate desktop navigation into Today,
Paddocks, Plan, Milk, and Patterns; unify map/list selection and paddock
detail; expose explanations and freshness for current recommendations; make
recent events and key grazing status visible; add quick actions and
selected-paddock capture defaults; correct animal-unit/head-per-hectare
semantics; establish the visual tokens and responsive navigation. Deliver
this as one vertical slice at a time: navigation and shared paddock context
first, then the capture flows and their visible saved state. Do not pull
seasonal analytics or a full rotation calendar into this phase.

**Gate:** a farmer can reach a paddock from map or list, understand why it is
suggested (and what is not known), log a move and find it in its history; all
four mobile destinations and primary actions work at 390px without clipped
navigation or horizontal page scrolling; no WCAG 2.2 AA blocker is introduced.

### Phase 2 — Dependable offline capture

Move durable records to IndexedDB if validated against the existing sync/data
volume; add an outbox and explicit per-record sync feedback; make grazing and
milk entry available offline; preserve pending changes through restart,
reconnect, account switch, and conflict; show cached boundaries and record
freshness; test import/export and migration from existing local storage.

**Gate:** disconnecting after load still permits grazing and milk capture,
closing/reopening retains entries and pending state, reconnect syncs each
record once, conflicts are visible, and no unsigned or other-account data is
shown.

### Phase 3 — Season-aware grazing and milk patterns

Add season/date filters, milk per-animal-per-day comparisons, sample size and
exposure quality; overlay weather context on historical periods where data is
available; improve recovery targets with farm-configured seasons only after
farmers validate the inputs. Add practical stocking-duration calculations
with explicit animal units and grazing days.

**Gate:** every comparison is traceable to records, dates, units, and
attribution; ambiguous milk is excluded from paddock ranking but remains in
herd totals; sample limitations and weather gaps are visible.

### Phase 4 — Editable plans and evidence-based guidance

Add a lightweight rotation calendar by herd/paddock with planned versus actual
moves, conflict checks, completion/skip reasons, and transparent weather
context. Evaluate any growth or forage-readiness model with farm data and
domain review before enabling it; keep it advisory and allow the farmer to
override it. Extend PDF/CSV reports from the same trusted calculations.

**Gate:** a planned move can be edited, completed or skipped without losing
history; every recommendation has a visible basis and safe fallback; forecast
or model failure never blocks record capture or overrides a farmer’s decision.

## Main risks and decisions left to implementation

- Milk-to-paddock attribution can be confounded by multiple paddocks, ration,
  herd composition, season, health, and lactation stage. Start with transparent
  exposure labels and descriptive comparisons, not causal rankings.
- Weather or rest-day heuristics may be mistaken for agronomic truth. Clearly
  separate recorded facts, configurable targets, external forecasts, and
  advisory suggestions; obtain producer/domain validation before growth
  modelling.
- Local-first sync, account isolation, and old backups need explicit migration
  and conflict tests. Keep current data/export paths until parity is proven.
- Weather/map provider licensing, offline map rights, and expected weather
  retention require confirmation during implementation; never cache tiles
  beyond provider terms.
- Implementation should preserve the current dirty worktree, use the existing
  project patterns where sound, and complete a WCAG 2.2 AA review before
  changing user-facing JSX/CSS. No implementation starts until this blueprint
  is approved.

## Review refinements

The requested multi-agent council was replaced with a single-pass,
five-perspective critique to avoid launching several local Ollama/Qwen
processes on the available 8 GB RAM machine. This is not an independent
multi-agent verdict. The pass retained the selected daily-decision-home
approach and made two scope/UX refinements: mobile keeps four daily
destinations visible and moves Patterns to More; Phase 1 is delivered in
vertical slices and explicitly excludes seasonal analytics and the full
rotation calendar. Existing cautions on milk attribution, weather evidence,
offline conflict handling, migration, and WCAG conformance remain gates.

This RAM limit applies to the design/review workflow, not to the app's
deployment target. Continue with one reviewer or bounded task at a time; do
not start multiple local model processes, dev servers, builds, or full test
suites concurrently. The existing uncommitted application changes remain
out of scope and must be preserved. Product implementation remains blocked
until the user approves this blueprint.
