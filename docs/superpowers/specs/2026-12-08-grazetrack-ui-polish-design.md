# GrazeTrack Production UI Polish

## Intent

Review the whole user-facing GrazeTrack experience and repair confirmed visual,
responsive, and presentation-layer interaction defects. Keep the approved
Field-ready direction the user likes, and make the interface feel deliberate
and dependable for farmers using a phone outdoors, one-handed, and sometimes
offline.

## Goals

- Make every current route, shared component, modal, and meaningful state feel
  like one product.
- Improve field readability, hierarchy, contrast, control sizing, focus, and
  narrow-screen behavior.
- Fix verified UI bugs such as clipped or obscured content, confusing state
  presentation, inconsistent controls, and inaccessible interactions.
- Inspect behavior in a real browser at phone and desktop sizes and themes,
  rather than treating static markup tests as visual proof.

## Non-goals and anti-goals

- Do not change business calculations, recommendation rules, record schemas,
  authentication behavior, local-storage keys, data migration, sync semantics,
  database/RLS, or service-worker caching.
- Do not add product features, rework navigation or information architecture,
  or replace the existing React/CSS stack.
- Do not redesign for novelty, reduce field legibility for density, or make
  saving a record depend on network availability.
- Do not claim a bug is fixed without reproducing or otherwise confirming it.

## Approaches considered

1. **Polish only Today, Paddocks, and Plan:** quickest and closest to the daily
   field workflow, but leaves inconsistent screens elsewhere. Not selected
   because the user asked for the whole UI.
2. **Whole-app quality pass in the approved Field-ready direction — selected:**
   review every current route and overlay, then fix confirmed presentation and
   UI interaction issues using existing tokens and components where possible.
   This covers the requested breadth without risking core farm data behavior.
3. **Rebrand and restructure the app:** offers more freedom but discards a
   direction the user already likes and adds unnecessary workflow risk.

## Scope and implementation direction

Cover public routes (`/`, `/reset-password`, `/auth/callback`, `/privacy`,
`/terms`), account and settings, authenticated Today/Paddocks/Plan/Milk and
Patterns/Analytics/Reports views, plus the map/list/detail, boundary-edit,
split, capture, history, export, groups, and About overlays. Confirm route and
state coverage against `src/App.tsx` and the current component tree before
implementation.

Keep the warm field-paper, deep pasture, readable ink, and restrained harvest
accent palette; preserve self-hosted Inter, light/dark/system themes, and
left-aligned operational layouts. Audit the existing global and page-specific
CSS together before changing selectors, so fixes remove conflicting rules
rather than stacking more overrides. Make layout and component choices based
on the actual screens; avoid blanket card styling.

Only make changes needed for verified UI defects or consistency. Any issue
that requires a business-rule, authentication, persistence, sync, schema, or
PWA behavior change is out of scope and must be surfaced separately.

## Verification

- Test representative and affected routes at 320px, 390px, and 1365px, in light,
  dark, and system themes; check overflow, map controls, dialogs, forms, and
  sticky navigation.
- Check keyboard flow, visible focus, labels/errors, reduced motion, and
  applicable text and control contrast.
- Run the focused tests for changed behavior, then the full test suite, build,
  and lint.
- Confirm offline/local-save and service-worker behavior are unchanged; do not
  interpret UI verification as proof of cloud sync correctness.
- Record browser/tooling limitations rather than claiming checks that were not
  completed.

## Builder decisions

- Keep all work uncommitted in the main checkout unless the user separately
  authorizes committing.
- Prefer targeted, small fixes over a second large redesign. If a necessary
  fix cannot fit these constraints, stop and request approval to expand scope.
- Use the existing approved Field-ready spec and redesign as the visual baseline;
  no new mockup or rebrand is required.
- Treat a defect as confirmed when it can be reproduced in the browser or is a
  clear source-level violation of an explicit field-use/accessibility constraint.
  Prioritize blocked daily tasks, then readability/overflow/focus, then cosmetic
  consistency.
- Use available Playwright viewport, screenshot, keyboard, and media-emulation
  tools for browser checks. If auth, Supabase setup, or representative data
  prevents access to a route/state, document the gap rather than simulating a
  successful check.
- Use current test fixtures and existing local data flows for populated states;
  do not introduce mock services, new seed behavior, or credentials for this
  polish pass.
