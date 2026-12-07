# Markdown Accessibility Audit

An audit of markdown documentation, run on 2026-12-07. Read the executive summary for the verdict, the priorities section for what to do first, and the findings tables for detail.

## Metadata

What was audited, with what, and under which settings.

| Field | Value |
|---|---|
| Date | 2026-12-07 |
| Scope | 1 item |
| Skills run | markdown-scanner |
| Tooling | node v26.14.0, a11y-mcp-server 7.1.0 |
| Scan configuration | defaults, no config file found |
| Checks counted | 10 |

Audited:

- `docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md`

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

9 checks ran and found nothing.

- Domain 1: Descriptive Links (WCAG 2.4.4)
- Domain 2: Image Alt Text (WCAG 1.1.1)
- Domain 3: Heading Hierarchy (WCAG 1.3.1 / 2.4.6)
- Domain 4: Table Accessibility (WCAG 1.3.1)
- Domain 5: Emoji (WCAG 1.3.3 / Cognitive)
- Domain 6: Mermaid / ASCII Diagrams (WCAG 1.1.1 / 1.3.1)
- Domain 7: Em-Dash and En-Dash Normalization (Cognitive)
- Domain 8: Anchor Links (WCAG 2.4.4)
- Domain 9: Plain Language and List Structure (Cognitive)

## Needs a human

Items a skill could not decide, or could not check automatically.

- **markdown-scanner**: markdownlint-cli2 reported 0 issues.
- **markdown-scanner**: Standalone horizontal rules and inline code were excluded from dash checks.
- **markdown-scanner**: No Markdown links or internal anchors were present.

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
    "markdown-scanner"
  ],
  "scope": [
    "docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md"
  ],
  "findings": [],
  "passed": [
    "Domain 1: Descriptive Links (WCAG 2.4.4)",
    "Domain 2: Image Alt Text (WCAG 1.1.1)",
    "Domain 3: Heading Hierarchy (WCAG 1.3.1 / 2.4.6)",
    "Domain 4: Table Accessibility (WCAG 1.3.1)",
    "Domain 5: Emoji (WCAG 1.3.3 / Cognitive)",
    "Domain 6: Mermaid / ASCII Diagrams (WCAG 1.1.1 / 1.3.1)",
    "Domain 7: Em-Dash and En-Dash Normalization (Cognitive)",
    "Domain 8: Anchor Links (WCAG 2.4.4)",
    "Domain 9: Plain Language and List Structure (Cognitive)"
  ],
  "notes": [
    {
      "skill": "markdown-scanner",
      "note": "markdownlint-cli2 reported 0 issues."
    },
    {
      "skill": "markdown-scanner",
      "note": "Standalone horizontal rules and inline code were excluded from dash checks."
    },
    {
      "skill": "markdown-scanner",
      "note": "No Markdown links or internal anchors were present."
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
  "generated": "2026-12-07",
  "template": "markdown"
}
```
