# QWEN REMEDIATION TASK

Finding ID: `AUD-PROC-CUSTODIA-01` / CASE-003
Severity: HIGH
Audit commit: `c1311a6f76b512fef893f7e60d934179cae3409f`
Affected domain: operational scripts and database custody

## Current Behavior And Evidence

`server/scripts/apply-pending-migrations.cjs` documents that it has no environment guard and defaults to `erp_evok_audio`. `server/scripts/criar-aprovador.cjs` also defaults to that database. Current `main` does not contain the archived CASE-003 remediation commits `d4c166e9` and `80505063`.

## Required Correction

Implement fail-closed protection for destructive or production-adjacent scripts. Non-production execution must require an explicit target that is demonstrably test/CI-safe. Production execution, if supported, must require explicit human confirmation and must never be selected silently by defaults.

## Acceptance Criteria

- Missing or unsafe target fails before connecting to the database.
- Test/CI targets are accepted only under an explicit, documented policy.
- Production-target execution requires explicit operator confirmation.
- Existing legitimate operational workflow remains documented.
- Regression tests prove each reject and accept path without contacting a real database.

## Validation

Run targeted unit/script tests, `npm run typecheck`, and affected unit tests.

## Allowed Files

`server/scripts/apply-pending-migrations.cjs`, `server/scripts/criar-aprovador.cjs`, related script tests and documentation.

## Must Not Change

Production database data, migrations, unrelated runtime behavior, secrets.

## Return Format

Files changed, root cause, correction, tests executed/results, known limitations, ready for external retest YES/NO.
