# GrazeTrack Daily Decision and Capture Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Today and the Rotation Planner agree on the next paddock to consider, then let a farmer log grazing with the right paddock context and honest units.

**Architecture:** Put readiness and head-per-hectare rules in pure, tested helpers. Have Today and Rotation Planner consume the same recommendation result, and pass the selected paddock into the existing local-first grazing form.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, existing local storage and components; no new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-07-grazetrack-field-first-audit-design.md`

## Global Constraints

- Keep React/Vite, Leaflet, Supabase, the current data model, local storage keys, stable IDs, and backup compatibility.
- Call a met rest target “rest target met” or “consider next”; do not claim forage has been verified.
- Do not compare raw head/ha with `maxAUperHa` until its units and conversion are confirmed.
- Show local save separately from cloud-sync status.
- Preserve unrelated uncommitted changes and integrate with the existing Phase 1 work rather than replacing it.
- Keep primary targets at least 44 by 44 CSS pixels, with visible focus and status conveyed by text as well as color.
- Run test, build, and lint commands serially on this workspace.

## Review Focus

- No paddocks or no history: show a truthful empty state, not a fabricated recommendation; cover in Task 1 tests.
- Active or future-dated grazing: exclude it from completed candidates; cover in Task 1 tests.
- Equal overdue/remaining values: return a deterministic paddock-name tie break; cover in Task 1 tests.
- Zero, negative, or non-finite area/count: show density as unavailable; cover in Task 1 tests.
- One versus multiple saved groups and a newly opened capture form: only preselect an unambiguous group and never silently default a future end date; verify in Task 3.

---

### Task 1: Correct shared readiness and density rules

**Files:**
- Modify: `src/lib/phase1Rules.ts`
- Modify: `src/lib/phase1Rules.test.ts`
- Use: `src/lib/types.ts` (`Field`, `GrazingEvent`)

**Interfaces:**
- Produces `getNextPaddockRecommendation(fields: Field[], events: GrazingEvent[], today: string): NextPaddockRecommendation`.
- `NextPaddockRecommendation` is a discriminated union: `consider` carries `field`, `lastGrazedDate`, and `daysPastTarget`; `waiting` carries `field`, `lastGrazedDate`, and `daysUntilTarget`; `empty` carries `reason: 'no-fields' | 'no-history' | 'all-active-or-planned'`.
- Produces `headPerHa(animalCount: number, areaHa: number): number | null`.

- [ ] **Step 1: Add failing readiness regression tests**

  Update the active/future cases so an older completed event does not make a
  paddock with a newer active/planned event eligible. Add a case where an
  empty end date falls back to the recorded start date. Keep the existing
  no-paddocks, no-history, overdue/waiting, and unit tests that still match
  the spec.

- [ ] **Step 2: Run the focused tests and verify the readiness regressions fail**

  Run: `npm test -- src/lib/phase1Rules.test.ts`
  Expected: FAIL because the helper currently considers older completed
  events despite a newer active/planned event and does not fall back from an
  empty end date.

- [ ] **Step 3: Fix latest-event eligibility and end-date fallback**

  Use the latest event by end date, then start date. Exclude an event whose
  start date is after today or whose end date is today or later; those events
  are planned or still active. Calculate completed-event elapsed rest as
  `Math.max(0, daysBetween(lastGrazedDate, today) - 1)`, using the end date or
  the start date if end date is empty. Among paddocks whose target is met,
  select the most overdue; otherwise select the one with the fewest days
  remaining. Break ties by paddock name. Paddocks with no history are never
  candidates.

- [ ] **Step 4: Run the focused tests**

  Run: `npm test -- src/lib/phase1Rules.test.ts`
  Expected: PASS for readiness regressions and existing density-rule tests.

### Task 2: Connect Today and Rotation Planner to the shared result

**Files:**
- Modify: `src/pages/Dashboard.tsx`
- Modify: `src/pages/RotationPlanner.tsx`
- Verify and modify only if needed: `src/pages/Home.tsx`

**Interfaces:**
- Consumes `getNextPaddockRecommendation` from Task 1.
- Today receives callbacks for logging grazing and opening a paddock; `Home`
  routes the selected paddock to the shared paddock context.

- [ ] **Step 1: Preserve Today’s shared recommendation and identify the herd**

  Today already consumes the shared helper and displays recent grazing
  activity. Keep its three recommendation states and transparent rest-target
  wording. Add the event's recorded herd/group name to recent activity so the
  farmer can see what the herd has grazed, alongside paddock and dates.

- [ ] **Step 2: Replace Rotation Planner’s independent candidate calculation**

  Consume the same helper and expose the same candidate and waiting outcome
  for identical farm data. Remove any competing ranking rule.

- [ ] **Step 3: Verify recommendation actions preserve paddock context**

  Confirm selecting the candidate opens the matching paddock and logging from
  Today opens the existing grazing form with that paddock selected. Change
  `Home.tsx` only if its current callbacks fail to preserve that context; no
  extra dashboard or reporting surface is added.

- [ ] **Step 4: Manually verify the shared daily path**

  With empty, no-history, active-event, waiting, and target-met data, compare
  Today and Plan. Confirm they agree, selecting a paddock opens its context,
  and the capture form starts with the intended paddock.

### Task 3: Correct grazing defaults and stocking language

**Files:**
- Create: `src/components/modals/GrazingModal.test.tsx`
- Create: `src/components/modals/HistoryModal.test.tsx`
- Modify: `src/components/modals/GrazingModal.tsx`
- Modify: `src/components/modals/HistoryModal.tsx`
- Modify: `src/pages/Analytics.tsx`
- Modify: `src/lib/phase1Rules.ts`
- Modify: `src/lib/phase1Rules.test.ts`

**Interfaces:**
- Consumes `headPerHa` from Task 1.
- Produces `averageHeadPerHa(events: Pick<GrazingEvent, 'animalCount'>[], areaHa: number): number | null`.
- Uses the existing grazing record shape and local save path; no schema or
  export changes.

- [ ] **Step 1: Add a failing rendered-form test for the end-date default**

  Render `GrazingModal` with an empty group list and a fixed date of
  `2026-11-02`; assert the Start date and End date inputs both initially show
  `2026-11-02`.

- [ ] **Step 2: Run the rendered-form test and verify it fails**

  Run: `npm test -- src/components/modals/GrazingModal.test.tsx`
  Expected: FAIL because the End date defaults to seven days after the fixed
  current date.

- [ ] **Step 3: Set the new grazing End date to today**

  Remove the future-date default while preserving editable dates and the
  existing group behavior. The form already selects the only saved group and
  requires a choice when multiple groups exist; do not rewrite that logic.

- [ ] **Step 4: Re-run the rendered-form test**

  Run: `npm test -- src/components/modals/GrazingModal.test.tsx`
  Expected: PASS with both date inputs initially set to `2026-11-02`.

- [ ] **Step 5: Add a failing rendered-history test for the AU warning**

  Render `HistoryModal` with a paddock limit and animal count whose raw
  head/ha exceeds that numeric limit; assert the actual head/ha is shown and
  no “Over limit” comparison is rendered.

- [ ] **Step 6: Run the rendered-history test and verify it fails**

  Run: `npm test -- src/components/modals/HistoryModal.test.tsx`
  Expected: FAIL because current history compares head/ha directly with the
  AU/ha limit.

- [ ] **Step 7: Use `headPerHa` in history and remove the unsupported comparison**

  Show an em dash for invalid density. Keep the saved `maxAUperHa` value and
  unit untouched; do not compare it with head/ha or emit an over-limit warning.

- [ ] **Step 8: Re-run the rendered-history test**

  Run: `npm test -- src/components/modals/HistoryModal.test.tsx`
  Expected: PASS with density shown and no AU/ha comparison.

- [ ] **Step 9: Add failing average-density tests**

  Verify `averageHeadPerHa` averages valid per-event head/ha values, ignores
  events with invalid counts, and returns `null` for invalid area or no valid
  events.

- [ ] **Step 10: Run the average-density tests and verify they fail**

  Run: `npm test -- src/lib/phase1Rules.test.ts`
  Expected: FAIL because `averageHeadPerHa` does not exist.

- [ ] **Step 11: Implement and use `averageHeadPerHa`**

  Average only valid outputs from `headPerHa`; update Analytics to use the
  helper rather than dividing raw event counts by area.

- [ ] **Step 12: Run focused tests and verify the existing group behavior**

  Run: `npm test -- src/components/modals/GrazingModal.test.tsx src/components/modals/HistoryModal.test.tsx src/lib/phase1Rules.test.ts`
  Expected: PASS. Confirm zero, one, and multiple group behavior remains
  unchanged; date editing and keyboard validation remain available.

### Task 4: Run the daily-slice quality gate

- [ ] **Step 1: Run focused tests**

  Run: `npm test -- src/lib/phase1Rules.test.ts`
  Expected: PASS.

- [ ] **Step 2: Run the production build**

  Run: `npm run build`
  Expected: PASS with no type errors.

- [ ] **Step 3: Run lint**

  Run: `npm run lint`
  Expected: PASS.

- [ ] **Step 4: Manually verify the field path**

  At 390 CSS pixels and desktop width, use keyboard and touch to reach Today,
  select a recommendation, log grazing, and confirm the same paddock appears
  in its history. Confirm focus, labels, and save feedback remain perceivable.
