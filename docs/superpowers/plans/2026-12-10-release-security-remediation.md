# Release Security Remediation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the reported CSV injection and Microsoft email-linking risks and remove known vulnerable dependencies before sharing the app.

**Architecture:** Add one CSV-cell serializer used by both export functions. Make OAuth account matching provider-specific so Microsoft email claims alone cannot link an identity to an existing account. Apply non-breaking dependency updates and scoped patched overrides for Workbox's vulnerable transitive packages.

**Tech Stack:** TypeScript, Vitest, Django REST Framework tests, npm, Vite, Workbox.

**Spec:** `docs/superpowers/specs/2026-12-10-release-security-remediation-design.md`

## Global Constraints

- Preserve the existing CSV shape for ordinary values and escape spreadsheet formula prefixes in both CSV exports.
- Do not auto-link a Microsoft identity to an existing account by email alone; preserve logins for already-linked provider subjects.
- Do not use `npm audit fix --force`; its proposed PWA downgrade conflicts with the installed Vite peer range and changes many unrelated packages.
- Keep the package manifest and lockfile consistent, and verify all package overrides with the production build and dependency audit.

## Review Focus

- Formula-leading text in either CSV export must be emitted as text, not an executable spreadsheet formula. Test prefixes `=`, `+`, `-`, `@`, tab, and carriage return in both exporters.
- Ordinary CSV values containing quotes, commas, or newlines must retain valid quoting. Test escaped quotes in the shared serializer through exported CSV.
- A Microsoft claim with `email_verified: true` must not link a new provider subject to an existing account. Test that the callback rejects it and creates no SocialAccount.
- A previously linked Microsoft subject must continue to resolve to its linked user. Test this existing-identity path.
- The patched Workbox dependency overrides must still generate the service worker. Verify with the production build and a clean `npm audit`.

---

### Task 1: Neutralize CSV Formula Injection

**Files:**
- Modify: `src/lib/export.ts`
- Create: `src/lib/export.test.ts`

**Interfaces:**
- Produces: `csvCell(value: string | number): string`, used by both CSV exporters.

- [ ] **Step 1: Add failing tests** for both exported CSVs with strings beginning with each formula prefix (`=`, `+`, `-`, `@`, tab, and carriage return); assert a leading apostrophe is inside the quoted cell.
- [ ] **Step 2: Run** `npm test -- src/lib/export.test.ts`; confirm the new cases fail before the fix.
- [ ] **Step 3: Implement** `csvCell(value: string | number): string` in `src/lib/export.ts`. Preserve current unquoted numeric cells; for string cells, prefix formula-leading values with an apostrophe, then escape quotes and wrap in CSV quotes. Use the helper in both row serializers.
- [ ] **Step 4: Add and run** regression coverage for ordinary quotes and commas in both exports. Run `npm test -- src/lib/export.test.ts`; expect all focused cases to pass.

### Task 2: Restrict Microsoft Email Matching

**Files:**
- Modify: `backend/farmdata/views.py`
- Modify: `backend/farmdata/tests.py`

**Interfaces:**
- Consumes: `user_from_oauth(provider, claims)`.
- Produces: Existing linked identities still resolve by provider and immutable subject; email matching of existing users trusts only the provider's documented verified-email claim.

- [ ] **Step 1: Add a failing test** where an existing user and an unlinked Microsoft subject share an email and the claims include `email_verified: true`; assert `user_from_oauth` rejects the match and creates no SocialAccount.
- [ ] **Step 2: Run** `python manage.py test farmdata.tests.FarmDataApiTests.test_google_oauth_links_existing_account_only_for_verified_email` from `backend`; confirm the new Microsoft case fails.
- [ ] **Step 3: Implement** provider-specific verification in `backend/farmdata/views.py`: only accept Google's verified-email claim for email-based linking; reject Microsoft email collisions unless the provider subject is already linked. Keep existing linked-subject behavior unchanged.
- [ ] **Step 4: Add and run** a test confirming an already-linked Microsoft subject still returns its linked user. Run `python manage.py test farmdata` from `backend`; expect the suite to pass.

### Task 3: Patch Vulnerable Dependency Tree

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`

**Interfaces:**
- Produces: Patched runtime and development dependency tree without the forced PWA downgrade.

- [ ] **Step 1: Apply** `npm audit fix` for semver-compatible updates.
- [ ] **Step 2: Add scoped npm overrides** under `workbox-build` for patched `glob@15.0.3` and `minimatch@11.0.12`; regenerate the lockfile with `npm install`.
- [ ] **Step 3: Verify** `npm ls workbox-build glob minimatch` resolves only the patched versions under Workbox.
- [ ] **Step 4: Run** `npm audit`; expect zero vulnerabilities. If the overrides break Workbox's public API or the PWA build, stop and report the incompatibility rather than downgrading the plugin or changing unrelated dependencies.

### Task 4: Release Verification

**Files:**
- No additional files.

- [ ] **Step 1: Run** `npm test`; expect the full Vitest suite to pass.
- [ ] **Step 2: Run** `npm run build`; expect TypeScript and Vite production build, including service-worker generation, to pass.
- [ ] **Step 3: Run** `npm run lint`; resolve only warnings introduced by these changes.
- [ ] **Step 4: Run** `python manage.py test farmdata` from `backend`; expect all backend tests to pass.
