# Review B: handoff-schema-tests

Base: `28912c0b5` (test-runner-and-prune tip). Reviewed head: `2ca5f36cc`. Diff: 25 files, +7496/−6321.

## Verdict: nits

## What was checked

- **Criterion 1 — one owner per module, inputs gone.** All 13 input files deleted; each exercised module has exactly one `<module>.test.ts`. Verified by name: `validate-handoff-schema` (new), `handoff-resolver` (existing), `phase-actor` (extended), plus 7 new owners for the non-handoff modules the multi-module inputs exercise. No input file name remains.
- **Criterion 2 — no case lost, mapping recorded.** `implementation/leaf-log.md` carries the input→owner mapping with before/after runtime counts: 280 before, 280 after. Spot-verified: `validate-handoff-schema.test.ts` runs 248 green standalone; the mapping's per-owner sums reconcile.
- **Criterion 3 — checks green.** `hooks:selftest` 1469/0 across 107 files; `hooks:parity` 35/0; `contracts:verify` ok (pre-existing warnings). Reproduced.
- **Criterion 4 — checksums.** `checksums.json` regenerated post-deletion; covers the new owners, drops the deleted files; `bun run hooks:verify` exit 0.
- **Criterion 5 — harness boundary.** No `process.exit`, no `process.chdir`, no hook spawned with checkout cwd. The `pretool-skill.ts` spawn uses `cwd: tempRoot`; the `prepare-analysis-directory.ts` spawns use cwd=checkout but that is a skill script, not a hook, and writes under the sandboxed `rootSpecPath`. Folded files import `harness/state-fixtures` and `harness/temp-project-root` — see N1.
- **No hook source touched.** Diff is tests + `checksums.json` only.
- **Merge mechanism.** `describe` + scoped `beforeAll`/`afterAll` correctly isolates each input's `createTempProjectRoot` (save/restore) and `setTestSpecRoot`. `resetWorkspaceCache()` additions are required merged-file isolation (`activeWorkspace()` caches across describes) — correct, not noise.

## Findings

- **N1 — Criterion-5 wording vs intent.** The criterion literally bans `harness/` imports other than `resetHookState`/preload, but the folded cases keep `harness/state-fixtures` and `harness/temp-project-root`. The prune leaf's D5 deliberately kept these as sanctioned fixture helpers (35 files use them; existing owners `handoff-resolver`, `phase-actor` import them). Intent — no deleted `test-harness`/`asserts`, no `process.exit`, no checkout-cwd hook spawn — is satisfied. The literal wording is ambiguous, not a defect. Nit.
- **N2 — Stale doc pointers.** `.claude/docs/validation.md:50` names `handoff-schema-subroutine-contracts.test.ts` and `:56` names `fixture-consumer-state-isolation.test.ts`, both deleted. Doc/index authorship stays with B; not a functional defect. Nit.
- **N3 — `repoRoot()/.spec` fixture write.** The folded parked-handoff case writes under the real `.spec` because `predicateParkedHandoffRole` resolves via `repoRoot()` with no `TAMDOMA_TEST_SPEC_ROOT` seam. Self-cleaned, sanctioned in `hooks-selftest-hermeticity.test.ts`, not a hook spawn — the worktree-destruction lesson was about hook-spawned git automation, which this is not. Noted, not a defect.

## Evidence

- `bun run hooks:selftest` → 1469 pass, 0 fail
- `bun run hooks:parity` → 35 pass, 0 fail
- `bun run contracts:verify` → contracts: ok
- `bun run hooks:verify` → exit 0
- `git diff --name-only` → no file outside `tests/` + `checksums.json`
