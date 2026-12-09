# GrazeTrack Whole-App UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign every current GrazeTrack screen in the selected Field-ready visual direction while preserving existing features, data semantics, local-first behavior, and PWA caching.

**Architecture:** Keep existing routes, component behavior, local-storage keys, data models, and sync paths. Establish the shared visual tokens and responsive navigation first, then restyle screen families in sequence; verify each family before the coordinated visual cutover. Use the existing React/Vite, CSS, and Vitest patterns, with browser-based viewport and accessibility checks rather than adding a UI framework.

**Tech Stack:** React 19, TypeScript, Vite, existing CSS and theme handling, Vitest, existing browser/accessibility tools; no new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-07-grazetrack-ui-redesign-design.md`

## Global Constraints

- “No changes to the database schema, RLS, authentication behavior, local-storage keys, data migration, sync/reconciliation logic, or cloud ownership model.”
- “No changes to PWA precaching or third-party map-tile caching.”
- “No new product capabilities, recommendations, analytics, weather logic, or milk-attribution semantics.”
- “Meet WCAG 2.2 AA as an implementation target; do not claim conformance without appropriate manual and automated verification.”
- “Body text must meet 4.5:1 contrast; large text and non-text controls/indicators must meet their applicable 3:1 contrast targets.”
- “Interactive targets should be at least 44 by 44 CSS pixels where practical; never shrink the existing primary field actions below that size.”
- “Validate 320px, 390px, and 1365px layouts in light, dark, and system themes.”
- Use CSS tokens `--color-field-paper: #F5F2E8`, `--color-pasture: #173F2D`, `--color-ink: #17231C`, `--color-sage: #DCE7D8`, `--color-harvest: #E5A33B`, and `--color-rust: #7A2E2B`; verify derived light/dark pairs rather than assuming these values pass every contrast use.
- Keep current Inter assets self-hosted; do not add fonts, UI dependencies, feature flags, or remote assets.
- Keep the release coordinated and big-bang, but deliver the work as independently testable screen-family milestones.
- If implementation appears to require schema, RLS, authentication, local-storage, or sync changes, stop and request re-scoping; do not silently expand this UI-only plan.
- Run `frontend-design` and `accessibility-lead` reviews at the relevant UI milestones. Do not commit, merge, or push without explicit user authorization.

## Review Focus

- At 320px, 390px, and 1365px, navigation and primary actions remain visible without overflow or duplicate primary navigation; cover in Task 1 viewport checks.
- With dairy enabled, Milk is reachable in the prescribed location; when disabled, no misleading link appears and saved milk data remains untouched; cover in Task 1 navigation and Task 5 persistence tests.
- When offline or tiles fail, existing local grazing/milk saves and stored paddock geometry remain usable, with local-save and sync status distinct; cover in Task 7 offline smoke checks.
- Invalid and empty form states remain labeled, actionable, keyboard reachable, and announced; cover in Tasks 2 and 5 form tests and Task 7 keyboard checks.
- In light, dark, and system themes, text, controls, focus, and status are perceivable without color-only meaning or motion dependence; cover in Tasks 1 and 7 contrast, reduced-motion, and accessibility checks.

---

### Task 1: Shared visual tokens, overlays, and navigation shell

**Files:**
- Modify: `src/style.css`
- Modify: `src/components/TabBar.tsx`
- Modify: `src/components/Sidebar.tsx`
- Modify: `src/components/SyncStatusBadge.tsx`
- Modify: `src/components/StatusBar.tsx`
- Modify: `src/components/modals/Modal.tsx`
- Create: `src/components/TabBar.test.tsx`
- Create: `src/components/modals/Modal.test.tsx`

**Interfaces:**
- Consumes: Existing `Tab` values, current route/query state, current theme preference, and existing sync-status vocabulary.
- Produces: The six CSS custom properties listed in Global Constraints, one responsive primary navigation, a reachable More menu, and shared overlay styling without changing route values or component callbacks.

- [ ] **Step 1: Write navigation and overlay regression tests**

  In `TabBar.test.tsx`, assert the mobile primary order is Today, Paddocks, Plan, Milk, More; Patterns and administration remain reachable under More; Milk follows the existing dairy-enabled setting; and the active destination is conveyed semantically.
  In `Modal.test.tsx`, assert dialog title association, Escape behavior, and focus return remain intact after styling changes.

- [ ] **Step 2: Run the tests and verify the new assertions fail**

  Run: `npm test -- src/components/TabBar.test.tsx src/components/modals/Modal.test.tsx`
  Expected: FAIL on the new navigation/overlay requirements before implementation.

