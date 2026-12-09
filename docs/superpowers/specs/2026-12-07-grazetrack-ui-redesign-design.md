# GrazeTrack Whole-App UI Redesign

## Intent

Redesign the visual system and layouts of every GrazeTrack screen so farmers can use the existing product quickly in bright, dusty, wet, or low-connectivity field conditions. The redesign must feel like one coherent application while keeping today's features, data meaning, and offline-first behavior intact.

## Users and context

The primary user is a farmer or farm worker checking paddock readiness and recording what the herd grazed from a phone, often one-handed and outdoors. Dairy and mixed farms also use existing milk-recording screens. They may be offline or on weak rural service; local records must remain available and a sync problem must never look like a lost local save.

## Goals

- Give every route and overlay a consistent, mobile-first visual language.
- Make the current daily actions and status easy to scan and reach by thumb.
- Make text and controls readable in outdoor light, with explicit state labels rather than color-only meaning.
- Replace overlapping desktop/mobile navigation patterns with one responsive navigation model while preserving access to existing screens.
- Preserve the current meaning of readiness, grazing, milk, map, analytics, report, settings, and account data.
- Keep keyboard, screen-reader, zoom, touch, and reduced-motion behavior in scope from the start.

## Non-goals

- No new product capabilities, recommendations, analytics, weather logic, or milk-attribution semantics.
- No changes to the database schema, RLS, authentication behavior, local-storage keys, data migration, sync/reconciliation logic, or cloud ownership model.
- No changes to PWA precaching or third-party map-tile caching.
- No removal of existing pages, workflows, exports, backup behavior, or dark/system theme preferences.

## Anti-goals

- Do not turn the daily view into a passive KPI/reporting dashboard.
- Do not label a paddock agronomically "ready" solely because a rest target elapsed.
- Do not make grazing or milk capture require a fresh map tile, forecast, or network response.
- Do not use color as the only signal for sync, errors, readiness, or selection.
- Do not trade field legibility for density or decorative styling.

## Approaches considered

1. **Visual refresh in place:** Apply new colors, typography, and spacing while retaining the current page composition and overlapping navigation. Lowest implementation risk, but it does not resolve the audited navigation and layout friction.
2. **Progressive app-wide redesign:** Establish one visual system and refresh screens in separate releases. Safer to roll out, but delays the coherent whole-app result requested here.
3. **Big-bang whole-app redesign — selected:** Redesign the shared shell and all current screens as one consistent interface, then implement it in independently testable code milestones. This matches the requested whole-app change; focused tests, route-by-route checks, and a final cross-screen review mitigate the larger regression surface.

## Selected visual direction

Use the **Field-ready · bold and durable** direction selected in the visual companion:

- Warm field-paper surfaces with deep pasture green for primary actions and navigation.
- Near-black text, strong dividers, and clear typographic hierarchy; retain Inter and the existing GrazeTrack identity.
- Use harvest gold only as a supporting caution accent, always paired with readable text or an icon.
- Prefer large, high-contrast controls and direct labels over icon-only controls, subdued text, or dense card grids.
- Preserve light, dark, and system theme options; derive equivalent contrast-safe tokens for every theme.
- The mockup is a visual direction, not a fixed pixel specification. Responsive behavior and accessible contrast take precedence over exact screenshot matching.

### Compact visual system

| Token | Starting value | Use |
|---|---|---|
| Field paper | `#F5F2E8` | Light page canvas |
| Pasture | `#173F2D` | Primary actions, active navigation, selected geometry |
| Ink | `#17231C` | Main text and headings |
| Sage | `#DCE7D8` | Secondary surfaces and selection background |
| Harvest gold | `#E5A33B` | Caution accent, never a sole status cue |
| Rust | `#7A2E2B` | Error emphasis with adjacent plain-language text |

These are starting tokens, not exemptions from contrast verification. The plan must verify text and non-text contrast in both themes and adjust derived colors without changing the visual direction.

- **Type:** Keep the existing self-hosted Inter family to preserve field legibility, local availability, and visual continuity. Use a restrained scale with 16px minimum body text, heavier weights for paddock names and actions, and tabular numerals for dates and quantities. Keep interface copy in sentence case.
- **Alignment:** Left-align operational content and labels. Keep reading lines near 70 characters; center only short empty-state or confirmation messages where centering aids scanning.
- **Distinctive cue:** Use a single strong paddock-boundary stroke as a functional motif around selected geometry and map context. Do not add ornamental contour backgrounds, gradients, or repeated identical cards.
- **Component restraint:** Use lists for recent grazing, a clear selected-paddock surface for map context, and solid buttons for primary actions. Avoid the same card treatment for every section.

Representative shell and Today layout:

