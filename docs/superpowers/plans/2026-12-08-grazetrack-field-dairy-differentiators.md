# GrazeTrack Field + Dairy Differentiators Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a fast, offline-ready paddock decision and strip-planning workflow, reviewable dairy milk attribution, and field-friendly controls without changing the existing local-first or PWA model.

**Architecture:** Keep `localStore.ts` as the source of truth and add the new recommendation and strip calculations as pure local helpers. Extend grazing events with an optional stable group ID, preserving it through the existing backup and sync paths; milk attribution remains a suggestion requiring confirmation. Implement field mode and exclusive sidebar disclosures within existing React components and scoped styles.

**Tech Stack:** React, TypeScript, Vite, Vitest, existing localStorage persistence, existing Supabase background sync, existing map and geometry utilities.

**Spec:** `docs/superpowers/specs/2026-12-08-grazetrack-field-dairy-differentiators-design.md`

## Global Constraints

- Keep `localStore.ts` as the offline source of truth; screens must not wait for Supabase.
- Preserve existing recommendation eligibility and the `getNextPaddockRecommendation` contract.
- New map wire geometry is a temporary overlay; never write it into a paddock boundary.
- A milk-to-paddock link is a suggestion, not a causal yield claim, and requires farmer confirmation.
- Interpret the milk lookback as up to two calendar days before the milk-record date; multiple matches remain manual.
- Keep the NDVI timeline and service-worker caching behavior unchanged.
- Keep field mode device-local unless a later requirement explicitly calls for cross-device sync.
- Use visible focus, sentence-case labels, text/icon status in addition to color, and at least 48px primary touch targets.
- Do not alter unrelated pre-existing work in the dirty worktree or stage it with these changes.
- No database migration or RLS change is planned: first confirm `groupId` travels in the current event sync payload. If sync maps event properties to explicit columns, stop before schema work and revise the plan using Supabase guidance.

## Review Focus

- Empty, one-result, and multiple-result recommendation sets must show at most three eligible candidates and leave the existing single-result API unchanged.
- Active or planned grazing history must continue to follow current eligibility rules; test it against the existing helper before changing its callers.
- Irregular and MultiPolygon paddocks, target areas at or beyond the paddock area, and invalid area input must never create a permanent or out-of-bounds line.
- Missing group IDs, duplicate candidate grazing events, and milk records at both calendar-day boundaries must fall back to manual camp selection.
- Offline save followed by reconnection, backup round-trip, and import of older events must retain valid records without requiring the new optional property.
- Opening Selected paddock must not strand focus in a closed section; at mobile widths an open sidebar must retain an operable close action even if desktop collapsed state is set.

---

### Task 1: Add ranked next-paddock recommendations

**Files:**
- Modify: `src/lib/phase1Rules.ts`
- Test: `src/lib/phase1Rules.test.ts`
- Modify: `src/pages/Dashboard.tsx`
- Test: `src/pages/Dashboard.test.tsx`

**Interfaces:**
- Consumes: `getNextPaddockRecommendation` and its current argument/eligibility semantics.
- Produces: `TopPaddockRecommendation = Extract<NextPaddockRecommendation, { status: 'consider' | 'waiting' }>` and `getTopPaddockRecommendations(fields: Field[], events: GrazingEvent[], today: string): TopPaddockRecommendation[]`, returning zero to three ranked candidates without changing the existing helper.
- Produces: selecting any candidate's “Log move” action opens the existing grazing capture with that paddock preselected; preserve the explicit review-and-save step.

- [ ] **Step 1: Add failing helper tests** named `returnsAtMostThreeEligiblePaddocksInRankOrder`, `returnsFewerThanThreeWhenFewerQualify`, and `preservesCurrentActiveAndPlannedEventEligibility`; assert the existing single-result helper returns the same result as before.
- [ ] **Step 2: Run `npm test -- src/lib/phase1Rules.test.ts`** and confirm the new helper tests fail while existing single-recommendation tests remain unchanged.
- [ ] **Step 3: Implement `getTopPaddockRecommendations`** using the same eligibility rules and ranking inputs as the existing helper.
- [ ] **Step 4: Add a failing Dashboard test** named `showsOnePrimaryRecommendationAndDisclosesAlternatives`; assert one primary candidate, remaining candidates behind a closed disclosure, and a distinct “Log move” action.
- [ ] **Step 5: Render the ranked choices in `Dashboard.tsx`** and wire each candidate's “Log move” action to the existing `onLogGrazing(paddockId)` callback. Reuse the current `GrazingModal.preFieldId` and explicit Save event flow; do not change the modal.
- [ ] **Step 6: Run `npm test -- src/lib/phase1Rules.test.ts src/pages/Dashboard.test.tsx`**; all targeted tests pass.

### Task 2: Build a temporary strip-break preview

**Files:**
- Create: `src/lib/stripGeometry.ts`
- Create: `src/lib/stripGeometry.test.ts`
- Create: `src/components/StripBreakPlanner.tsx`
- Create: `src/components/StripBreakPlanner.test.tsx`
- Modify: `src/pages/Home.tsx`
- Modify: `src/components/MapView.tsx`

