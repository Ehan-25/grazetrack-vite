# Markdown Accessibility Audit

An audit of markdown documentation, run on 2026-12-07. Read the executive summary for the verdict, the priorities section for what to do first, and the findings tables for detail.

## Metadata

What was audited, with what, and under which settings.

| Field | Value |
|---|---|
| Date | 2026-12-07 |
| Scope | 14 items |
| Skills run | alt-text-headings, aria-specialist, contrast-master, forms-specialist, keyboard-navigator, live-region-controller |
| Tooling | node v26.14.0, a11y-mcp-server 7.1.0 |
| Scan configuration | defaults, no config file found |
| Checks counted | 43 |

Audited:

- `docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md`
- `src/components/FieldDetail.tsx`
- `src/components/FieldList.tsx`
- `src/components/Sidebar.tsx`
- `src/components/StatusBar.tsx`
- `src/components/TabBar.tsx`
- `src/components/modals/GrazingModal.tsx`
- `src/components/modals/GroupModal.tsx`
- `src/components/modals/Modal.tsx`
- `src/pages/Analytics.tsx`
- `src/pages/Dashboard.tsx`
- `src/pages/Home.tsx`
- `src/pages/Reports.tsx`
- `src/style.css`

## Executive summary

Fail. Critical or serious findings must be fixed before this ships.

The headline numbers for this run.

| Measure | Value |
|---|---|
| Score | 45 out of 100 |
| Grade | F |
| Findings | 40 |
| Blocking (critical plus serious) | 14 |
| Verdict | Fail |

## Severity breakdown

Counts by severity, highest impact first.

| Severity | Count | What it means |
|---|---:|---|
| critical | 0 | Blocks a person from completing the task |
| serious | 14 | Major barrier with a difficult workaround |
| moderate | 24 | Real friction, workaround exists |
| minor | 2 | Noticeable but rarely blocking |

## Findings

40 findings, ordered by severity then by rule.

### Serious (14)

Each row names the rule, the criterion it fails, where it is, and what to change.

| Rule | WCAG | Location | Problem | Fix |
|---|---|---|---|---|
| `CHART-001` | 1.1.1 A | src/pages/Analytics.tsx:80 | The grazing chart's generic accessible label hides month/count data. | Add a text alternative listing every month and count, or an associated data table. |
| `CONTRAST-001` | 1.4.3 AA | src/style.css:786 | Muted text tokens and overrides fail normal-text contrast on light surfaces. | Use measured text colors at 4.5:1 or higher; reserve muted colors for decorative elements. |
| `CONTRAST-002` | 1.4.3 AA | src/style.css:820 | The no-history status pill is below normal-text contrast. | Adjust foreground/background and verify every status pill. |
| `CONTRAST-003` | 1.4.3 AA | src/pages/Dashboard.tsx:104 | White text on the danger tile fails AA. | Darken the fill or change text color to reach at least 4.5:1 in both themes. |
| `CONTRAST-004` | 1.4.3 AA | src/style.css:894 | The edit detail button text is below AA contrast. | Use a measured foreground with at least 4.5:1 contrast. |
| `CONTRAST-005` | 1.4.11 AA | src/style.css:7788 | The focus ring does not reliably contrast on green surfaces. | Use a ring with at least 3:1 contrast against adjacent and unfocused states in both themes. |
| `CONTRAST-007` | 1.4.3 AA | src/style.css:883 | White text on the primary green gradient can fail contrast. | Use a solid or verified gradient with at least 4.5:1 text contrast. |
| `CONTRAST-008` | 2.5.8 AA | src/style.css:6804 | Mobile navigation and primary controls are below the 44 px field-use target. | Make primary field-use controls at least 44 by 44 CSS px, including tabs, toggles, detail actions, and modal controls. |
| `CONTRAST-009` | 1.4.10 AA | src/style.css:6804 | Mobile primary tabs can be clipped in horizontal overflow. | Use the More disclosure or reflow; verify no horizontal scrolling at 320 and 390 CSS px. |
| `FOCUS-001` | 2.4.11 AA | src/style.css:6773-6778; src/pages/Home.tsx:350-361 | The offscreen closed mobile sidebar remains keyboard-focusable. | Remove closed mobile drawer contents from keyboard/accessibility navigation while keeping the desktop sidebar available. |
| `FOCUS-002` | 2.4.3 A | src/components/modals/Modal.tsx:12-32 | The custom modal does not move or contain focus or restore focus on close. | Use native showModal or implement initial focus, focus containment, background inertness, and focus restoration. |
| `HEAD-001` | 2.4.6 AA | src/pages/Dashboard.tsx:63 | Renaming Dashboard to Today may leave the visible page title incorrect. | Use an H1 named Today and keep it consistent with navigation and document.title. |
| `HEAD-002` | 1.3.1 A | docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:Task 2 | Patterns may mount multiple H1 headings from Analytics and Reports. | Keep one Patterns H1, demote child page headings, and mount only the active section. |
| `TITLE-001` | 2.4.2 A | src/pages/Home.tsx:80 | SPA workspace changes do not update the document title. | Set a unique document.title for each active workspace view. |

