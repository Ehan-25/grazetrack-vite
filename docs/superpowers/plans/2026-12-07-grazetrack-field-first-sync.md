# GrazeTrack Visible Offline and Sync State Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make local saves, pending cloud changes, successful sync, offline state, and sync errors visible from the main field workflow, with an explicit retry action.

**Architecture:** Keep the existing account-scoped localStorage and Supabase reconciliation path. Expose one explicit retry entry point and place the existing observable sync state in persistent workspace chrome; do not claim durable-outbox guarantees.

**Tech Stack:** React 19, TypeScript, Vite, existing Supabase client, Vitest; no new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-07-grazetrack-field-first-audit-design.md`

## Global Constraints

- Preserve account scoping, schemas, stable IDs, merge behavior, and backup compatibility.
- Keep local save distinct from cloud sync; never show synced until the sync service reports success.
- Keep the existing 2.5-second debounce and online/focus/visibility/auth triggers unless a test demonstrates a directly related defect.
- Do not promise that pending edits survive browser termination; durable IndexedDB/outbox work is out of scope.
- Preserve the app-shell PWA caching policy; do not cache OSM/Esri tiles beyond provider terms.
- Preserve unrelated worktree changes and run test, build, and lint serially.

## Review Focus

- Offline local edit: show the local/offline state without a false synced label; test in Task 1.
- Network failure: set an error state and expose retry; test in Task 1.
- Auth expiry/no account: show the existing distinct state and do not offer a misleading retry; verify in Task 2.
- Pending debounce: show pending immediately and keep the label visible outside the collapsed Sidebar; verify in Task 2.
- Reconnect: trigger existing reconciliation and return to synced only on success; verify in Task 3.

---

### Task 1: Add an explicit sync retry entry point

**Files:**
- Modify: `src/lib/sync.ts`
- Test: create or extend `src/lib/sync.test.ts`

**Interfaces:**
- Existing `SyncStatus` remains `'offline' | 'synced' | 'syncing' | 'pending' | 'error' | 'no-account' | 'auth-expired'`.
- Existing `pullFromApiIfNewer(): Promise<void>` remains the reconciliation path.
- Produces `retrySync(): Promise<void>`, which invokes the existing reconciliation path and reports outcomes through `onSyncStatusChange`.

- [ ] **Step 1: Add failing retry tests**

  Mock API/local storage boundaries and verify retry while online and
  authenticated enters reconciliation, success reports `synced`, failure
  reports `error` or `auth-expired`, and offline retry does not report success.

- [ ] **Step 2: Run the focused test**

  Run: `npm test -- src/lib/sync.test.ts`
  Expected: FAIL because `retrySync` does not exist.

- [ ] **Step 3: Implement the retry wrapper**

  Reuse `pullFromApiIfNewer()` and its merge/conflict handling. Do not duplicate
  push/pull logic or bypass account checks.

- [ ] **Step 4: Run the focused test**

  Run: `npm test -- src/lib/sync.test.ts`
  Expected: PASS for online, offline, successful, and failed retry cases.

### Task 2: Make sync state persistent and actionable

**Files:**
- Modify: `src/components/SyncStatusBadge.tsx`
- Modify: `src/components/StatusBar.tsx`
- Modify: `src/pages/Home.tsx`
- Modify: `src/style.css`

**Interfaces:**
- Consumes `SyncStatus`, `onSyncStatusChange`, and `retrySync` from `src/lib/sync.ts`.
- Keeps the existing badge status subscription as the single source of truth.

- [ ] **Step 1: Add an accessible retry control**

  Render “Try again” for recoverable errors and call `retrySync`. Disable
  duplicate submissions while syncing. Keep the status text in a mounted
  `role="status"` region and ensure the button has an accessible name.

- [ ] **Step 2: Put the badge in persistent workspace chrome**

  Render the status outside the collapsed Sidebar disclosure on Today and
  other primary workspace views. Use concise text that fits mobile; keep the
  detailed account controls in their existing location.

- [ ] **Step 3: Preserve legibility and focus**

  Verify all status states in light and dark themes, at mobile width, with
  keyboard focus and the existing touch-target constraints. Use text labels
  in addition to status color. Verify retry is available for recoverable
  errors, unavailable while offline or syncing, and replaced by appropriate
  account guidance for `no-account` or `auth-expired`.

### Task 3: Verify offline-to-reconnect behavior

**Files:**
- Test or manual fixture: `src/lib/sync.test.ts`
- Verify: `src/lib/localStore.ts`, `src/lib/sync.ts`, `vite.config.ts`

- [ ] **Step 1: Verify local save while offline**

  Disable the network after app load, create a grazing event, and confirm the
  record is immediately present locally and the visible state is offline or
  pending—not synced.

- [ ] **Step 2: Verify reconnect and retry**

  Restore connectivity and confirm existing online reconciliation runs.
  Trigger manual retry after a simulated error; confirm one successful
  recovery and a synced label only after the service reports success.

- [ ] **Step 3: Verify offline limitations are honest**

  Confirm app shell and saved geometry remain available while uncached remote
  basemap imagery may be absent. Do not alter tile caching or claim a durable
  outbox.

### Task 4: Run the sync-slice quality gate

- [ ] **Step 1: Run focused tests**

  Run: `npm test -- src/lib/sync.test.ts`
  Expected: PASS.

- [ ] **Step 2: Run the production build**

  Run: `npm run build`
  Expected: PASS with no type errors.

- [ ] **Step 3: Run lint**

  Run: `npm run lint`
  Expected: PASS.
