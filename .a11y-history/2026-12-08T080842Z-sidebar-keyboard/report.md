# Web Accessibility Audit

An audit of web content, run on 2026-12-08. Read the executive summary for the verdict, the priorities section for what to do first, and the findings tables for detail.

## Metadata

What was audited, with what, and under which settings.

| Field | Value |
|---|---|
| Date | 2026-12-08 |
| Scope | 3 items |
| Skills run | keyboard-navigator |
| Tooling | node v26.14.0, a11y-mcp-server 7.1.0 |
| Scan configuration | defaults, no config file found |
| Checks counted | 10 |

Audited:

- `docs/superpowers/specs/2026-12-08-grazetrack-field-dairy-differentiators-design.md`
- `src/components/Sidebar.tsx`
- `src/style.css`

## Executive summary

Pass. No critical or serious findings.

The headline numbers for this run.

| Measure | Value |
|---|---|
| Score | 92 out of 100 |
| Grade | A |
| Findings | 2 |
| Blocking (critical plus serious) | 0 |
| Verdict | Pass |

## Severity breakdown

Counts by severity, highest impact first.

| Severity | Count | What it means |
|---|---:|---|
| critical | 0 | Blocks a person from completing the task |
| serious | 0 | Major barrier with a difficult workaround |
| moderate | 2 | Real friction, workaround exists |
| minor | 0 | Noticeable but rarely blocking |

## Findings

2 findings, ordered by severity then by rule.

### Moderate (2)

Each row names the rule, the criterion it fails, where it is, and what to change.

| Rule | WCAG | Location | Problem | Fix |
|---|---|---|---|---|
| `KEYBOARD-CONTROLS-001` | 2.1.1 A | src/style.css:4031 | On mobile, a collapsed sidebar hides the close button while the collapse button is also hidden. | Keep the mobile close button displayed when the sidebar is collapsed on mobile, or clear the desktop collapsed state at mobile widths. |
| `KEYBOARD-FOCUS-001` | 2.4.3 A | docs/superpowers/specs/2026-12-08-grazetrack-field-dairy-differentiators-design.md:125 | Auto-opening Selected paddock can close Paddocks while focus remains on the activated field control inside it. | When selection auto-opens Selected paddock, move focus to its summary if the closing disclosure contains focus, or avoid closing that disclosure until focus can move to a visible, operable element. |

## Remediation priorities

The remaining 2 moderate and minor findings can follow in normal work.

## What passed

2 checks ran and found nothing.

- Native summary elements provide keyboard-operable disclosure controls; sidebar summaries have visible focus styling.
- The mobile close and desktop collapse buttons are outside the details sections and are not affected by disclosure grouping when visible.

## Needs a human

Items a skill could not decide, or could not check automatically.

- **keyboard-navigator**: The exclusive accordion behavior is described in the spec but is not implemented in the scoped JSX.
- **keyboard-navigator**: No runtime keyboard testing was performed.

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
    "keyboard-navigator"
  ],
  "scope": [
    "docs/superpowers/specs/2026-12-08-grazetrack-field-dairy-differentiators-design.md",
    "src/components/Sidebar.tsx",
    "src/style.css"
  ],
  "findings": [
    {
      "rule": "KEYBOARD-CONTROLS-001",
      "wcag": "2.1.1 A",
      "severity": "moderate",
      "confidence": "high",
      "location": "src/style.css:4031",
      "summary": "On mobile, a collapsed sidebar hides the close button while the collapse button is also hidden.",
      "fix": "Keep the mobile close button displayed when the sidebar is collapsed on mobile, or clear the desktop collapsed state at mobile widths.",
      "evidence": ".sidebar.sb-hidden .sb-mobile-close { display: none; } overrides the mobile display rule; .sb-collapse-btn is hidden at mobile widths.",
      "foundBy": [
        "keyboard-navigator"
      ]
    },
    {
      "rule": "KEYBOARD-FOCUS-001",
      "wcag": "2.4.3 A",
      "severity": "moderate",
      "confidence": "high",
      "location": "docs/superpowers/specs/2026-12-08-grazetrack-field-dairy-differentiators-design.md:125",
      "summary": "Auto-opening Selected paddock can close Paddocks while focus remains on the activated field control inside it.",
      "fix": "When selection auto-opens Selected paddock, move focus to its summary if the closing disclosure contains focus, or avoid closing that disclosure until focus can move to a visible, operable element.",
      "evidence": "Selected paddock may open automatically and close the previously open section.",
      "foundBy": [
        "keyboard-navigator"
      ]
    }
  ],
  "passed": [
    "Native summary elements provide keyboard-operable disclosure controls; sidebar summaries have visible focus styling.",
    "The mobile close and desktop collapse buttons are outside the details sections and are not affected by disclosure grouping when visible."
  ],
  "notes": [
    {
      "skill": "keyboard-navigator",
      "note": "The exclusive accordion behavior is described in the spec but is not implemented in the scoped JSX."
    },
    {
      "skill": "keyboard-navigator",
      "note": "No runtime keyboard testing was performed."
    }
  ],
  "counts": {
    "critical": 0,
    "serious": 0,
    "moderate": 2,
    "minor": 0
  },
  "components": [],
  "score": 92,
  "grade": "A",
  "penalty": 4,
  "checks": 10,
  "generated": "2026-12-08",
  "template": "web"
}
```