- [ ] **Step 3: Implement the shared tokens and shell**

  Add the six tokens and theme-derived values in `style.css`; retain the existing theme preference mechanism. Update `TabBar` and `Sidebar` to expose one primary navigation surface per viewport, preserving current `Tab` values and actions. Restyle `SyncStatusBadge`, `StatusBar`, and `Modal` with the selected contrast, focus, and sentence-case rules.

- [ ] **Step 4: Run focused tests and check the shell in a browser**

  Run: `npm test -- src/components/TabBar.test.tsx src/components/modals/Modal.test.tsx src/components/SyncStatusBadge.test.tsx`
  Expected: PASS; verify all five mobile destinations, More contents, modal keyboard behavior, and sync states in light/dark themes. At 320px, 390px, and 1365px, confirm no horizontal overflow, no duplicate primary navigation, and all primary targets are at least 44×44 CSS pixels.

- [ ] **Step 5: Run accessibility review for the shared shell**

  Use `accessibility-lead` on the changed shell, status, and overlay components. Resolve serious findings before proceeding; record any limitation that depends on unavailable assistive technology.

### Task 2: Authentication, onboarding, account, and preferences

**Files:**
- Modify: `src/pages/Login.tsx`
- Modify: `src/pages/Onboarding.tsx`
- Modify: `src/pages/OAuthCallback.tsx`
- Modify: `src/pages/PasswordReset.tsx`
- Modify: `src/pages/Account.tsx`
- Modify: `src/pages/SystemSettings.tsx`
- Create: `src/pages/Login.test.tsx`
- Create: `src/pages/Account.test.tsx`

**Interfaces:**
- Consumes: The shared tokens and responsive shell from Task 1; current authentication and account callbacks; existing preference and farm-profile persistence.
- Produces: Restyled public and account screens with unchanged authentication, account, and preference behavior.

- [ ] **Step 1: Add focused form and preference tests**

  `Login.test.tsx` asserts the existing login fields have visible labels, validation errors are associated with their fields, and submit still invokes the existing auth action. `Account.test.tsx` asserts theme/preferences controls retain their current values and save through the existing preference path.

- [ ] **Step 2: Run the tests and verify the redesign assertions fail**

  Run: `npm test -- src/pages/Login.test.tsx src/pages/Account.test.tsx`
  Expected: FAIL on the new semantic/visual-state assertions before implementation.

- [ ] **Step 3: Restyle authentication and account screens**

  Apply the shared type, spacing, form, button, error, and focus treatments to the listed pages. Keep auth submission, OAuth callback, password reset, account actions, and preference persistence unchanged; do not add auth flows or alter Supabase behavior.

- [ ] **Step 4: Run focused tests and verify empty/error/success states**

  Run: `npm test -- src/pages/Login.test.tsx src/pages/Account.test.tsx`
  Expected: PASS; browser-check login, onboarding, password reset, account, and settings at 320px and 390px and at desktop width. Confirm form errors remain text-based, associated, and keyboard reachable.

- [ ] **Step 5: Run accessibility review for auth and preferences**

  Use `accessibility-lead` on the changed pages. Do not claim accessibility authentication conformance beyond the checks actually completed.

### Task 3: Today, dashboard, and rotation planner

**Files:**
- Modify: `src/pages/Home.tsx`
- Modify: `src/pages/Dashboard.tsx`
- Modify: `src/pages/RotationPlanner.tsx`
- Create: `src/pages/Dashboard.test.tsx`
- Create: `src/pages/RotationPlanner.test.tsx`

**Interfaces:**
- Consumes: Existing `getNextPaddockRecommendation`, current URL/view selection, and existing grazing capture callbacks.
- Produces: Restyled daily and planning surfaces with unchanged recommendation results, event handling, and selected-paddock context.

- [ ] **Step 1: Add daily-flow presentation tests**

  `Dashboard.test.tsx` asserts the existing recommendation label, explanation, empty/waiting states, recent grazing herd name, and Log grazing action render from supplied data. `RotationPlanner.test.tsx` asserts its candidate/waiting/empty states still come from the shared recommendation result and selection opens the corresponding paddock context.

- [ ] **Step 2: Run tests and verify the new assertions fail**

  Run: `npm test -- src/pages/Dashboard.test.tsx src/pages/RotationPlanner.test.tsx`
  Expected: FAIL on the added presentation and action assertions before implementation.

- [ ] **Step 3: Apply the Field-ready layout**

  Use a left-aligned daily hierarchy with the next paddock and explanation first, the existing Log grazing/Log milk actions prominent, and recent activity as a compact list rather than a KPI card grid. Restyle planner states without adding a calendar, alert, or forecasting behavior.

- [ ] **Step 4: Run focused tests and verify field actions**

  Run: `npm test -- src/pages/Dashboard.test.tsx src/pages/RotationPlanner.test.tsx src/lib/phase1Rules.test.ts src/components/modals/GrazingModal.test.tsx`
  Expected: PASS; browser-check empty, waiting, target-met, and active/planned-event cases. Confirm both surfaces agree and logging from Today retains its paddock context.

