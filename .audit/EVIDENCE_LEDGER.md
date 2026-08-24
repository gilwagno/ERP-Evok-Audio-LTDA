# Evidence Ledger - ERP EVOK Audit Resume

| Evidence ID | Level | Commit | Source | Observed | Verdict |
|---|---|---|---|---|---|
| EVD-20260824-017 | E2 | `e6e9d755` | `npm run typecheck`; `npm test -- --runInBand tests/unit` | Typecheck passed; 183 suites and 1.970 tests passed. | Baseline unit-tested. |
| EVD-20260824-018 | E1 | `e6e9d755` | `git status --short --branch`; `git branch -r`; `git worktree list` | Worktree clean; only local and remote `main`; one worktree. | Clean baseline for audit continuation. |
| EVD-20260824-019 | E1 | N/A | `audit/runs/ERP-LEGACY-001-AUD-001/50-verdict/AUDIT_VERDICT.md`; case retest artifacts | Historic verdict and selective retests are preserved, but archived branch patches are not integrated in current `main`. | Reconciliation required before closure claims apply to current baseline. |
| EVD-20260824-020 | E1 | Working tree after Qwen R1 | `git status` showed only `QWEN_REMEDIATION_RESULT.md`; scoped diff and diff stat showed no script or test changes. | `AUD-PROC-CUSTODIA-01` R1 rejected; R2 required. |
