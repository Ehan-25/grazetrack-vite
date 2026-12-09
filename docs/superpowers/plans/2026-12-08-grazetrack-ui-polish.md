# GrazeTrack Production UI Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Inspect every current GrazeTrack route and overlay, fix confirmed visual and presentation-layer interaction defects in the approved Field-ready direction, and verify the whole experience.

**Architecture:** Keep the existing React routes, page components, CSS system, and data flows. First reproduce and prioritize browser-visible defects; then make small screen-family fixes, adding focused regression coverage where the defect can be tested, and finish with cross-route browser and automated checks.

**Tech Stack:** React, TypeScript, Vite, existing CSS and Vitest, available Playwright browser tools; no new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-08-grazetrack-ui-polish-design.md`

## Global Constraints

- “Do not change business calculations, recommendation rules, record schemas, authentication behavior, local-storage keys, data migration, sync semantics, database/RLS, or service-worker caching.”
- “Do not add product features, rework navigation or information architecture, or replace the existing React/CSS stack.”
- “Do not redesign for novelty, reduce field legibility for density, or make saving a record depend on network availability.”
- “Do not claim a bug is fixed without reproducing or otherwise confirming it.”
- Keep the approved Field-ready palette, self-hosted Inter, light/dark/system themes, and existing routes.
- Keep all changes uncommitted unless the user separately authorizes a commit.

## Review Focus

- At 320px and 390px, navigation, map controls, dialogs, and primary actions remain visible without horizontal overflow or occlusion; cover in Tasks 1, 3, and 5 using viewport checks.
- At desktop width (1365px), map/detail and content layouts retain usable proportions without conflicting panels; cover in Tasks 1, 3, and 5.
- In light, dark, and system themes, text, controls, focus, and status remain perceivable and no state relies on color alone; cover in Tasks 1, 2, and 5 with theme and contrast checks.
- Keyboard users can reach and operate navigation, forms, map alternatives, and overlays, with focus visible and returned appropriately; cover in Tasks 2, 3, and 5.
- Offline save feedback stays distinct from cloud sync, and remote map-tile failure does not hide locally stored geometry; cover in Tasks 3 and 5 with existing sync/local-save tests and browser checks where accessible.

---

### Task 1: Reproduce and inventory UI defects

**Files:**
- Inspect: `src/App.tsx`, `src/pages/*.tsx`, `src/components/*.tsx`, `src/components/modals/*.tsx`, `src/style.css`
- Do not modify product code in this task.

**Interfaces:**
- Consumes: The current route tree and approved Field-ready design.
- Produces: A prioritized set of reproducible UI defects mapped to screen, viewport/theme/state, and owning component; blocked routes/states are explicitly recorded.

- [ ] **Step 1: Start the local Vite app and inspect the route tree**

  Run `npm run dev -- --host 127.0.0.1`; use `src/App.tsx` to visit `/`, `/reset-password`, `/auth/callback`, `/account`, `/settings`, `/privacy`, and `/terms`, plus the authenticated workspace views and modal families.

- [ ] **Step 2: Capture representative baseline states**

  Use browser screenshots and accessibility snapshots at 320px, 390px, and 1365px in light and dark themes. Check empty, populated, loading, error, and offline states when the app can reach them; record access limitations instead of fabricating success.

- [ ] **Step 3: Confirm and prioritize findings**

  Reproduce candidate issues and map each to the exact component/style owner. Prioritize blocked daily tasks first, then field readability/overflow/focus, then cosmetic inconsistency. Exclude matters that require changes to app/data semantics.

- [ ] **Step 4: Stop the preview server and retain only actionable findings**

  Expected: a short, ordered fix list with route/state evidence; no code changes or generated audit files.

### Task 2: Correct shared shell and public-screen presentation

**Files:**
- Modify as findings require: `src/style.css`, `src/components/Sidebar.tsx`, `src/components/TabBar.tsx`, `src/components/StatusBar.tsx`, `src/components/SyncStatusBadge.tsx`, `src/components/modals/Modal.tsx`
- Modify as findings require: `src/pages/Login.tsx`, `src/pages/Onboarding.tsx`, `src/pages/OAuthCallback.tsx`, `src/pages/PasswordReset.tsx`, `src/pages/Account.tsx`, `src/pages/SystemSettings.tsx`, `src/App.tsx`
- Test: existing shared component and page tests; add a focused regression test only for a confirmed defect not already covered.

**Interfaces:**
- Consumes: The Task 1 findings and existing route, auth, preference, and status contracts.
- Produces: Coherent global styling and corrected shared/public UI defects without changing route values or auth/preferences behavior.

- [ ] **Step 1: Add or update a focused regression for each testable shared defect**

  Cover the affected accessible name, selected state, status, focus, or responsive CSS contract; do not add tests that merely assert existing static copy.

- [ ] **Step 2: Verify the regression exposes the defect**

  Run the specific Vitest test or browser check before changing the affected code. Record a visual before-state for CSS-only defects.

- [ ] **Step 3: Make the smallest shared or public-screen fix**

  Prefer correcting the owning rule/component and removing conflicting styling over appending broad overrides. Preserve existing behavior and use the accepted tokens, sentence-case copy, visible focus, and practical 44px targets.

- [ ] **Step 4: Re-run focused tests and the affected browser cases**

  Run the relevant tests under `src/components` and `src/pages`; verify the corrected screen at 320px, 390px, and 1365px and in light/dark themes.

### Task 3: Correct daily, map, planning, and capture surfaces

**Files:**
- Modify as findings require: `src/pages/Home.tsx`, `src/pages/Dashboard.tsx`, `src/pages/RotationPlanner.tsx`, `src/pages/MilkProduction.tsx`
- Modify as findings require: `src/components/MapView.tsx`, `src/components/FieldList.tsx`, `src/components/FieldDetail.tsx`, `src/components/BoundaryVertexEditor.tsx`
- Modify as findings require: `src/components/modals/NameFieldModal.tsx`, `src/components/modals/EditFieldModal.tsx`, `src/components/modals/GrazingModal.tsx`, `src/components/modals/HistoryModal.tsx`, `src/components/modals/GroupsManagerModal.tsx`
- Modify as findings require: `src/style.css`
- Test: existing page, map, field, boundary, grazing, milk, history, and local-save tests.

**Interfaces:**
- Consumes: Task 1 findings; current `Field`, geometry, recommendation, capture, and local-save interfaces.
- Produces: Corrected field workflow surfaces with recommendation, geometry, capture, and persistence semantics unchanged.

- [ ] **Step 1: Add or update focused regressions for affected field workflows**

  Assert only confirmed behavior defects: selected-paddock context, visible map/list alternative, boundary draft/save/cancel feedback, form errors/focus, or the distinction between local save and sync.

- [ ] **Step 2: Run the targeted test set and confirm any new regression fails**

  Run the affected tests from `src/pages`, `src/components`, and `src/lib/boundaryEdit.test.ts`; preserve existing calculation and geometry tests.

- [ ] **Step 3: Fix only the confirmed map and daily-flow issues**

  Keep the map usable when tiles fail, preserve list/detail access, and ensure mobile panels do not obscure primary actions or editor controls. Do not change recommendation, split, or area calculations.

- [ ] **Step 4: Fix only the confirmed capture and history issues**

  Preserve local-first save paths and existing record fields; make labels, errors, success feedback, and actions readable and operable.

- [ ] **Step 5: Re-run affected tests and browser checks**

  Verify map/list/detail, boundary edit, split preview, Today, Planner, Milk, and capture overlays at 390px and 1365px, with keyboard checks for the affected controls.

### Task 4: Correct insights, legal, and remaining overlay presentation

**Files:**
- Modify as findings require: `src/pages/Patterns.tsx`, `src/pages/Analytics.tsx`, `src/pages/Reports.tsx`, `src/App.tsx`
- Modify as findings require: `src/components/modals/ExportModal.tsx`, `src/components/modals/AboutModal.tsx`, and any overlay identified in Task 1
- Modify as findings require: `src/style.css`
- Test: relevant existing page and modal tests; add focused regressions for confirmed defects.

**Interfaces:**
- Consumes: Task 1 findings, existing report/chart values, export formats, and modal behavior.
- Produces: Corrected reading, chart, legal, help, and export surfaces with calculations, output formats, and actions unchanged.

- [ ] **Step 1: Add or update targeted tests for affected information and controls**

  Verify the existing values/labels remain available and controls retain their existing actions; test text alternatives or responsive behavior only where a finding requires it.

- [ ] **Step 2: Run the targeted tests and confirm new regressions**

  Run the affected `Patterns`, `Analytics`, `Reports`, and modal tests.

- [ ] **Step 3: Apply the smallest visual or interaction corrections**

  Use readable type, clear grouping, non-color status cues, and the existing design direction; preserve report calculations and export contracts.

- [ ] **Step 4: Re-run targeted tests and browser checks**

  Verify the affected insight/report and overlay states at phone and desktop widths and in both themes.

### Task 5: Whole-app release verification

**Files:**
- Verify all files changed in Tasks 2–4.
- Do not modify: `src/lib/localStore.ts`, `src/lib/sync.ts`, `vite.config.ts`, Supabase migrations, or RLS policies.

**Interfaces:**
- Consumes: Completed fixes and the Task 1 coverage list.
- Produces: Fresh evidence for tested routes, responsive/theme states, keyboard behavior, and preservation of local-first/PWA behavior.

- [ ] **Step 1: Run the full automated checks**

  Run `npm test`, `npm run build`, and `npm run lint`. Expected: tests/build pass and lint exits successfully; record warnings accurately.

- [ ] **Step 2: Repeat the route and viewport matrix**

  Revisit every accessible route and meaningful overlay from Task 1 at 320px, 390px, and 1365px, including light, dark, and system themes. Confirm no new overflow, clipped focus, or obscured primary actions.

- [ ] **Step 3: Run accessibility and keyboard checks on changed surfaces**

  Check keyboard reachability, visible focus, form labels/errors, status announcements, reduced motion, and applicable contrast. Do not claim WCAG conformance without the corresponding evidence.

- [ ] **Step 4: Recheck offline and map-tile failure behavior**

  Confirm local save feedback remains separate from sync status and generated service-worker precache still excludes remote basemap tiles. Report authenticated/offline browser limitations plainly.

- [ ] **Step 5: Review the final diff against scope**

  Confirm no business/data/auth/sync/schema/RLS/PWA behavior changes and no unrelated generated artifacts. Leave work uncommitted.
