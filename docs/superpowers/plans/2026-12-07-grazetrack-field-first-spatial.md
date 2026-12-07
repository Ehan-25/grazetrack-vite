# GrazeTrack Paddock Editing and Split Preview Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make boundary editing reachable from either paddock view and make split geometry, relative sizing, and resulting areas understandable before save.

**Architecture:** Keep `FieldGeometry` and the existing Leaflet map. Route list-mode edits into a visible map editor, add a vertex editor with both nudge and coordinate controls, and keep `splitBoundary` as the geometry source of truth.

**Tech Stack:** React 19, TypeScript, Vite, Leaflet, existing Turf utilities and Vitest; no new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-07-grazetrack-field-first-audit-design.md`

## Global Constraints

- Preserve existing geometry/data schemas, storage IDs, and JSON exports.
- Keep map tiles remote and do not promise offline imagery.
- All boundary operations must have keyboard/touch alternatives to drag-only editing.
- Keep targets at least 44 by 44 CSS pixels and preserve visible focus.
- Preserve unrelated uncommitted changes and the existing map implementation.
- Run tests, build, and lint serially.

## Review Focus

- Split count outside the supported 2–16 range: return no geometry and show a useful preview state; cover in Task 1 tests.
- Equal and unequal relative weights: generate the requested number of valid polygons with actual-area preview; cover in Task 1 tests.
- Invalid, tiny, or non-finite geometry/weights: do not save invalid camps; cover in Task 1 tests.
- Polygon closure and multipolygon vertex edits: keep ring closure and the selected component intact; cover in Task 2 tests.
- List-mode edit request: open a visible editor for the requested paddock, not a hidden map; verify in Task 3.

---

### Task 1: Lock split geometry behavior with tests

**Files:**
- Use: `src/lib/splitGeometry.ts`
- Test: `src/lib/core.test.ts` (extend existing split geometry coverage)

**Interfaces:**
- Uses the current exported `SplitDirection = 'balanced' | 'vertical' | 'horizontal'`.
- Uses the current `splitBoundary(geometry: FieldGeometry, count: number, direction: SplitDirection, targetAreas?: number[], angle?: number): FieldGeometry[]`.

- [ ] **Step 1: Add or extend focused split tests**

  Verify counts below 2 and above 16 return an empty array; equal weights
  create the requested count; unequal positive weights produce corresponding
  relative areas; invalid weights fall back to equal splitting; and angle
  values remain bounded to the existing   -45° to 45° range. These are characterization tests for existing behavior;
  expect PASS before changing the UI.

- [ ] **Step 2: Run the focused test**

  Run: `npm test -- src/lib/core.test.ts`
  Expected: PASS for current geometry behavior; investigate any failure
  before changing the implementation.

- [ ] **Step 3: Keep or correct the geometry implementation**

  Preserve the current weighted geometry behavior and minimum 0.01 ha camp
  limit. Change the implementation only for a failing case that violates the
  approved design or existing contract.

- [ ] **Step 4: Run the focused test**

  Run: `npm test -- src/lib/core.test.ts`
  Expected: PASS for split geometry cases.

### Task 2: Add a testable vertex editing model

**Files:**
- Create: `src/lib/boundaryEdit.ts`
- Create: `src/lib/boundaryEdit.test.ts`
- Create: `src/components/BoundaryVertexEditor.tsx`
- Use: `src/lib/types.ts` (`FieldGeometry`)

**Interfaces:**
- Produces `BoundaryVertexAddress` with `polygonIndex`, `ringIndex`, and
  `vertexIndex`.
- Produces `setBoundaryVertexCoordinate(geometry: FieldGeometry, address: BoundaryVertexAddress, coordinate: [number, number]): FieldGeometry`.
- Produces `nudgeBoundaryVertex(geometry: FieldGeometry, address: BoundaryVertexAddress, direction: 'north' | 'east' | 'south' | 'west', distanceMeters: number): FieldGeometry`.
- `BoundaryVertexEditor` consumes a geometry value and an
  `onGeometryChange(geometry: FieldGeometry): void` callback.

- [ ] **Step 1: Write failing vertex-edit tests**

  Verify coordinate edits on Polygon and MultiPolygon geometry, rejection of
  non-finite/out-of-range coordinates, preservation of unrelated vertices,
  closure of the edited ring when its first vertex moves, and directional
  nudge behavior at representative latitudes.

- [ ] **Step 2: Run the focused test**

  Run: `npm test -- src/lib/boundaryEdit.test.ts`
  Expected: FAIL because the helper does not exist.

- [ ] **Step 3: Implement immutable vertex updates**

  Keep GeoJSON longitude/latitude order. Ensure a closed ring’s duplicate end
  coordinate tracks its first vertex. Use a meter-based nudge conversion that
  accounts for latitude; never mutate the original geometry.

- [ ] **Step 4: Build the accessible vertex editor**

  Provide a labeled vertex selector, numeric longitude/latitude fields, and
  directional 1-metre nudge buttons. Keep the current vertex and geometry
  state visible, preserve focus, announce meaningful geometry updates, and
  provide explicit save/cancel actions.

- [ ] **Step 5: Run the focused test**

  Run: `npm test -- src/lib/boundaryEdit.test.ts`
  Expected: PASS for polygon, multipolygon, closure, validation, and nudge
  cases.

### Task 3: Route boundary edits and persist geometry

**Files:**
- Modify: `src/pages/Home.tsx`
- Modify: `src/components/MapView.tsx`
- Use: `src/components/BoundaryVertexEditor.tsx`
- Use: `src/lib/localStore.ts`

**Interfaces:**
- `Home` carries the requested paddock ID into map mode and edit mode.
- `MapView` receives the selected geometry and returns edits through the
  existing paddock save path.

- [ ] **Step 1: Write the boundary-routing regression test or manual fixture**

  Establish the sequence: select a paddock in list mode, activate Edit
  boundary, switch to map mode, show the selected paddock, and enter edit mode.

- [ ] **Step 2: Route list-mode editing to the visible map**

  Replace the hidden-map ref call with a state transition that opens the map,
  retains the intended paddock ID, and starts the editor after the map is
  mounted.

- [ ] **Step 3: Connect nudge and coordinate edits to the persisted geometry**

  Update the preview as vertices change; commit only on explicit save. Cancel
  must discard draft geometry. Confirm local state and the map use the same
  saved boundary after editing.

- [ ] **Step 4: Manually verify editor accessibility**

  Use keyboard only to select a vertex, edit coordinates, nudge it, save, and
  cancel. Verify focus, labels, error messaging, closure, and list-to-map
  routing at mobile and desktop widths.

### Task 4: Clarify automatic split inputs and preview

**Files:**
- Modify: `src/pages/Home.tsx`
- Modify: `src/style.css`
- Use: `src/lib/splitGeometry.ts`

**Interfaces:**
- The UI continues to call `splitBoundary` with the existing relative
  weight array and generated geometry.

- [ ] **Step 1: Relabel the existing weight input**

  Change “Size (ha)” to “Relative size”; preserve the current weight values and
  their geometry meaning. Do not silently reinterpret them as absolute target
  hectares.

- [ ] **Step 2: Show actual computed areas before commit**

  For each generated camp, show the calculated hectares from the resulting
  geometry. Keep split count and preview on the common path; move orientation,
  angle, naming, and rest overrides into secondary/optional controls.

- [ ] **Step 3: Handle invalid preview states**

  Show a clear message when no valid geometry fits. Prevent save unless the
  generated camp count and every resulting area meet the existing geometry
  rules. Announce only meaningful preview changes, not rapid intermediate
  drawing progress.

- [ ] **Step 4: Manually verify weighted preview**

  Compare equal and unequal relative sizes, confirm shown hectares match
  geometry calculations, and verify keyboard/touch operation without relying
  on color or drag alone.

### Task 5: Run the spatial-slice quality gate

- [ ] **Step 1: Run focused tests**

  Run: `npm test -- src/lib/core.test.ts src/lib/boundaryEdit.test.ts`
  Expected: PASS.

- [ ] **Step 2: Run the production build**

  Run: `npm run build`
  Expected: PASS with no type errors.

- [ ] **Step 3: Run lint**

  Run: `npm run lint`
  Expected: PASS.
