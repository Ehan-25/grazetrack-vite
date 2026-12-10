

# Release security remediation design

## Intent

Prepare the app for sharing by fixing the identified CSV formula injection, unsafe Microsoft Open Authorization (OAuth) account matching, and vulnerable dependency versions.

## Goals and non-goals

Neutralize spreadsheet formula prefixes in both CSV exports, retain Microsoft sign-in while preventing account takeover through unverified email matching, and update vulnerable packages with a consistent lockfile (a file recording exact dependency versions). Do not redesign authentication, upgrade unrelated packages, or claim production configuration is verified.

## Approaches

1. Make minimal, targeted fixes: escape formula-leading CSV values; link Microsoft identities only with trusted verification or an authenticated account-link step; update vulnerable dependency versions and lockfile. This preserves current product behavior where safely possible and is the selected approach.
2. Disable Microsoft sign-in and linking, and defer all dependency upgrades to a broader maintenance change. This reduces immediate OAuth ambiguity but removes a sign-in option and leaves known dependency advisories.

## Constraints and verification

Follow existing project conventions. Add focused regression tests for CSV exports and OAuth linking, then run tests, build, lint, and the dependency audit. Production Supabase policies, OAuth settings, and hosting headers still require deployment-side verification.