- [ ] **Step 5: Run accessibility review for daily workflows**

  Use `accessibility-lead` on Dashboard, Planner, and the changed Home shell. Verify action labels, focus visibility, target size, and text status.

### Task 4: Paddocks, map/list, detail, boundary editing, and split preview

**Files:**
- Modify: `src/pages/Home.tsx`
- Modify: `src/components/MapView.tsx`
- Modify: `src/components/FieldList.tsx`
- Modify: `src/components/FieldDetail.tsx`
- Modify: `src/components/BoundaryVertexEditor.tsx`
- Modify: `src/components/modals/NameFieldModal.tsx`
- Modify: `src/components/modals/EditFieldModal.tsx`
- Modify: `src/style.css`
- Create: `src/components/FieldList.test.tsx`
- Create: `src/components/FieldDetail.test.tsx`
- Create: `src/components/modals/FieldModal.test.tsx`
- Update tests: `src/components/BoundaryVertexEditor.test.tsx`
- Update tests: `src/lib/boundaryEdit.test.ts`
- Update tests: `src/lib/core.test.ts`

**Interfaces:**
- Consumes: Existing `Field`/`FieldGeometry`, boundary-edit helper signatures, split geometry API, and local save callbacks.
- Produces: Restyled map/list/detail/edit/split screens with unchanged geometry, save, cancel, area, and split semantics.

- [ ] **Step 1: Add or update interaction assertions before visual changes**

  `FieldList.test.tsx` and `FieldDetail.test.tsx` assert boundary-edit callbacks receive the currently selected paddock ID; browser integration verifies that Home opens its visible map editor. `FieldModal.test.tsx` asserts field-name/type/area labels and validation stay associated. Update the boundary editor tests to cover keyboard access to vertex, nudge, save, and cancel controls; retain tests that self-crossing geometry cannot be saved, split weights preview actual hectares, and invalid previews block creation.

- [ ] **Step 2: Run the focused spatial tests and confirm any new assertion fails**

  Run: `npm test -- src/components/FieldList.test.tsx src/components/FieldDetail.test.tsx src/components/modals/FieldModal.test.tsx src/components/BoundaryVertexEditor.test.tsx src/lib/boundaryEdit.test.ts src/lib/core.test.ts`
  Expected: New editor-context and accessible-form assertions fail against the old presentation; existing geometry and split tests continue to pass.

- [ ] **Step 3: Restyle the spatial surfaces**

  Keep the map visually dominant for boundary work, use the functional paddock-boundary stroke for selected geometry, and present list/detail/edit/split controls in the shared hierarchy. Preserve remote tile providers and all existing local geometry rendering and editing flows.

- [ ] **Step 4: Run spatial tests and verify map states**

  Run: `npm test -- src/components/BoundaryVertexEditor.test.tsx src/lib/boundaryEdit.test.ts src/lib/core.test.ts`
  Expected: PASS. Browser-check map/list, selected detail, edit draft/save/cancel, split preview, invalid preview, and focus at 390px and 1365px.

- [ ] **Step 5: Run accessibility review for spatial controls**

  Use `accessibility-lead` on the map toolbar, list/detail, editor, and split panel. Confirm map tasks have labeled non-map alternatives and focus is not hidden by sticky controls or panels.

### Task 5: Milk, grazing capture, histories, and livestock groups

**Files:**
- Modify: `src/pages/MilkProduction.tsx`
- Modify: `src/components/modals/GrazingModal.tsx`
- Modify: `src/components/modals/HistoryModal.tsx`
- Modify: `src/components/modals/GroupsManagerModal.tsx`
- Create: `src/pages/MilkProduction.test.tsx`
- Update tests: `src/components/modals/GrazingModal.test.tsx`
- Update tests: `src/components/modals/HistoryModal.test.tsx`

**Interfaces:**
- Consumes: Existing milk/grazing/group records and local-save paths, shared modal styles, and Task 1 form tokens.
- Produces: Consistent capture, history, and group surfaces with unchanged records, validation, defaults, and persistence.

- [ ] **Step 1: Add or update capture and history tests**

  Assert existing date/group defaults, required-field validation, local save feedback, milk input labels, group selection, history values, and that hiding the optional Milk screen does not delete or alter saved milk records. Include a test that offline capture still reports local save separately from cloud status.

- [ ] **Step 2: Run the focused capture tests and confirm the new presentation assertions fail**

  Run: `npm test -- src/pages/MilkProduction.test.tsx src/components/modals/GrazingModal.test.tsx src/components/modals/HistoryModal.test.tsx`
  Expected: FAIL on added accessible-name and state-presentation assertions before implementation.

