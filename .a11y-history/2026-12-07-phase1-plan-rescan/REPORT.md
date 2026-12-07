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
| Checks counted | 11 |

Audited:

- `docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md`

## Executive summary

Pass. No critical or serious findings.

The headline numbers for this run.

| Measure | Value |
|---|---|
| Score | 95 out of 100 |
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
| moderate | 1 | Real friction, workaround exists |
| minor | 1 | Noticeable but rarely blocking |

## Findings

2 findings, ordered by severity then by rule.

### Moderate (1)

Each row names the rule, the criterion it fails, where it is, and what to change.

| Rule | WCAG | Location | Problem | Fix |
|---|---|---|---|---|
| `MD-BOLD-HEADING` | 1.3.1 A | docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:59 | Standalone bold labels are used instead of Markdown heading semantics. | Convert structural labels such as Files and Interfaces to appropriate heading levels, while keeping inline metadata in bold. |

### Minor (1)

Each row names the rule, the criterion it fails, where it is, and what to change.

| Rule | WCAG | Location | Problem | Fix |
|---|---|---|---|---|
| `PLAIN-TECHNICAL-JARGON` | n/a | docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:239 | The NDVI abbreviation is introduced without an explanation. | Explain NDVI on first use, for example: normalized difference vegetation index (NDVI). |

## Remediation priorities

The remaining 2 moderate and minor findings can follow in normal work.

## What passed

9 checks ran and found nothing.

- Domain 1: Descriptive Links
- Domain 2: Image Alt Text
- Domain 3: Heading Hierarchy
- Domain 4: Table Accessibility
- Domain 5: Emoji
- Domain 6: Mermaid and ASCII Diagrams
- Domain 7: Em-Dash and En-Dash Normalization
- Domain 8: Anchor Links
- Domain 9: Plain Language and List Structure

## Needs a human

Items a skill could not decide, or could not check automatically.

- **markdown-scanner**: Emoji preference was remove-all; no emoji occurrences were found.
- **markdown-scanner**: No Markdown tables, diagrams, links, anchors, em dashes, en dashes, or markdownlint violations were found.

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
  "findings": [
    {
      "rule": "MD-BOLD-HEADING",
      "wcag": "1.3.1 A",
      "severity": "moderate",
      "location": "docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:59",
      "summary": "Standalone bold labels are used instead of Markdown heading semantics.",
      "fix": "Convert structural labels such as Files and Interfaces to appropriate heading levels, while keeping inline metadata in bold.",
      "evidence": "**Files:** and **Interfaces:**",
      "foundBy": [
        "markdown-scanner"
      ]
    },
    {
      "rule": "PLAIN-TECHNICAL-JARGON",
      "wcag": "n/a",
      "severity": "minor",
      "location": "docs/superpowers/plans/2026-12-07-grazetrack-phase-1.md:239",
      "summary": "The NDVI abbreviation is introduced without an explanation.",
      "fix": "Explain NDVI on first use, for example: normalized difference vegetation index (NDVI).",
      "evidence": "NDVI updates",
      "foundBy": [
        "markdown-scanner"
      ]
    }
  ],
  "passed": [
    "Domain 1: Descriptive Links",
    "Domain 2: Image Alt Text",
    "Domain 3: Heading Hierarchy",
    "Domain 4: Table Accessibility",
    "Domain 5: Emoji",
    "Domain 6: Mermaid and ASCII Diagrams",
    "Domain 7: Em-Dash and En-Dash Normalization",
    "Domain 8: Anchor Links",
    "Domain 9: Plain Language and List Structure"
  ],
  "notes": [
    {
      "skill": "markdown-scanner",
      "note": "Emoji preference was remove-all; no emoji occurrences were found."
    },
    {
      "skill": "markdown-scanner",
      "note": "No Markdown tables, diagrams, links, anchors, em dashes, en dashes, or markdownlint violations were found."
    }
  ],
  "counts": {
    "critical": 0,
    "serious": 0,
    "moderate": 1,
    "minor": 1
  },
  "components": [],
  "score": 95,
  "grade": "A",
  "penalty": 3,
  "checks": 11,
  "generated": "2026-12-07",
  "template": "markdown"
}
```
