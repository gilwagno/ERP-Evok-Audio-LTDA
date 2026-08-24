# QWEN REMEDIATION TASK

Finding ID: `AUD-AUTHN-01` / CASE-005
Severity: HIGH
Audit commit: `c1311a6f76b512fef893f7e60d934179cae3409f`
Affected domain: JWT secret configuration and container startup

## Current Behavior And Evidence

Current `main` contains commit `7009f03` with a partial fail-fast guard. However `docker-compose.yml` still exposes a usable-looking default JWT secret, and `runtimeEnv.ts` rejects weak values only in production. Archived CASE-005 commits `abef59ba`, `2a100494` and `7b06404b` are not integrated.

## Required Correction

Remove any versioned usable JWT secret/default from runtime configuration. Reject configured weak, short or placeholder secrets in every relevant runtime mode while preserving legitimate tools that do not issue/verify tokens. Align examples and CI with the contract.

## Acceptance Criteria

- Docker/compose files do not supply a usable JWT signing secret by default.
- Weak, short and placeholder configured secrets fail deterministically in the intended modes.
- A valid generated secret succeeds.
- CI/examples never reintroduce a usable default.
- Regression tests cover all claims without reading or emitting real secrets.

## Validation

Run targeted JWT/env tests, `npm run typecheck`, `npm test -- --runInBand tests/unit`, and `npm run scan:secrets`.

## Allowed Files

Runtime environment config, compose/example/CI configuration, and JWT/env regression tests.

## Must Not Change

Token claims, authorization policy, real credentials, unrelated deployment topology.

## Return Format

Files changed, root cause, correction, tests executed/results, known limitations, ready for external retest YES/NO.