**Interfaces:**
- Consumes: `FieldGeometry` and the existing area-weighted split math in `src/lib/splitGeometry.ts`.
- Produces: `StripBreakPreview = { segments: [number, number][][]; lengthMeters: number; targetAreaHa: number }`, where each segment is clipped to the paddock boundary.
- Produces: `buildStripBreakPreview(geometry: FieldGeometry, targetAreaHa: number, direction: SplitDirection, angle: number): StripBreakPreview | null` and `measureStripLineMeters(segments: [number, number][][]): number`.
- Produces: `MapView` accepts `stripPreview: StripBreakPreview | null`; the map workflow owns preview state and never writes it to local storage.
- Produces: `StripBreakPlanner` accepts the selected paddock's name/area, target area, split direction/angle, preview, water-check state, and their change/close callbacks.

- [ ] **Step 1: Add failing geometry tests** named `createsMeterMeasuredPreviewForPolygon`, `handlesIrregularAndMultiPolygonBoundaries`, `rejectsNonPositiveOrNonFiniteTargetArea`, and `doesNotCreateOutOfBoundsLineForTargetAtOrAboveFieldArea`.
- [ ] **Step 2: Run `npm test -- src/lib/stripGeometry.test.ts`** and confirm the new tests fail.
- [ ] **Step 3: Implement the pure geometry helpers** by calling `splitBoundary` with two area weights and extracting shared clipped boundary segments; support the existing `SplitDirection` and -45° to 45° angle. Return meter length without changing `FieldGeometry`.
- [ ] **Step 4: Add failing server-rendered component tests** named `showsInputInHectaresAndPreviewLengthInMeters`, `offersDirectionAndAngleUnderAdjustLine`, `includesManualWaterAccessCheckboxAndCloseAction`, and `explainsInvalidAreaWithoutShowingPreview`.
- [ ] **Step 5: Add the preview controls and map overlay** in `Home.tsx` and `MapView.tsx`; keep area input in hectares, put direction/angle controls behind “Adjust line,” show length in meters, and require a manual water-access check.
- [ ] **Step 6: Verify map controls have visible focus and 48×48 CSS-pixel targets** and that no preview action saves or mutates a field boundary.
- [ ] **Step 7: Run `npm test -- src/lib/stripGeometry.test.ts src/pages/Home.test.tsx`** (or the established map test path); all geometry and UI tests pass.

### Task 3: Persist stable group links on grazing events

**Files:**
- Modify: `src/lib/types.ts`
- Modify: `src/components/modals/GrazingModal.tsx`
- Test: `src/components/modals/GrazingModal.test.tsx`
- Modify: `src/lib/export.ts`
- Create or modify: `src/lib/export.test.ts`
- Modify and test: `src/lib/sync.ts`, `src/lib/sync.test.ts`

**Interfaces:**
- Produces: optional `groupId?: string` on `GrazingEvent`; older events without it remain valid.
- Produces: grazing capture stores a group ID only when the farmer selects a group or exactly one group is unambiguous; otherwise the farmer must choose among multiple groups.
- Produces: backup JSON import/export and the existing sync event payload preserve `groupId` without changing the database schema.

- [ ] **Step 1: Add failing modal tests** named `preselectsOnlyWhenExactlyOneGroupExists`, `requiresChoiceWhenMultipleGroupsExist`, and `savesWithoutGroupForLegacyNoGroupFlow`.
- [ ] **Step 2: Run `npm test -- src/components/modals/GrazingModal.test.tsx`** and confirm the new group-link tests fail.
- [ ] **Step 3: Add the optional field to `GrazingEvent` and save the selected group ID** with new grazing events; do not infer IDs from herd labels.
- [ ] **Step 4: Add `createBackupPayload(exportedAt: string): BackupPayload` in `src/lib/export.ts`** and tests named `backupPayloadPreservesEventGroupId` and `importsLegacyEventsWithoutGroupId`; keep the existing version-5 backup format backward-compatible.
- [ ] **Step 5: Add sync round-trip tests** named `syncRoundTripPreservesOptionalEventGroupId` and `syncAcceptsLegacyEventWithoutGroupId`; prove `loadSyncRecords`/`saveSyncRecords` and the current event payload retain the optional property.
- [ ] **Step 6: Run `npm test -- src/components/modals/GrazingModal.test.tsx src/lib/export.test.ts src/lib/sync.test.ts`**; local, backup, and sync cases pass without a migration.

### Task 4: Suggest milk-to-paddock attribution

**Files:**
- Modify: `src/lib/milk.ts`
- Create or modify: the existing milk-helper test file (`src/lib/milk.test.ts` if no test file exists)
- Modify: `src/pages/MilkProduction.tsx`
- Test: `src/pages/MilkProduction.test.tsx`

