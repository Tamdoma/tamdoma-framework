# Report: schema-gate-default-base

Serial-solo implement (one unit, one product file). Base `1fc2ba495`, head `9c7220ed8`.

## Changed files

- `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` (`9c7220ed8`): `resolveBase` returns `{ ref, source }` selecting `--base` > `AKROGON_BASE` > resolvable `origin/HEAD`; new `hasOriginHead` probe reuses `resolveCommit` and counts only a git-refusal `GitCommandError` (`status !== null`) as absent so launch failures propagate; `ProducerSnapshot` and `baseline` carry `base_source`; `USAGE` names all three sources; malformed argv throws before any base is read.
- `.claude/skills/admin-factory-update/test/schema-gate.fixtures.ts` (`8ea7c255d`, plan.synthesis, `Test-Change` trailer): `repoWithOrigin` clone helper, `baseline.base_source` in `GateReport`, 7 new cases, extended `missing-base` and `baseline-fields`.

## Refresh

`git fetch origin`: `origin/main` still `1fc2ba495`, `origin/release` moved (unrelated). Branch already on current base; no rebase needed.

## Commands and proofs

- `check schema-gate-fixtures: 0` — all 20 cases pass on `9c7220ed8` (implementation/check-schema-gate-fixtures-1793138110662-2572545.log). Covers criteria 1–4: `origin-head-clean`, `origin-head-unbumped`, `env-beats-origin-head`, `flag-wins-all`, `bad-env-base`, `bad-flag-base`, `malformed-args`, `missing-base`, `baseline-fields` plus the 11 kept cases.
- `check gate-origin-head-direct: 0` — `env -u AKROGON_BASE bun schema-producer-gate.ts` in the leaf worktree: `base_input: "origin/HEAD"`, `base_source: "origin/HEAD"`, exit 0 (check-gate-origin-head-direct-1793138120754-2573553.log). Direct criterion-1 observation outside the fixtures.
- `check gate-origin-head-live: 0` — `bun run test:schema-version-bumps` exit 0; akrogon re-exports `AKROGON_BASE` to children so `base_source` reported `AKROGON_BASE` there (check-gate-origin-head-live-1793138116542-2573378.log).
- `check skills-typecheck: 0` (check-skills-typecheck-1793138126001-2573717.log).
- `akrogon verify` — `verify leaf 9c7220ed822225c20ee7769cf3684cfefa7f51d0: green` (fresh-checkout run of configured `cheap`).

Planning-era red evidence (per case, with break edits reverted before the test commit) is recorded in `plan.md`.

## Criterion linkage

1. `schema-gate-origin-head-clean` + `gate-origin-head-direct` live run — green.
2. `schema-gate-origin-head-unbumped` — green.
3. `schema-gate-env-beats-origin-head`, `schema-gate-flag-wins-all`, `schema-gate-bad-env-base`, `schema-gate-bad-flag-base` — green.
4. `schema-gate-missing-base` (names all three), `schema-gate-malformed-args`, `schema-gate-baseline-fields` — green.

## Known limitations

None. All four done-criteria proven at the real CLI boundary. Docs: no agent or human doc names the base rule (plan D4); `UsageError`'s shared "Expected 2 arguments" prefix stays per plan.