### Moderate (24)

Each row names the rule, the criterion it fails, where it is, and what to change.

| Rule | WCAG | Location | Problem | Fix |
|---|---|---|---|---|
| `ARIA-STATE-001` | 4.1.2 A | src/components/TabBar.tsx:73; src/pages/Home.tsx:82,405-410; src/components/Sidebar.tsx:77,87-89 | The mobile farm-menu toggle lacks expanded state and a controlled sidebar relationship. | Pass mobileMenuOpen, set aria-expanded, aria-controls with a stable sidebar ID, and an accurate open/close name. |
| `CHART-002` | 1.4.1 A | src/pages/Analytics.tsx:91 | Rest compliance status is conveyed by a colored dot without text. | Include the field status in each row's accessible name or adjacent visible text. |
| `CONTRAST-006` | 1.4.11 AA | src/style.css:4751 | Custom controls remove outlines and use low-alpha focus rings. | Keep a verified 2-3 px focus-visible indicator in both themes. |
| `CONTRAST-010` | 1.4.3 AA | src/style.css:1408 | Light-theme placeholder text may fail AA. | Use a tested placeholder color at 4.5:1 against each input background in both themes. |
| `CONTRAST-011` | n/a | docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:235 | The quality gate lacks measurable theme and media-query acceptance cases. | Check light/dark, forced-colors, prefers-contrast:more, reduced motion, placeholder/border contrast, 320/390 px reflow, and target sizes. |
| `FOCUS-003` | 2.4.3 A | src/components/modals/GrazingModal.tsx:215-222; src/components/modals/Modal.tsx:14-18 | Escape in the nested group dialog also closes the grazing dialog and loses form state. | Only the topmost dialog handles Escape; return focus to the group trigger and keep the grazing form open. |
| `FOCUS-004` | 2.4.3 A | src/components/TabBar.tsx:96-120 | More lacks Escape handling and focus restoration; its focusable backdrop adds an unwanted tab stop. | Keep focus order within controls, make the backdrop non-focusable, close on Escape, and restore focus to More. |
| `FOCUS-005` | 2.4.3 A | src/pages/Home.tsx:326-328; docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:181-183 | Cross-view paddock selection does not move focus into the destination. | Focus the destination or selected-detail heading after navigation. |
| `FOCUS-ROUTE-001` | 2.4.3 A | src/pages/Home.tsx:326-329; docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:168-185 | Selecting a paddock unmounts the source view without moving focus to the destination. | After navigation, focus a programmatically focusable Paddocks or selected-detail heading. |
| `FORM-CHOICE-001` | 4.1.2 A | src/components/modals/GrazingModal.tsx:140-165 | Group/manual choice is visually selected but has no programmatic selected state. | Use native radios in a fieldset and legend; require a choice when multiple groups exist. |
| `FORM-ERROR-001` | 3.3.1 A | src/components/modals/GrazingModal.tsx:66-82,211; src/components/modals/GroupModal.tsx:22-38,104 | Save errors are not associated with invalid controls. | Give field errors IDs, connect them with aria-describedby, set aria-invalid, and focus the first invalid field after failed save. |
| `FORM-REQUIRED-001` | 3.3.2 A | src/components/modals/GrazingModal.tsx:187,200,204; src/components/modals/GroupModal.tsx:74-80,97 | Inputs required by save validation are not marked required or visibly identified. | Set required on animal count/date and group name/count controls, including group choice when needed. |
| `HEAD-003` | 2.4.6 AA | src/pages/Dashboard.tsx:108 | Dashboard content titles use div elements, weakening the heading outline. | Use meaningful H2/H3 headings for recommendation and activity regions. |
| `HEAD-004` | 1.3.1 A | src/pages/Reports.tsx:281 | Reports chart headings need a semantic relationship to their parent sections. | Preserve one H1, use H2 for report sections, and H3 for chart titles. |
| `LANDMARK-001` | 2.4.1 A | src/pages/Home.tsx:404 | Workspace has no skip link for bypassing navigation. | Add a visible-on-focus skip link targeting the main landmark. |
| `LIVE-001` | 4.1.3 AA | src/pages/Dashboard.tsx:39 | Today recommendation changes may not be announced. | Keep a polite status region mounted and announce concise recommendation state and basis, including empty states. |
| `LIVE-002` | 4.1.3 AA | src/pages/Home.tsx:611 | Saving grazing closes the modal without explicit confirmation. | Announce “Grazing event saved for [paddock]” in a persistent polite region. |
| `LIVE-003` | 4.1.3 AA | src/pages/Home.tsx:202; src/components/StatusBar.tsx:13 | Paddock selection and map status changes are not announced. | Announce concise meaningful selection/status changes; avoid frequent progress announcements. |
| `LIVE-004` | 4.1.3 AA | src/pages/Home.tsx:435 | Loading/error states may not be announced through a persistent channel. | Keep status region mounted before loading, announce meaningful delayed states, and expose errors with recovery actions. |
| `LIVE-005` | 4.1.3 AA | src/components/modals/GrazingModal.tsx:211 | A conditional alert region may not announce validation errors reliably. | Keep an empty alert region mounted and update its text on failure; avoid moving focus to the alert itself. |
| `LIVE-STATUS-001` | 4.1.3 AA | docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:171-180 | Recommendation states may change silently for screen-reader users. | Keep a concise status region mounted before changes and update it only for meaningful recommendation changes, including empty states. |
| `NAV-001` | 1.3.1 A | docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:118-129 | State-switched workspace destinations lack a chosen navigation-link or tab pattern. | Use Router links with aria-current for URL destinations, or implement a complete tablist with selection and keyboard behavior. |
| `NAV-001` | 4.1.2 AA | docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:181-184 | The Map/List switch has no defined selected state or keyboard semantics. | Use two native buttons with aria-pressed and visible focus; use tablist only with arrow-key behavior. |
| `NAV-001` | 1.3.1 A | docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:Task 2 | Primary navigation could remain duplicated between Sidebar and TabBar. | Make TabBar the only primary navigation and retain Sidebar as contextual tools. |

