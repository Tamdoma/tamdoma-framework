# Implementation report: wiring-checks-cheap

A, 2026-11-21. Serial-solo run (plan.md: one unit, one wave). No workers, no sub-briefs, no paid launches — no grant count lines. No `.env` access; `env_names: []`, no `Missing:` lines on `akrogon status`.

## Base and head

- Base: `4884e34cb7` (= `origin/main` = `AKROGON_BASE`).
- Head: `388eb0ba20`.
- Refresh: fetched `origin`; branch already on `origin/main` tip, rebase no-op, no move.

## Changed files and reasons

| Commit | Files | Reason |
|---|---|---|
| `582d637240` | `.claude/hooks/tests/verify-aliases.test.ts` | Planned criterion test (commit before product code, `Test-Change:` trailer). |
| `388eb0ba20` | `package.json`, `.claude/hooks/tests/verify-aliases.test.ts` | D1–D4: new `test:wiring-checks` alias (`bun test --isolate` over the three files); alias added to `framework:verify:cheap` and `hooks:verify:core`; three `--path-ignore-patterns` flags added to `hooks:selftest`. Also the wrong-expectation correction (`Test-Change:` trailer): `expandScriptFiles` returns a sorted file list, so the expected array was reordered to `[blueprint-resolution, validate-handoff-schema, verify-aliases]` — cited real output, no other expectation touched. |

## Commands and results

| Proof | Command | Commit | Result | Artifact |
|---|---|---|---|---|
| C1 | printed `checks.cheap` verbatim via run-check | `388eb0ba20` | exit 0; `test:wiring-checks` step ran the three files (343 tests, `Done in 3.29s`); selftest absent from cheap; all once-only/conflict tests green | `check cheap: 0` → `implementation/check-cheap-1795287418226-4144302.log` (~42 s wall) |
| C2a | `git add .claude/wiring-plant/plant.test.ts` then `bun run framework:verify:cheap` | `388eb0ba20` | exit 1; `unwired` diff names `.claude/wiring-plant/plant.test.ts` | `check cheap-unwired-plant: 1` → `implementation/check-cheap-unwired-plant-1795287458446-124027.log` (~38 s wall) |
| C2b | `git rm -qf` the plant, rerun `bun run framework:verify:cheap` | `388eb0ba20` | exit 0 | `check cheap-unwired-removed: 0` → `implementation/check-cheap-unwired-removed-1795287488635-238989.log` (~27 s wall) |
| C3 | `bun run hooks:verify` | `388eb0ba20` | exit 0; `test:wiring-checks` ran inside `hooks:verify:core` (343 tests, `Done in 3.29s`); `hooks:selftest Done in 107.26s` without the three files | `check hooks-verify: 0` → `implementation/check-hooks-verify-1795287617836-258312.log` (~2 min wall) |
| Verify | `akrogon verify` | `388eb0ba20` | `verify cheap: 0`; `verify leaf 388eb0ba20…: green` | receipt + `implementation/check-cheap-1795287650258-385937.log` (~28 s wall) |

Plan-time red kept for the record: `check planned-red-wiring-test: 1` → `implementation/check-planned-red-wiring-test-1795287228476-4048349.log` (new test red before product code, corrected expectation green after `388eb0ba20`).

## Corrections

- Criterion-test expectation (plan.md test): expected array reordered to `expandScriptFiles`' sorted output — a wrong expectation in a planned test, corrected in `388eb0ba20` with the `Test-Change:` trailer citing the real sorted output. No proof-command correction was needed: all plan commands observed the same results they were written for.

## Doc impact

None — `.claude/hooks/AREA.md`'s selftest wording already tolerates ignored-out files (spine precedent); `selftest-timings.json` keeps the three stale keys, matching the `backlink-audit-spine` stale key. No AREA.md exceeds its sections.

## Limitations / unverified criteria

None. All three done-criteria proven on head `388eb0ba20`. `merge_checks` (`verify` lane) intentionally not run — reserved for the merge turn.