```text
Wide
┌ GrazeTrack │ Today  Paddocks  Plan  Milk  Patterns  More │ Saved here · Offline ┐
│ Today: next paddock + why               │ Existing map/activity context         │
│ East 3 · Rest target met                │                                       │
│ Check forage before moving              │ Recent grazing                         │
│ [Log grazing] [Log milk]                │                                       │

Phone
┌ GrazeTrack                    Offline ┐
│ Today                                 │
│ East 3                                │
│ Rest target met · check forage        │
│ [       Log grazing       ]           │
│ [       Log milk          ]           │
│ Recent grazing                         │
├ Today  Paddocks  Plan  Milk  More ────┤
```

The chosen direction deliberately keeps the user's bold, warm, pasture-green preference while avoiding the generic cream-and-serif treatment, all-caps eyebrow labels, middle-dot-heavy metadata, and a wall of identical SaaS cards. Strong paddock-boundary geometry is the one distinctive visual anchor because it comes directly from the work farmers do in the app.

## Screen and component scope

The redesign covers all current user-facing screens and their meaningful states:

- Authentication, account, and any existing setup/onboarding flows.
- The authenticated app shell, global navigation, app header, sync/offline status, and shared feedback.
- Today/Dashboard and its readiness, empty, waiting, and recent-activity states.
- Paddock map/list, selection/detail, boundary editing, auto-split preview, and map controls.
- Rotation Planner and its recommendation, empty, and active/planned-event states.
- Milk capture, milk history, groups, and dairy feature states already present.
- Analytics, Patterns, Reports, export, backup, and other existing review tools.
- System settings, preferences, farm profile, About/help, and all existing modals/forms.

The exact route and component inventory is to be confirmed from the current tree at planning time. The redesign changes presentation and navigation arrangement only; existing actions keep their data contracts and outcomes.

## Information architecture and behavior

- Keep one primary navigation surface. The narrow-screen order is **Today, Paddocks, Plan, Milk, More**; show Milk only when the existing dairy feature is enabled. Put Patterns, Analytics/Reports, Groups, Settings, Account, and About under More on mobile. On wide screens, use **Today, Paddocks, Plan, Milk, Patterns, More**, with account and administration under More. Use the same names and destinations at both sizes; do not show duplicate primary navigation.
- Keep Today focused on the existing next-paddock recommendation, transparent rest-target wording, recent grazing context, and existing primary actions.
- Keep map/list as equivalent ways to find paddocks, with the same selected-paddock context and existing edit/split actions.
- Reuse existing forms and save paths. Clearly distinguish "saved on this device" from cloud-synced state.
- Preserve existing navigation destinations even if their placement changes. Do not remove features to fit the new shell.
- Deliver the redesign as one coordinated visual release without a feature flag. Implementation and verification remain split into small page-family milestones so regressions are caught before the coordinated cutover.

## Accessibility and field-use requirements

- Meet WCAG 2.2 AA as an implementation target; do not claim conformance without appropriate manual and automated verification.
- Body text must meet 4.5:1 contrast; large text and non-text controls/indicators must meet their applicable 3:1 contrast targets.
- Interactive targets should be at least 44 by 44 CSS pixels where practical; never shrink the existing primary field actions below that size.
- Provide visible keyboard focus, logical tab order, semantic headings/landmarks, labeled inputs, and associated text errors.
- Announce meaningful save, offline, sync, validation, and navigation changes through existing accessible status patterns.
- Support browser zoom and reduced-motion preferences; do not use fixed heights that hide controls or focus.
- Validate 320px, 390px, and 1365px layouts in light, dark, and system themes. Use the existing browser test environment; do not add a browser-support promise or polyfill without a demonstrated need.

## Data, offline, and sync constraints

- Preserve the account-scoped local-storage save path and existing storage keys and schemas.
- Preserve the existing optional Supabase sync and reconciliation path without changing when data is considered synced.
- Preserve the current service-worker shell caching configuration; do not add remote basemap tiles to its cache.
- A UI refresh must not make local grazing or milk capture depend on a network call.
- Existing `Field`, grazing-event, animal-group, milk-record, farm-profile, and preference semantics remain unchanged.

## Success criteria

- Every current route and modal is visually coherent under the selected direction and reachable through the unified responsive navigation.
- At 320px and 390px, core controls remain visible, usable, and free of horizontal overflow; desktop layouts retain efficient access to the map and detail context.
- Text, states, focus, errors, and sync feedback remain perceivable in light and dark themes and are not conveyed by color alone.
- Existing interaction and local-data regression tests remain green; no schema, sync, storage-key, or PWA-cache changes are introduced.
- Automated accessibility scans and manual keyboard checks cover representative screen families; attempt a screen-reader pass with the available assistive technology and record a limitation if none is available.

## Open implementation decisions

- The builder may choose exact spacing, typography scale, breakpoints, and component boundaries where this brief gives constraints but not exact values.
- Inventory every current route, shared component, and modal before implementation; treat that inventory as the coverage checklist for the big-bang visual change.
- Any requested change to existing behavior, data semantics, or sync discovered during implementation returns for approval instead of being silently bundled into this UI-only redesign.