### Minor (2)

Each row names the rule, the criterion it fails, where it is, and what to change.

| Rule | WCAG | Location | Problem | Fix |
|---|---|---|---|---|
| `FORM-LABEL-001` | 3.3.2 A | src/components/modals/GrazingModal.tsx:186; src/components/modals/GroupModal.tsx:96 | The “Number” label does not say what is counted. | Use “Number of animals” in both modals. |
| `FORM-SELECT-002` | 3.3.2 A | src/components/modals/GrazingModal.tsx:45-50,175-183 | Manual mode clears animal type but provides no blank prompt. | Add a required empty prompt such as “Choose animal type.” |

## Remediation priorities

Then the 14 remaining blocking findings, in this order:

1. `CHART-001` at src/pages/Analytics.tsx:80. Add a text alternative listing every month and count, or an associated data table.
2. `CONTRAST-001` at src/style.css:786. Use measured text colors at 4.5:1 or higher; reserve muted colors for decorative elements.
3. `CONTRAST-002` at src/style.css:820. Adjust foreground/background and verify every status pill.
4. `CONTRAST-003` at src/pages/Dashboard.tsx:104. Darken the fill or change text color to reach at least 4.5:1 in both themes.
5. `CONTRAST-004` at src/style.css:894. Use a measured foreground with at least 4.5:1 contrast.
6. `CONTRAST-005` at src/style.css:7788. Use a ring with at least 3:1 contrast against adjacent and unfocused states in both themes.
7. `CONTRAST-007` at src/style.css:883. Use a solid or verified gradient with at least 4.5:1 text contrast.
8. `CONTRAST-008` at src/style.css:6804. Make primary field-use controls at least 44 by 44 CSS px, including tabs, toggles, detail actions, and modal controls.
9. `CONTRAST-009` at src/style.css:6804. Use the More disclosure or reflow; verify no horizontal scrolling at 320 and 390 CSS px.
10. `FOCUS-001` at src/style.css:6773-6778; src/pages/Home.tsx:350-361. Remove closed mobile drawer contents from keyboard/accessibility navigation while keeping the desktop sidebar available.
11. `FOCUS-002` at src/components/modals/Modal.tsx:12-32. Use native showModal or implement initial focus, focus containment, background inertness, and focus restoration.
12. `HEAD-001` at src/pages/Dashboard.tsx:63. Use an H1 named Today and keep it consistent with navigation and document.title.
13. `HEAD-002` at docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:Task 2. Keep one Patterns H1, demote child page headings, and mount only the active section.
14. `TITLE-001` at src/pages/Home.tsx:80. Set a unique document.title for each active workspace view.

