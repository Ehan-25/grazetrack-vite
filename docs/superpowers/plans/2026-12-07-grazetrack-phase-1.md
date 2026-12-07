# GrazeTrack Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL:
> Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a coherent daily grazing workflow with clear recommendations,
shared paddock context, fast capture, and responsive navigation.

**Architecture:** Keep the existing React/Vite workspace and local-first
records. Extract the daily recommendation and head-per-hectare rules into pure
helpers, then wire those rules into the existing Home, Dashboard, map, and
capture flows. Keep Reports and Analytics lazy-loaded under a Patterns
destination.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, Leaflet, existing CSS and
local storage.

**Spec:** `docs/superpowers/specs/2026-12-07-grazetrack-redesign-design.md`

## Global Constraints

- Keep React/Vite, Leaflet, Supabase, and the current local-first data path;
  add no dependencies.
- Preserve existing local/cloud schemas, stable IDs, JSON backup compatibility,
  and the current storage keys.
- Describe a met rest target as a target met, not proof of forage readiness.
- Preserve `maxAUperHa` and its export field, but do not compare it with raw
  animal counts until its unit is confirmed.
- Keep ambiguous multi-paddock milk out of per-paddock comparisons; attribution
  redesign remains out of scope.
- Preserve all pre-existing worktree edits; inspect and integrate them instead
  of reverting or replacing files wholesale.
- The machine has 8 GB RAM: run one build, test, server, or reviewer process at
  a time; do not launch local Ollama models or parallel test suites.
- Do not begin implementation until the user separately approves the Phase 1
  plan.

## Review Focus

- No paddocks: show a clear first-paddock action and no fabricated
  recommendation. Test in `phase1Rules.test.ts`.
- No grazing history: distinguish missing history from rest-target completion.
  Test in `phase1Rules.test.ts`.
- Active or future-dated grazing: exclude that paddock from a next-move
  suggestion. Test in `phase1Rules.test.ts`.
- Invalid or zero area: avoid division by zero and show head/ha as unavailable.
  Test in `phase1Rules.test.ts`.
- Grazing capture with zero, one, or multiple saved groups: keep the paddock
  context, prefill only an unambiguous single group, require a choice when
  several exist, and associate validation with fields. Verify keyboard
  selection, error focus, and modal focus return in the capture-flow check.

---

### Task 1: Extract daily recommendation and stocking rules

#### Task 1 Files

- Create: `src/lib/phase1Rules.ts`
- Create: `src/lib/phase1Rules.test.ts`
- Modify: `src/lib/types.ts` only to clarify the legacy field's client-side
  meaning

#### Task 1 Interfaces

- `getNextPaddockRecommendation(fields: Field[], events:
  GrazingEvent[], today: string): NextPaddockRecommendation`
- `headPerHa(animalCount: number, areaHa: number): number | null`
- `NextPaddockRecommendation` has three result cases, identified by its status field:
  - `consider`: `status: 'consider'`, `field`, `lastGrazedDate`,
    `daysPastTarget`
  - `waiting`: `status: 'waiting'`, `field`, `lastGrazedDate`,
    `daysUntilTarget`
  - `empty`: `status: 'empty'` and reason `no-fields`, `no-history`, or
    `all-active-or-planned`

- [ ] **Step 1: Add failing rule tests**

  Test `no_fields_has_no_recommendation`, `no_history_is_not_ready`,
  `active_and_future_events_are_not_candidates`,
  `met_target_selects_most_overdue_field`,
  `waiting_selects_soonest_target`, and
  `head_per_ha_rejects_non_positive_area`.

- [ ] **Step 2: Run the focused tests and confirm they fail**

  Run: `npm test -- src/lib/phase1Rules.test.ts`
  Expected: FAIL because the helper module does not exist.

- [ ] **Step 3: Implement the pure helpers**

  Use the latest event by end date and start date. Exclude active and future
  events. Among completed events, choose a field whose recorded rest target has
  been met, preferring the greatest number of days past target and then the
  field name. If none has met its target, return the field with the fewest
  days remaining. A field with no history is never described as ready.
  Return `null` from `headPerHa` when the count or area is non-finite or
  non-positive; otherwise return `animalCount / areaHa`.

- [ ] **Step 4: Run the focused tests and confirm they pass**

  Run: `npm test -- src/lib/phase1Rules.test.ts`
  Expected: PASS for all recommendation and unit cases.

### Task 2: Consolidate workspace navigation

#### Task 2 Files

