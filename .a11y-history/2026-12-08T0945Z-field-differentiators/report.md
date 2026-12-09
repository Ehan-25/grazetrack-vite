# Web Accessibility Audit

An audit of web content, run on 2026-12-08. Read the executive summary for the verdict, the priorities section for what to do first, and the findings tables for detail.

## Metadata

What was audited, with what, and under which settings.

| Field | Value |
|---|---|
| Date | 2026-12-08 |
| Scope | 1 item |
| Skills run | design-system-auditor |
| Tooling | node v26.14.0, a11y-mcp-server 7.1.0 |
| Scan configuration | defaults, no config file found |
| Checks counted | 10 |

Audited:

- `docs/superpowers/specs/2026-12-08-grazetrack-field-dairy-differentiators-design.md — Visual direction; Accessibility and clutter guardrails`

## Executive summary

Pass. No critical or serious findings.

The headline numbers for this run.

| Measure | Value |
|---|---|
| Score | 100 out of 100 |
| Grade | A |
| Findings | 0 |
| Blocking (critical plus serious) | 0 |
| Verdict | Pass |

## Severity breakdown

Counts by severity, highest impact first.

| Severity | Count | What it means |
|---|---:|---|
| critical | 0 | Blocks a person from completing the task |
| serious | 0 | Major barrier with a difficult workaround |
| moderate | 0 | Real friction, workaround exists |
| minor | 0 | Noticeable but rarely blocking |

## Findings

No findings. Every check listed under "What passed" ran and came back clean.

## Remediation priorities

Nothing to remediate.

## What passed

6 checks ran and found nothing.

- Deep soil text on Leaf: 11.42:1; Chalk on Pasture ink: 11.76:1; both specified primary-action pairs exceed the 4.5:1 text criterion.
- Map-line strokes are specified as 8px Pasture ink casing, 5px Chalk keyline, and 3px Fence ochre center; the label’s light- and dark-mode text/surface pairs are specified with a 4.5:1 minimum.
- Markdown accessibility scan found no issues.
- Pasture ink focus on Paper: 10.5:1; Fence ochre focus on Deep soil: 8.07:1; both specified pairs exceed the 3:1 focus-indicator contrast criterion.
- Pasture ink on Paper: 10.5:1; Chalk on Deep soil: 17.6:1; both specified label pairs exceed the 4.5:1 text criterion.
- The 48×48 CSS-pixel target requirement explicitly covers map zoom, tool/view toggles, area input, line adjustment, water confirmation, and save/cancel/close actions; map gestures must have an equivalent operable control or list alternative.

## Needs a human

Items a skill could not decide, or could not check automatically.

- **design-system-auditor**: Design-document review only; rendered UI and target dimensions were not tested.
- **design-system-auditor**: During implementation, verify line-casing contrast across actual basemap imagery and focus-indicator contrast against actual adjacent surfaces in each theme; measure target sizes for every map control.

## Next steps

1. Keep the current checks in continuous integration so this does not regress.
2. Re-audit when the interface changes materially, or quarterly.
3. Confirm the automated result with a manual screen reader and keyboard pass.

Automated checks find a minority of accessibility barriers. A passing score is a floor, not a guarantee.

## Findings data

The merged findings, embedded so the next run can compute a delta without parsing this document.

```json a11y-findings
{
  "skills": [
    "design-system-auditor"
  ],
  "scope": [
    "docs/superpowers/specs/2026-12-08-grazetrack-field-dairy-differentiators-design.md — Visual direction; Accessibility and clutter guardrails"
  ],
  "findings": [],
  "passed": [
    "Deep soil text on Leaf: 11.42:1; Chalk on Pasture ink: 11.76:1; both specified primary-action pairs exceed the 4.5:1 text criterion.",
    "Map-line strokes are specified as 8px Pasture ink casing, 5px Chalk keyline, and 3px Fence ochre center; the label’s light- and dark-mode text/surface pairs are specified with a 4.5:1 minimum.",
    "Markdown accessibility scan found no issues.",
    "Pasture ink focus on Paper: 10.5:1; Fence ochre focus on Deep soil: 8.07:1; both specified pairs exceed the 3:1 focus-indicator contrast criterion.",
    "Pasture ink on Paper: 10.5:1; Chalk on Deep soil: 17.6:1; both specified label pairs exceed the 4.5:1 text criterion.",
    "The 48×48 CSS-pixel target requirement explicitly covers map zoom, tool/view toggles, area input, line adjustment, water confirmation, and save/cancel/close actions; map gestures must have an equivalent operable control or list alternative."
  ],
  "notes": [
    {
      "skill": "design-system-auditor",
      "note": "Design-document review only; rendered UI and target dimensions were not tested."
    },
    {
      "skill": "design-system-auditor",
      "note": "During implementation, verify line-casing contrast across actual basemap imagery and focus-indicator contrast against actual adjacent surfaces in each theme; measure target sizes for every map control."
    }
  ],
  "counts": {
    "critical": 0,
    "serious": 0,
    "moderate": 0,
    "minor": 0
  },
  "components": [],
  "score": 100,
  "grade": "A",
  "penalty": 0,
  "checks": 10,
  "generated": "2026-12-08",
  "template": "web"
}
```
