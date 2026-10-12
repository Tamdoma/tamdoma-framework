# Review A: audit-phase-inputs

Base: `23cd3d8c949af473e4149891b251131ce530754b` — Reviewed head: `2e5b2aaf3`

## Scope of review

Full diff `23cd3d8c9..HEAD` (5 commits): nine phase frontmatter edits + backlink table rows, `contracts-verify.ts` rule, two new test files + fixtures, one `Test-Change` correction to `validate-handoff-schema.test.ts`.

## Verification evidence

- `akrogon run-check --name selftest` on `2e5b2aaf3`: exit 0, 3680 pass / 0 fail — includes `audit-phase-inputs.test.ts` (5/5) and `handoff-input-contract.test.ts` (3/3).
- `akrogon run-check --name test` (parity + contracts:verify) on `2e5b2aaf3`: exit 0, `contracts: ok`.
- `akrogon run-check --name test_changed`: exit 0 after each cherry-pick and on head.
- `akrogon run-check --name cheap` (`framework:verify:cheap`, includes `hooks:typecheck` covering `.claude/workflow/**/*.ts`): exit 0.
- Live grep `key: *"?handoff"? *$` over `.claude/` → zero hits.
- Mid-wave proof of rule function (worker U3 worktree, rule present, files unremoved): `contracts:verify` exited 1 listing exactly the nine files — the deliberate-break demonstration.

## Judgment

- D1–D8 followed: `inputs:` blocks preserved (no manifest-fallback regression), `required: []` where `handoff` was sole, backlink table rows removed, envelope reads untouched.
- `collectHandoffInputDeclarations` skips `_template`, covers `required`/`optional`/`variants[].required`, exact `key === 'handoff'` — `handoff_path`/`handoffs` correctly unflagged. `toExitCode` blocks; `subroutineWarnings` stay warnings so the 14 pre-existing `outputs_written` warnings do not break `contracts`.
- Test-correction commit `2e5b2aaf3` carries a valid `Test-Change:` trailer citing design 1a and the observed stale-list failure — the removed expectations contradicted the locked change (a `handoff` required input can never validate).
- Criterion 2's acceptance half is proven by `contracts:verify` exit 0 on the live tree plus the clean-fixture case.
- AREA.md: none changed in the diff; no doc claims altered (no doc declares `key: handoff`).

## Findings

Nit — the collector does not scan `inputs.variants[].optional` for a `key: handoff` entry; a `handoff` declaration hidden there would pass the new rule. Deferred: no live file declares it there, criterion 2 names the file+key surface that exists today, and a variant-optional entry is not reachable as a required gate in the validator either. Promotion evidence: a live or proposed subroutine declaring `handoff` under `variants[].optional`.

## Verdict

nits