- Create: `src/pages/Patterns.tsx`
- Modify: `src/components/TabBar.tsx`
- Modify: `src/components/Sidebar.tsx`
- Modify: `src/pages/Home.tsx`
- Modify: `src/pages/Analytics.tsx`
- Modify: `src/pages/Reports.tsx`
- Modify: `src/style.css`

#### Task 2 Interfaces

- Change `Tab` to `'today' | 'paddocks' | 'plan' | 'milk' | 'patterns'`.
- `Patterns` accepts `onSelectPaddock(id: string): void` and presents existing
  Analytics and Reports as sections, mounting only the selected section.
  Patterns owns one H1; its active section uses an H2.
- `Home` reads the `view` query parameter with `useSearchParams`; valid values
  are the five `Tab` values and a missing/invalid value defaults to `today`.
  If milk tracking is disabled, omit its link and resolve `view=milk` to Today.
- Patterns reads `section=analytics|reports`, defaults to Analytics, and
  renders only the selected section.
- Primary destinations are React Router links with `aria-current="page"`.

- [ ] **Step 1: Update tab definitions and page routing**

  Map Today to the existing Dashboard component, Paddocks to the existing map
  workspace, Plan to RotationPlanner, Milk to MilkProduction when enabled, and
  Patterns to the new wrapper around Analytics and Reports. Back destinations
  with `?view=` so browser history and direct links match the visible page.
  Remove Reports and Analytics as top-level `Tab` values.

- [ ] **Step 2: Make TabBar the only primary workspace navigation**

  Use a labelled navigation landmark with links and `aria-current="page"`.
  On desktop show Today, Paddocks, Plan, Milk when enabled, and Patterns. On
  mobile show Today, Paddocks, Plan, Milk when enabled, and a separate More
  disclosure; put Patterns and farm tools in More. Give More an accurate
  accessible name, `aria-expanded`, and `aria-controls`; close it on Escape,
  restore focus to its trigger, and keep its backdrop out of the tab order.
  Pass `mobileMenuOpen` to the farm-menu toggle, expose its expanded state and
  controlled sidebar ID, and use an accurate open/close name.
  Remove duplicate primary navigation from Sidebar but keep its field list,
  map tools, and selected-paddock controls. When the mobile sidebar is closed,
  remove its contents from keyboard and accessibility navigation without
  hiding the desktop sidebar.

- [ ] **Step 3: Preserve deferred loading**

  Give Patterns one H1. Demote each existing Analytics and Reports page title
  to H2 and each nested heading by one level, preserving heading order. Keep
  both pages lazy-loaded and mount only the selected one. Add a textual
  alternative containing each month and count for the Analytics activity
  chart, and include visible status text for compliance rows. Give the
  Analytics and Reports section links their active-page state.

- [ ] **Step 4: Add page navigation support**

  Add a skip link before workspace navigation, target the main landmark, and
  update `document.title` for each workspace view. After a query-driven view
  change, move focus to that view's heading. Keep More and sidebar focus
  behavior as specified above.

- [ ] **Step 5: Verify navigation behavior manually**

  Confirm each destination works at desktop width and 390 CSS pixels. Verify
  More opens and closes by keyboard and pointer, and browser Back restores the
  previous view. Confirm the active destination is announced and focus remains
  visible. Ensure no primary destination is clipped or requires horizontal
  scrolling.

### Task 3: Build the Today-to-paddock action loop

#### Task 3 Files

- Modify: `src/pages/Dashboard.tsx`
- Modify: `src/pages/Home.tsx`
- Modify: `src/pages/RotationPlanner.tsx`
- Modify: `src/components/FieldList.tsx`
- Modify: `src/components/FieldDetail.tsx`
- Modify: `src/components/modals/GrazingModal.tsx`
- Modify: `src/components/modals/GroupModal.tsx`
- Modify: `src/components/modals/Modal.tsx`
- Modify: `src/components/StatusBar.tsx`
- Modify: `src/style.css`

#### Task 3 Interfaces

- Dashboard consumes `getNextPaddockRecommendation` and receives
  `onLogGrazing`, `onLogMilk`, `onSelectPaddock`, and `onAddPaddock` callbacks.
- `Home` passes one `showPaddock(id: string)` callback to Today, Plan,
  Patterns, the map, and the list; it updates the query to `view=paddocks`.

- [ ] **Step 1: Turn Dashboard into Today**

  Replace the six equal-weight metric tiles with one recommendation state, its
  basis, recent grazing activity, and the primary Log grazing and Log milk
  actions. Use “Consider next” and “rest target met”; do not claim forage is
  verified. If there are no paddocks, show the add-paddock action. If no
  target is met, show the closest recorded rest target and remaining days.

