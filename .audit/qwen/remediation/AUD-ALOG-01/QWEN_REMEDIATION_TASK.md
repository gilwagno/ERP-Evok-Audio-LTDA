# QWEN REMEDIATION TASK

Finding ID: `AUD-ALOG-01` items A/B / CASE-004
Severity: HIGH
Audit commit: `c1311a6f76b512fef893f7e60d934179cae3409f`
Affected domain: employee and item audit trails

## Current Behavior And Evidence

`employeeController.remove` performs employee deactivation without `logAction`. `itemController.inactivate` calls `logAction`, but passes the UUID item ID to an audit field historically recorded as numeric; this must be checked against the actual audit model/persistence contract. Archived remediation commits `fe60f911` and `a44f25bf` are not integrated in current `main`.

## Required Correction

Ensure successful employee deactivation and item inactivation create durable, attributable audit records without breaking the API contract. Audit identity must remain queryable and must not fail silently for UUID-backed entities.

## Acceptance Criteria

- Successful employee deactivation records actor, action, entity and relevant before/after state.
- Successful item inactivation records the same without invalid UUID-to-numeric persistence.
- Not-found and rejected operations do not create a successful-action audit record.
- Regression tests cover success, negative path and persistence contract.

## Validation

Run targeted unit/integration tests, `npm run typecheck`, and the audit coverage guard.

## Allowed Files

Employee/item controllers, audit service/model only if required, and related tests.

## Must Not Change

Authorization semantics, unrelated audit modules, production data.

## Return Format

Files changed, root cause, correction, tests executed/results, known limitations, ready for external retest YES/NO.