- [ ] **Step 3: Restyle capture, history, and groups**

  Reuse the shared form and modal patterns; keep current group selection and optional milk-feature behavior. Do not alter record fields, stocking calculations, milk attribution, or save/sync behavior.

- [ ] **Step 4: Run focused tests and verify capture flows**

  Run: `npm test -- src/pages/MilkProduction.test.tsx src/components/modals/GrazingModal.test.tsx src/components/modals/HistoryModal.test.tsx`
  Expected: PASS; browser-check validation, saved confirmation, history, and group selection with keyboard and touch.

- [ ] **Step 5: Run accessibility review for capture and modal forms**

  Use `accessibility-lead` on the changed forms and dialogs; resolve missing labels, unassociated errors, focus, or announcement issues before proceeding.

### Task 6: Patterns, analytics, reports, export, and help

**Files:**
- Modify: `src/pages/Patterns.tsx`
- Modify: `src/pages/Analytics.tsx`
- Modify: `src/pages/Reports.tsx`
- Modify: `src/components/modals/ExportModal.tsx`
- Modify: `src/components/modals/AboutModal.tsx`
- Create: `src/pages/Patterns.test.tsx`
- Create: `src/pages/Analytics.test.tsx`
- Create: `src/pages/Reports.test.tsx`

**Interfaces:**
- Consumes: Existing analytics calculations, report/export format, current data records, and shared navigation.
- Produces: Readable, labeled reporting and help surfaces without changing calculations, report content contracts, export formats, or destinations.

- [ ] **Step 1: Add report and chart accessibility assertions**

  Assert each chart/summary has a visible title and text alternative for its key values, existing date filters and export action remain available, and report generation retains its existing output contract.

- [ ] **Step 2: Run focused tests and confirm the new assertions fail**

  Run: `npm test -- src/pages/Patterns.test.tsx src/pages/Analytics.test.tsx src/pages/Reports.test.tsx`
  Expected: FAIL on the new accessible-name/data-summary assertions before implementation.

- [ ] **Step 3: Restyle insight and help screens**

  Keep reporting secondary to daily tasks, use the shared type and color system, and avoid using color alone in charts or status summaries. Keep long tables and report actions readable on narrow screens.

- [ ] **Step 4: Run focused tests and verify report outputs**

  Run: `npm test -- src/pages/Patterns.test.tsx src/pages/Analytics.test.tsx src/pages/Reports.test.tsx`
  Expected: PASS; confirm visible chart labels, text summaries, filters, and exports at 390px and 1365px without changing report values or file formats.

- [ ] **Step 5: Run accessibility review for data displays**

  Use `accessibility-lead` on Patterns, Analytics, Reports, and export/help dialogs. Include a data-visualization review of chart labels and non-color encodings.

### Task 7: Whole-app accessibility, offline, and release gate

**Files:**
- Verify all files listed in Tasks 1–6.
- Do not modify: `src/lib/localStore.ts`, `src/lib/sync.ts`, `vite.config.ts`, Supabase migrations, or RLS policies unless the user approves a new scope.

**Interfaces:**
- Consumes: Completed screen-family changes and existing full test/build/lint commands.
- Produces: Evidence that every current screen is covered, core workflows still work offline, and the coordinated visual release meets its stated checks.

- [ ] **Step 1: Run the full automated suite and production checks**

  Run serially: `npm test`, `npm run build`, `npm run lint`.
  Expected: all tests pass, build exits 0, and lint exits 0; record and classify any existing warnings.

- [ ] **Step 2: Run a route-by-route visual and keyboard pass**

  Visit login, onboarding, OAuth callback, password reset, Today, paddocks map/list, Planner, Milk when enabled, Patterns, Analytics, Reports, Account, Settings, and each modal family. Check 320px, 390px, and 1365px; light, dark, and system themes; keyboard order, visible focus, zoom, labels, and reduced motion.

- [ ] **Step 3: Run targeted contrast and accessibility scans**

  Scan representative shared shell, form, map/detail, chart, and dialog screens. Verify 4.5:1 text and 3:1 applicable non-text contrast; confirm status and chart meaning do not rely on color alone. Attempt one screen-reader pass with available assistive technology and record any unavailable coverage.

- [ ] **Step 4: Verify local-first and PWA behavior**

  With the app loaded, disable network access, save a grazing record and a milk record, and confirm each local save remains visible with pending/offline status. Confirm stored paddock geometry remains available when remote tiles fail and the service-worker cache still excludes remote basemap tiles.

- [ ] **Step 5: Confirm scope and review findings**

  Inspect the final diff to confirm there are no storage-key, schema, RLS, auth, sync, reconciliation, or PWA-cache changes. Run a whole-branch review and resolve Critical/Important findings; record Minor findings without expanding this UI-only scope. Do not merge, push, or commit without explicit authorization.