The remaining 26 moderate and minor findings can follow in normal work.

## What passed

3 checks ran and found nothing.

- Current global CSS provides a visible 3px focus outline for common interactive elements.
- Reduced motion is present; status is not color-only; dark theme has separate tokens; a global focus-visible ring exists.
- The static document declares lang=en; current Analytics and Reports each have one H1 and do not skip heading levels.

## Next steps

1. Fix the 14 blocking findings above, starting with any repeated component.
2. Re-run this audit and check the delta section for regressions.
3. Wire the scan into continuous integration so the next regression is caught before review.

Automated checks find a minority of accessibility barriers. A passing score is a floor, not a guarantee.

## Findings data

The merged findings, embedded so the next run can compute a delta without parsing this document.

```json a11y-findings
{
  "skills": [
    "alt-text-headings",
    "aria-specialist",
    "contrast-master",
    "forms-specialist",
    "keyboard-navigator",
    "live-region-controller"
  ],
  "scope": [
    "docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md",
    "src/components/FieldDetail.tsx",
    "src/components/FieldList.tsx",
    "src/components/Sidebar.tsx",
    "src/components/StatusBar.tsx",
    "src/components/TabBar.tsx",
    "src/components/modals/GrazingModal.tsx",
    "src/components/modals/GroupModal.tsx",
    "src/components/modals/Modal.tsx",
    "src/pages/Analytics.tsx",
    "src/pages/Dashboard.tsx",
    "src/pages/Home.tsx",
    "src/pages/Reports.tsx",
    "src/style.css"
  ],
  "findings": [
    {
      "rule": "CHART-001",
      "wcag": "1.1.1 A",
      "severity": "serious",
      "location": "src/pages/Analytics.tsx:80",
      "summary": "The grazing chart's generic accessible label hides month/count data.",
      "fix": "Add a text alternative listing every month and count, or an associated data table.",
      "evidence": "The chart is exposed as one role=img with a generic label.",
      "foundBy": [
        "alt-text-headings"
      ]
    },
    {
      "rule": "CONTRAST-001",
      "wcag": "1.4.3 AA",
      "severity": "serious",
      "location": "src/style.css:786",
      "summary": "Muted text tokens and overrides fail normal-text contrast on light surfaces.",
      "fix": "Use measured text colors at 4.5:1 or higher; reserve muted colors for decorative elements.",
      "evidence": "Examples measure 2.52:1, 4.02:1, 3.93:1, and 2.54:1.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "CONTRAST-002",
      "wcag": "1.4.3 AA",
      "severity": "serious",
      "location": "src/style.css:820",
      "summary": "The no-history status pill is below normal-text contrast.",
      "fix": "Adjust foreground/background and verify every status pill.",
      "evidence": "#64748b on #f1f5f9 measures 4.34:1.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "CONTRAST-003",
      "wcag": "1.4.3 AA",
      "severity": "serious",
      "location": "src/pages/Dashboard.tsx:104",
      "summary": "White text on the danger tile fails AA.",
      "fix": "Darken the fill or change text color to reach at least 4.5:1 in both themes.",
      "evidence": "White on #c76458 measures 3.89:1.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "CONTRAST-004",
      "wcag": "1.4.3 AA",
      "severity": "serious",
      "location": "src/style.css:894",
      "summary": "The edit detail button text is below AA contrast.",
      "fix": "Use a measured foreground with at least 4.5:1 contrast.",
      "evidence": "#0284c7 on #f0f9ff measures 3.84:1.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "CONTRAST-005",
      "wcag": "1.4.11 AA",
      "severity": "serious",
      "location": "src/style.css:7788",
      "summary": "The focus ring does not reliably contrast on green surfaces.",
      "fix": "Use a ring with at least 3:1 contrast against adjacent and unfocused states in both themes.",
      "evidence": "#5b9c6e against #286747 measures 2.06:1.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "CONTRAST-007",
      "wcag": "1.4.3 AA",
      "severity": "serious",
      "location": "src/style.css:883",
      "summary": "White text on the primary green gradient can fail contrast.",
      "fix": "Use a solid or verified gradient with at least 4.5:1 text contrast.",
      "evidence": "White on #10b981 measures 2.54:1.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "CONTRAST-008",
      "wcag": "2.5.8 AA",
      "severity": "serious",
      "location": "src/style.css:6804",
      "summary": "Mobile navigation and primary controls are below the 44 px field-use target.",
      "fix": "Make primary field-use controls at least 44 by 44 CSS px, including tabs, toggles, detail actions, and modal controls.",
      "evidence": "Mobile toggle and tabs are 38 px high.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "CONTRAST-009",
      "wcag": "1.4.10 AA",
      "severity": "serious",
      "location": "src/style.css:6804",
      "summary": "Mobile primary tabs can be clipped in horizontal overflow.",
      "fix": "Use the More disclosure or reflow; verify no horizontal scrolling at 320 and 390 CSS px.",
      "evidence": "Mobile tab links use overflow-x:auto.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "FOCUS-001",
      "wcag": "2.4.11 AA",
      "severity": "serious",
      "location": "src/style.css:6773-6778; src/pages/Home.tsx:350-361",
      "summary": "The offscreen closed mobile sidebar remains keyboard-focusable.",
      "fix": "Remove closed mobile drawer contents from keyboard/accessibility navigation while keeping the desktop sidebar available.",
      "evidence": "The drawer is translated offscreen but remains mounted.",
      "foundBy": [
        "keyboard-navigator"
      ]
    },
    {
      "rule": "FOCUS-002",
      "wcag": "2.4.3 A",
      "severity": "serious",
      "location": "src/components/modals/Modal.tsx:12-32",
      "summary": "The custom modal does not move or contain focus or restore focus on close.",
      "fix": "Use native showModal or implement initial focus, focus containment, background inertness, and focus restoration.",
      "evidence": "A div with role=dialog only handles Escape.",
      "foundBy": [
        "keyboard-navigator"
      ]
    },
    {
      "rule": "HEAD-001",
      "wcag": "2.4.6 AA",
      "severity": "serious",
      "location": "src/pages/Dashboard.tsx:63",
      "summary": "Renaming Dashboard to Today may leave the visible page title incorrect.",
      "fix": "Use an H1 named Today and keep it consistent with navigation and document.title.",
      "evidence": "The page currently renders Dashboard.",
      "foundBy": [
        "alt-text-headings"
      ]
    },
    {
      "rule": "HEAD-002",
      "wcag": "1.3.1 A",
      "severity": "serious",
      "location": "docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:Task 2",
      "summary": "Patterns may mount multiple H1 headings from Analytics and Reports.",
      "fix": "Keep one Patterns H1, demote child page headings, and mount only the active section.",
      "evidence": "Existing pages each contain an H1.",
      "foundBy": [
        "alt-text-headings"
      ]
    },
    {
      "rule": "TITLE-001",
      "wcag": "2.4.2 A",
      "severity": "serious",
      "location": "src/pages/Home.tsx:80",
      "summary": "SPA workspace changes do not update the document title.",
      "fix": "Set a unique document.title for each active workspace view.",
      "evidence": "The static app title remains while activeTab changes.",
      "foundBy": [
        "alt-text-headings"
      ]
    },
    {
      "rule": "ARIA-STATE-001",
      "wcag": "4.1.2 A",
      "severity": "moderate",
      "location": "src/components/TabBar.tsx:73; src/pages/Home.tsx:82,405-410; src/components/Sidebar.tsx:77,87-89",
      "summary": "The mobile farm-menu toggle lacks expanded state and a controlled sidebar relationship.",
      "fix": "Pass mobileMenuOpen, set aria-expanded, aria-controls with a stable sidebar ID, and an accurate open/close name.",
      "evidence": "The toggle has a static accessible name and no state attributes.",
      "foundBy": [
        "aria-specialist"
      ]
    },
    {
      "rule": "CHART-002",
      "wcag": "1.4.1 A",
      "severity": "moderate",
      "location": "src/pages/Analytics.tsx:91",
      "summary": "Rest compliance status is conveyed by a colored dot without text.",
      "fix": "Include the field status in each row's accessible name or adjacent visible text.",
      "evidence": "Each row shows a colored dot and progress value.",
      "foundBy": [
        "alt-text-headings"
      ]
    },
    {
      "rule": "CONTRAST-006",
      "wcag": "1.4.11 AA",
      "severity": "moderate",
      "location": "src/style.css:4751",
      "summary": "Custom controls remove outlines and use low-alpha focus rings.",
      "fix": "Keep a verified 2-3 px focus-visible indicator in both themes.",
      "evidence": "Some controls use outline:none and pale shadows.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "CONTRAST-010",
      "wcag": "1.4.3 AA",
      "severity": "moderate",
      "location": "src/style.css:1408",
      "summary": "Light-theme placeholder text may fail AA.",
      "fix": "Use a tested placeholder color at 4.5:1 against each input background in both themes.",
      "evidence": "#9aa79d is used for auth placeholders.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "CONTRAST-011",
      "wcag": "n/a",
      "severity": "moderate",
      "location": "docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:235",
      "summary": "The quality gate lacks measurable theme and media-query acceptance cases.",
      "fix": "Check light/dark, forced-colors, prefers-contrast:more, reduced motion, placeholder/border contrast, 320/390 px reflow, and target sizes.",
      "evidence": "The plan names tokens and touch targets without a full verification matrix.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "FOCUS-003",
      "wcag": "2.4.3 A",
      "severity": "moderate",
      "location": "src/components/modals/GrazingModal.tsx:215-222; src/components/modals/Modal.tsx:14-18",
      "summary": "Escape in the nested group dialog also closes the grazing dialog and loses form state.",
      "fix": "Only the topmost dialog handles Escape; return focus to the group trigger and keep the grazing form open.",
      "evidence": "Both dialogs independently listen for document keydown.",
      "foundBy": [
        "keyboard-navigator"
      ]
    },
    {
      "rule": "FOCUS-004",
      "wcag": "2.4.3 A",
      "severity": "moderate",
      "location": "src/components/TabBar.tsx:96-120",
      "summary": "More lacks Escape handling and focus restoration; its focusable backdrop adds an unwanted tab stop.",
      "fix": "Keep focus order within controls, make the backdrop non-focusable, close on Escape, and restore focus to More.",
      "evidence": "Backdrop is a button before the popover controls.",
      "foundBy": [
        "keyboard-navigator"
      ]
    },
    {
      "rule": "FOCUS-005",
      "wcag": "2.4.3 A",
      "severity": "moderate",
      "location": "src/pages/Home.tsx:326-328; docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:181-183",
      "summary": "Cross-view paddock selection does not move focus into the destination.",
      "fix": "Focus the destination or selected-detail heading after navigation.",
      "evidence": "The source view unmounts after activeTab changes.",
      "foundBy": [
        "keyboard-navigator"
      ]
    },
    {
      "rule": "FOCUS-ROUTE-001",
      "wcag": "2.4.3 A",
      "severity": "moderate",
      "location": "src/pages/Home.tsx:326-329; docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:168-185",
      "summary": "Selecting a paddock unmounts the source view without moving focus to the destination.",
      "fix": "After navigation, focus a programmatically focusable Paddocks or selected-detail heading.",
      "evidence": "Current selection changes activeTab and selects after a timeout.",
      "foundBy": [
        "aria-specialist"
      ]
    },
    {
      "rule": "FORM-CHOICE-001",
      "wcag": "4.1.2 A",
      "severity": "moderate",
      "location": "src/components/modals/GrazingModal.tsx:140-165",
      "summary": "Group/manual choice is visually selected but has no programmatic selected state.",
      "fix": "Use native radios in a fieldset and legend; require a choice when multiple groups exist.",
      "evidence": "Selection changes only a CSS class on buttons.",
      "foundBy": [
        "forms-specialist"
      ]
    },
    {
      "rule": "FORM-ERROR-001",
      "wcag": "3.3.1 A",
      "severity": "moderate",
      "location": "src/components/modals/GrazingModal.tsx:66-82,211; src/components/modals/GroupModal.tsx:22-38,104",
      "summary": "Save errors are not associated with invalid controls.",
      "fix": "Give field errors IDs, connect them with aria-describedby, set aria-invalid, and focus the first invalid field after failed save.",
      "evidence": "Both modals render a shared role=alert without field associations.",
      "foundBy": [
        "forms-specialist"
      ]
    },
    {
      "rule": "FORM-REQUIRED-001",
      "wcag": "3.3.2 A",
      "severity": "moderate",
      "location": "src/components/modals/GrazingModal.tsx:187,200,204; src/components/modals/GroupModal.tsx:74-80,97",
      "summary": "Inputs required by save validation are not marked required or visibly identified.",
      "fix": "Set required on animal count/date and group name/count controls, including group choice when needed.",
      "evidence": "Validation is in handlers but required attributes are absent.",
      "foundBy": [
        "forms-specialist"
      ]
    },
    {
      "rule": "HEAD-003",
      "wcag": "2.4.6 AA",
      "severity": "moderate",
      "location": "src/pages/Dashboard.tsx:108",
      "summary": "Dashboard content titles use div elements, weakening the heading outline.",
      "fix": "Use meaningful H2/H3 headings for recommendation and activity regions.",
      "evidence": "Current card titles are div elements.",
      "foundBy": [
        "alt-text-headings"
      ]
    },
    {
      "rule": "HEAD-004",
      "wcag": "1.3.1 A",
      "severity": "moderate",
      "location": "src/pages/Reports.tsx:281",
      "summary": "Reports chart headings need a semantic relationship to their parent sections.",
      "fix": "Preserve one H1, use H2 for report sections, and H3 for chart titles.",
      "evidence": "Current report uses nested H1/H2/H3 headings.",
      "foundBy": [
        "alt-text-headings"
      ]
    },
    {
      "rule": "LANDMARK-001",
      "wcag": "2.4.1 A",
      "severity": "moderate",
      "location": "src/pages/Home.tsx:404",
      "summary": "Workspace has no skip link for bypassing navigation.",
      "fix": "Add a visible-on-focus skip link targeting the main landmark.",
      "evidence": "The workspace starts at navigation without a skip link.",
      "foundBy": [
        "alt-text-headings"
      ]
    },
    {
      "rule": "LIVE-001",
      "wcag": "4.1.3 AA",
      "severity": "moderate",
      "location": "src/pages/Dashboard.tsx:39",
      "summary": "Today recommendation changes may not be announced.",
      "fix": "Keep a polite status region mounted and announce concise recommendation state and basis, including empty states.",
      "evidence": "Dashboard currently renders static KPI content.",
      "foundBy": [
        "live-region-controller"
      ]
    },
    {
      "rule": "LIVE-002",
      "wcag": "4.1.3 AA",
      "severity": "moderate",
      "location": "src/pages/Home.tsx:611",
      "summary": "Saving grazing closes the modal without explicit confirmation.",
      "fix": "Announce “Grazing event saved for [paddock]” in a persistent polite region.",
      "evidence": "onSaved closes the modal and selects the field.",
      "foundBy": [
        "live-region-controller"
      ]
    },
    {
      "rule": "LIVE-003",
      "wcag": "4.1.3 AA",
      "severity": "moderate",
      "location": "src/pages/Home.tsx:202; src/components/StatusBar.tsx:13",
      "summary": "Paddock selection and map status changes are not announced.",
      "fix": "Announce concise meaningful selection/status changes; avoid frequent progress announcements.",
      "evidence": "Selection updates React state and StatusBar renders a plain span.",
      "foundBy": [
        "live-region-controller"
      ]
    },
    {
      "rule": "LIVE-004",
      "wcag": "4.1.3 AA",
      "severity": "moderate",
      "confidence": "medium",
      "location": "src/pages/Home.tsx:435",
      "summary": "Loading/error states may not be announced through a persistent channel.",
      "fix": "Keep status region mounted before loading, announce meaningful delayed states, and expose errors with recovery actions.",
      "evidence": "Current fallbacks are conditionally rendered.",
      "foundBy": [
        "live-region-controller"
      ]
    },
    {
      "rule": "LIVE-005",
      "wcag": "4.1.3 AA",
      "severity": "moderate",
      "location": "src/components/modals/GrazingModal.tsx:211",
      "summary": "A conditional alert region may not announce validation errors reliably.",
      "fix": "Keep an empty alert region mounted and update its text on failure; avoid moving focus to the alert itself.",
      "evidence": "The role=alert element appears only when error text exists.",
      "foundBy": [
        "live-region-controller"
      ]
    },
    {
      "rule": "LIVE-STATUS-001",
      "wcag": "4.1.3 AA",
      "severity": "moderate",
      "confidence": "medium",
      "location": "docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:171-180",
      "summary": "Recommendation states may change silently for screen-reader users.",
      "fix": "Keep a concise status region mounted before changes and update it only for meaningful recommendation changes, including empty states.",
      "evidence": "The plan specifies dynamic states but no announcement mechanism.",
      "foundBy": [
        "aria-specialist"
      ]
    },
    {
      "rule": "NAV-001",
      "wcag": "1.3.1 A",
      "severity": "moderate",
      "confidence": "medium",
      "location": "docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:118-129",
      "summary": "State-switched workspace destinations lack a chosen navigation-link or tab pattern.",
      "fix": "Use Router links with aria-current for URL destinations, or implement a complete tablist with selection and keyboard behavior.",
      "evidence": "Current TabBar uses role=group and aria-current on buttons.",
      "foundBy": [
        "aria-specialist"
      ]
    },
    {
      "rule": "NAV-001",
      "wcag": "4.1.2 AA",
      "severity": "moderate",
      "confidence": "medium",
      "location": "docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:181-184",
      "summary": "The Map/List switch has no defined selected state or keyboard semantics.",
      "fix": "Use two native buttons with aria-pressed and visible focus; use tablist only with arrow-key behavior.",
      "evidence": "The plan names a switch but not its semantics.",
      "foundBy": [
        "keyboard-navigator"
      ]
    },
    {
      "rule": "NAV-001",
      "wcag": "1.3.1 A",
      "severity": "moderate",
      "location": "docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:Task 2",
      "summary": "Primary navigation could remain duplicated between Sidebar and TabBar.",
      "fix": "Make TabBar the only primary navigation and retain Sidebar as contextual tools.",
      "evidence": "Both current components render workspace navigation.",
      "foundBy": [
        "alt-text-headings"
      ]
    },
    {
      "rule": "FORM-LABEL-001",
      "wcag": "3.3.2 A",
      "severity": "minor",
      "location": "src/components/modals/GrazingModal.tsx:186; src/components/modals/GroupModal.tsx:96",
      "summary": "The “Number” label does not say what is counted.",
      "fix": "Use “Number of animals” in both modals.",
      "evidence": "Both count fields use the generic label.",
      "foundBy": [
        "forms-specialist"
      ]
    },
    {
      "rule": "FORM-SELECT-002",
      "wcag": "3.3.2 A",
      "severity": "minor",
      "location": "src/components/modals/GrazingModal.tsx:45-50,175-183",
      "summary": "Manual mode clears animal type but provides no blank prompt.",
      "fix": "Add a required empty prompt such as “Choose animal type.”",
      "evidence": "The select has only animal-type options.",
      "foundBy": [
        "forms-specialist"
      ]
    }
  ],
  "passed": [
    "Current global CSS provides a visible 3px focus outline for common interactive elements.",
    "Reduced motion is present; status is not color-only; dark theme has separate tokens; a global focus-visible ring exists.",
    "The static document declares lang=en; current Analytics and Reports each have one H1 and do not skip heading levels."
  ],
  "notes": [],
  "counts": {
    "critical": 0,
    "serious": 14,
    "moderate": 24,
    "minor": 2
  },
  "components": [],
  "score": 45,
  "grade": "F",
  "penalty": 117.6,
  "checks": 43,
  "generated": "2026-12-07",
  "template": "markdown"
}
```
