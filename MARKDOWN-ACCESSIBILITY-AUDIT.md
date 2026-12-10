# Markdown Accessibility Audit

An audit of markdown documentation, run on 2026-12-10. Read the executive summary for the verdict, the priorities section for what to do first, and the findings tables for detail.

## Metadata

What was audited, with what, and under which settings.

| Field | Value |
|---|---|
| Date | 2026-12-10 |
| Scope | 1 item |
| Skills run | markdown-scanner |
| Tooling | node v26.14.0, a11y-mcp-server 7.1.0 |
| Scan configuration | defaults, no config file found |
| Checks counted | 11 |

Audited:

- `/home/ehan/Downloads/grazetrack-vite(1) (2)/grazetrack-vite/docs/superpowers/specs/2026-12-10-release-security-remediation-design.md`

## Executive summary

Pass. No critical or serious findings.

The headline numbers for this run.

| Measure | Value |
|---|---|
| Score | 97 out of 100 |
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
| moderate | 0 | Real friction, workaround exists |
| minor | 2 | Noticeable but rarely blocking |

## Findings

2 findings, ordered by severity then by rule.

### Minor (2)

Each row names the rule, the criterion it fails, where it is, and what to change.

| Rule | WCAG | Location | Problem | Fix |
|---|---|---|---|---|
| `PLAIN-001` | n/a | docs/superpowers/specs/2026-12-10-release-security-remediation-design.md:5 | The specialized term OAuth is used without explanation on first use. | Expand OAuth as Open Authorization (OAuth) at first use or add a brief definition. |
| `PLAIN-001` | n/a | docs/superpowers/specs/2026-12-10-release-security-remediation-design.md:9 | The specialized term lockfile is used without explanation on first use. | Briefly define lockfile on first use, such as a file that records exact dependency versions. |

## Remediation priorities

The remaining 2 moderate and minor findings can follow in normal work.

## Delta tracking

Movement since the previous report.

| Change | Count |
|---|---:|
| Fixed | 0 |
| New | 2 |
| Persistent | 0 |
| Regressed | 0 |

Score moved from 100 to 97.

## What passed

9 checks ran and found nothing.

- Domain 1: Descriptive Links
- Domain 2: Image Alt Text
- Domain 3: Heading Hierarchy
- Domain 4: Table Accessibility
- Domain 5: Emoji
- Domain 6: Mermaid and ASCII Diagrams
- Domain 7: Em-Dash and En-Dash Normalization
- Domain 8: Anchor Link Validation
- Domain 9: Plain Language and List Structure

## Needs a human

Items a skill could not decide, or could not check automatically.

- **markdown-scanner**: Markdownlint reported five MD013 line-length violations on lines 5, 9, 13, 14, and 18; MD013 is not mapped to an accessibility domain in the scanner instructions.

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
    "/home/ehan/Downloads/grazetrack-vite(1) (2)/grazetrack-vite/docs/superpowers/specs/2026-12-10-release-security-remediation-design.md"
  ],
  "findings": [
    {
      "rule": "PLAIN-001",
      "wcag": "n/a",
      "severity": "minor",
      "confidence": "medium",
      "location": "docs/superpowers/specs/2026-12-10-release-security-remediation-design.md:5",
      "summary": "The specialized term OAuth is used without explanation on first use.",
      "fix": "Expand OAuth as Open Authorization (OAuth) at first use or add a brief definition.",
      "evidence": "unsafe Microsoft OAuth account matching",
      "foundBy": [
        "markdown-scanner"
      ]
    },
    {
      "rule": "PLAIN-001",
      "wcag": "n/a",
      "severity": "minor",
      "confidence": "medium",
      "location": "docs/superpowers/specs/2026-12-10-release-security-remediation-design.md:9",
      "summary": "The specialized term lockfile is used without explanation on first use.",
      "fix": "Briefly define lockfile on first use, such as a file that records exact dependency versions.",
      "evidence": "consistent lockfile",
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
    "Domain 8: Anchor Link Validation",
    "Domain 9: Plain Language and List Structure"
  ],
  "notes": [
    {
      "skill": "markdown-scanner",
      "note": "Markdownlint reported five MD013 line-length violations on lines 5, 9, 13, 14, and 18; MD013 is not mapped to an accessibility domain in the scanner instructions."
    }
  ],
  "counts": {
    "critical": 0,
    "serious": 0,
    "moderate": 0,
    "minor": 2
  },
  "components": [],
  "score": 97,
  "grade": "A",
  "penalty": 1.4,
  "checks": 11,
  "generated": "2026-12-10",
  "template": "markdown"
}
```