**Interfaces:**
- Consumes: `GrazingEvent.groupId`, `GrazingEvent.fieldId`, event dates, and the milk record's `groupId` and `date`.
- Produces: `suggestGrazingEventForMilk(groupId: string, milkDate: string, events: GrazingEvent[]): GrazingEvent | null`; match events whose date range overlaps the inclusive window from `milkDate - 2 calendar days` through `milkDate`. Return a value only for exactly one event and display its `endDate` as the most recent grazing date.
- Produces: a visible suggestion naming group, paddock, and grazing date; farmer confirms or changes the camp before saving.

- [ ] **Step 1: Add failing helper tests** named `matchesSameDayEvent`, `matchesEventEndingTwoCalendarDaysEarlier`, `ignoresEventOutsideTwoDayWindow`, `ignoresMissingGroupId`, and `returnsNoSuggestionForMultipleMatches`; use explicit ISO dates and assert inclusive boundaries.
- [ ] **Step 2: Run `npm test -- src/lib/milk.test.ts`** and confirm the new helper tests fail.
- [ ] **Step 3: Implement the deterministic date-only matcher**; do not select a paddock when zero or multiple events match.
- [ ] **Step 4: Add failing page tests** named `requiresConfirmationBeforeUsingSuggestedCamp`, `allowsManualCampOverride`, and `savesMilkRecordWhileOffline`.
- [ ] **Step 5: Add the suggestion to milk entry** without auto-saving or presenting the association as a yield-causality claim.
- [ ] **Step 6: Run `npm test -- src/lib/milk.test.ts src/pages/MilkProduction.test.tsx`**; matching, fallback, override, and offline-save cases pass.

### Task 5: Add field mode and finish sidebar behavior

**Files:**
- Modify: `src/lib/types.ts`
- Modify: `src/lib/localStore.ts`
- Modify: `src/App.tsx`
- Modify: `src/pages/SystemSettings.tsx`
- Test: create `src/lib/localStore.test.ts`
- Test: create `src/pages/SystemSettings.test.tsx`
- Modify: `src/components/Sidebar.tsx`
- Test: create `src/components/Sidebar.test.tsx`
- Modify: `src/style.css`

**Interfaces:**
- Produces: a validated `fieldMode` boolean in local `AppPreferences`, defaulting to `false`; expose it as `data-field-mode="true"` on the app shell and do not add it to Supabase sync.
- Produces: native exclusive `<details name="farm-sidebar-sections">` sections; opening one closes the others.
- Produces: selection-driven auto-open moves focus to the Selected paddock summary only when the closing disclosure contains focus.

- [ ] **Step 1: Add failing preference tests** named `fieldModeDefaultsToOff`, `fieldModePersistsLocally`, and `invalidFieldModeFallsBackToDefault` in `localStore.test.ts`, plus a System Settings toggle test.
- [ ] **Step 2: Run `npm test -- src/lib/localStore.test.ts src/pages/SystemSettings.test.tsx`** and confirm the field-mode tests fail.
- [ ] **Step 3: Add the device-local preference and a labeled toggle** in System Settings; apply a root class/data attribute to activate high-contrast colors, larger type, and 48px primary targets.
- [ ] **Step 4: Add failing sidebar tests** named `openingDisclosureClosesOtherSections`, `autoOpenMovesFocusOnlyWhenPreviousSectionContainsFocus`, and `mobileOpenSidebarAlwaysShowsCloseActionWhenDesktopHidden`.
- [ ] **Step 5: Implement exclusive disclosures and focus behavior** while retaining native `<details>/<summary>` semantics; scope visual changes to sidebar/menu CSS.
- [ ] **Step 6: Fix mobile collapsed-state behavior** so an open mobile sidebar never hides its only close action; do not change unrelated app-wide buttons.
- [ ] **Step 7: Run the focused preference and sidebar tests**; all cases pass at narrow viewport widths and with keyboard navigation.

### Task 6: Verify the integrated offline-first workflow

**Files:**
- Test or update only the focused feature tests from Tasks 1–5.
- No changes planned: `vite.config.ts`, service-worker caching, Supabase schema, RLS policies.

- [ ] **Step 1: Run `npm test`**; all Vitest tests pass.
- [ ] **Step 2: Run `npm run lint`**; no new lint errors.
- [ ] **Step 3: Run `npm run build`**; TypeScript and production build pass.
- [ ] **Step 4: Verify offline behavior** by creating a grazing event and milk record with network unavailable, then restoring connectivity and confirming background sync does not block or duplicate local records.
- [ ] **Step 5: Verify backup compatibility** by importing a legacy backup without `groupId`, exporting a new backup with it, and checking the imported records retain all fields.
- [ ] **Step 6: Verify at 320px and 390px widths** that the primary recommendation, strip controls, sidebar close action, visible focus, and minimum touch targets remain usable; confirm map-tile failure leaves local field geometry and controls available.
- [ ] **Step 7: Confirm visually that light/dark themes still work and the NDVI timeline and PWA cache configuration are unchanged.**
