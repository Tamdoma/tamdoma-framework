# Implementation report: formspark-proof-upload-field

## Changed files

- `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` (efb654cb7): added `file_upload_field?: string` to `FormKeyExpect` (:235) and one gated equality check at the end of the `verifyFormKeys` per-entry loop, pushing `upload-field-mismatch: <key> expected <x>, got <y>` (plan D1–D3).
- `.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts` (a4937af2): added `FORM_KEYS_YAML_UPLOAD` fixture and two tests committed red-first during plan.synthesis. No existing test, fixture or `CASES` row edited.

## Refresh

`git fetch origin` — `origin/main` still at `28d1f011c`; branch tip `a4937af2e` already on top. No rebase needed, no conflicts. Base: `28d1f011c`, head after product commit: `efb654cb7`.

## Commands run

| Command | Result |
|---|---|
| `bun install --frozen-lockfile --backend=copyfile` | 619 packages, ~2.4s (worktree was uninstalled) |
| `akrogon run-check --name formspark-proof-upload-field-criteria -- bun test ./.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts` | run 39953695 — **24 pass, 0 fail** on `efb654cb7` |
| `akrogon verify` | **green** on `efb654cb7efd57fe2f6f46929003f6652df19ec3`; cheap log at `implementation/check-cheap-1792097399117-2100687.log` |

## Criterion proofs

1. Row carrying the expected `file_upload_field` passes: `verifyFormKeys passes a row carrying the expected file_upload_field` — pass on `efb654cb7`.
2. Absent and different fields fail naming key and both values: `verifyFormKeys fails when the expected file_upload_field is absent or different` — pass on `efb654cb7` (asserts `upload-field-mismatch: site/contact expected crtezi, got undefined` and `... expected prilozi, got crtezi`).
3. Existing tests pass unchanged, no `CASES` row edited: same run — all 23 pre-existing tests pass; `git diff origin/main...HEAD` touches only the `FormKeyExpect` line and adds the gated check (5 lines) in the runner plus the 17-line test addition; `CASES`, `caseSpec`, `readFormKeys`, `verdictCase` are byte-identical.

## Known limitations

None. Criterion-1's test was green pre-implementation by construction (noted in plan.md); its coverage becomes binding only now that D3 inspects the field.

## Doc impact

None — plan names no doc; grep over `.claude/`, `docs/`, `issues/` shows no doc describing `verifyFormKeys`'s per-field assertion list.