- [ ] **Step 2: Make map and list selection share paddock context**

  Rename visible “field” labels to “paddock” in the workspace. Add a Map/List
  switch to Paddocks using native buttons with `aria-pressed` and the existing
  MapView and FieldList. Selecting a paddock from either view or Today, Plan,
  or Patterns opens the Paddocks destination and the same FieldDetail content.
  After navigation, focus the selected-paddock heading. Keep map-only drawing
  and geometry tools available only in the map view.

- [ ] **Step 3: Make quick grazing capture explicit**

  Keep the selected paddock prefilled and editable. If exactly one saved
  group exists, select it and prefill its animal type, count, and herd; if
  multiple groups exist, require the user to select one; if none exist,
  preserve the manual-entry and create-group paths. Expose mutually exclusive
  group choices with native radio inputs in a fieldset and legend. Mark
  required inputs, associate errors with affected controls, set `aria-invalid`
  until corrected, and focus the first invalid field after a failed save.
  Mark required animal counts and dates in GrazingModal and required group
  names and counts in GroupModal. Use “Number of animals” labels and a
  required “Choose animal type” prompt for manual entry. Keep the existing
  local save and event-history behavior.

- [ ] **Step 4: Make dialog focus and save feedback reliable**

  In Modal, move focus into the dialog on open, keep Tab focus inside, return
  focus to the opener on close, and let only the topmost dialog handle Escape.
  Closing GroupModal must leave GrazingModal open and return focus to its
  trigger. Keep a polite status region mounted for meaningful Today
  recommendation changes and grazing-save confirmation. Make meaningful map
  status and paddock selection changes perceivable, but do not announce rapid
  drawing or normalized difference vegetation index (NDVI) updates. Keep
  loading and error messages perceivable for operations lasting more than two
  seconds; do not make rapidly changing
  progress text live.

- [ ] **Step 5: Verify the complete daily loop**

  With an empty farm, a farm with no grazing history, an active event, and a
  completed rest target, verify Today gives the appropriate state. From both
  map and list, select a paddock, log grazing, and confirm the same paddock
  context and new event appear. Verify keyboard group choice, validation
  announcement/focus, nested-dialog Escape, and focus restoration. Confirm Log
  milk opens the existing milk capture page only when milk tracking is enabled.

### Task 4: Correct unit copy and complete the responsive quality gate

#### Task 4 Files

- Modify: `src/components/FieldDetail.tsx`
- Modify: `src/components/modals/GrazingModal.tsx`
- Modify: `src/components/modals/HistoryModal.tsx`
- Modify: `src/pages/Dashboard.tsx`
- Modify: `src/pages/Analytics.tsx`
- Modify: `src/pages/SystemSettings.tsx`
- Modify: `src/components/TabBar.tsx`
- Modify: `src/style.css`
- Test: `src/lib/phase1Rules.test.ts`

#### Task 4 Interfaces

- All displayed animal-count density values use `headPerHa`.
- Keep `maxAUperHa` and the existing database/export field name unchanged in
  this phase. Display measured density as head/ha, but label the legacy limit
  as unit-unverified and do not compare it with raw animal counts.

- [ ] **Step 1: Add failing density edge tests**

  Verify valid counts and areas return raw heads per hectare, while zero,
  negative or non-finite inputs return `null`.

- [ ] **Step 2: Replace repeated density calculations and labels**

  Use `headPerHa` in detail, history, dashboard, and analytics displays. Show
  an em dash for unavailable density. Keep displaying the legacy limit without
  a unit-specific comparison or warning until its unit is verified. Do not
  convert raw animal counts to animal units or alter stored values.

- [ ] **Step 3: Apply the approved field-use layout constraints**

  Keep primary actions at least 44 by 44 CSS pixels, provide visible keyboard
  focus, preserve reduced-motion support, pair paddock status text with its
  visual indicator, and verify reflow at 320 and 390 CSS pixels. Measure
  normal-text contrast at 4.5:1 or higher and control/focus contrast at 3:1 or
  higher in light and dark themes. Recheck muted text, placeholders, status
  colors, button gradients, and focus rings. Check `forced-colors`,
  `prefers-contrast: more`, and `prefers-reduced-motion`; confirm no
  AU-labelled limit is compared with head/ha. Preserve unrelated theme and
  account changes already in the worktree.

- [ ] **Step 4: Run checks serially**

  Run each command to completion before starting the next:
  `npm test -- src/lib/phase1Rules.test.ts`,
  `npm run build`, then `npm run lint`.
  Expected: all pass. Manually repeat the navigation and daily-loop checks
  at 390 CSS pixels and desktop width with keyboard-only navigation.
