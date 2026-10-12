# Implementation report: rejects-assert

## Changed files and reasons

- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — the only owned file. Two `await expect(runPrep(...)).rejects.toMatchObject(...)` blocks replaced by `let thrown: unknown` + try/catch + `expect(thrown).toMatchObject(...)` at what was :6368 (test `join prep still halts UNCHANGED_OUTPUT_FAILED when a live-built route is dropped`) and :6485 (test `join prep refuses an emdash hub when a protected live-built route is dropped`). Matcher arguments byte-identical; all other assertions and all other `.rejects` uses untouched. 14 insertions, 2 deletions.

## Commits

- Base: `83e0a1a21c774425d61b92464c2feeb393702383` (AKROGON_BASE)
- Worker commit: `f7655d0467da5d9003ba84139e6d4fa344954bb9` (worktree `rejects-assert-u1`, removed)
- Lane head: `cb9cc19160516b48c5b9b8ca31f705e9eb6bd35a` — cherry-pick of the worker commit, carrying the `Test-Change:` trailer

## Commands run with results

Wall times recorded for every minutes-sized command; logs under `implementation/logs/`.

| Command | Result | Wall |
|---------|--------|------|
| `bun test -t 'dropped' ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (baseline, pre-change, plan pass) | 2 pass @ 37.7s + 36.1s | 74.2s (`rejects-assert-baseline.log`) |
| `time bun test -t 'UNCHANGED_OUTPUT_FAILED' ...` (criterion 1+2 proof, test 1) | 1 pass, test 4.63s, real 4.636s — under 10s | 4.6s (`ra-t1.log`) |
| `time bun test -t 'protected live-built route is dropped' ...` (criterion 1+2 proof, test 2) | 1 pass, test 4.65s, real 4.664s — under 10s | 4.7s (`ra-t2.log`) |
| Mutation: `halt-codes.ts` `throw new DeployHalt(...)` → `return undefined as never;`, then `bun test -t 'UNCHANGED_OUTPUT_FAILED' ...` (criterion 3) | 1 fail at `expect(thrown).toMatchObject` (`thrown` undefined; `runPrep` resolved) | ~4.4s (`ra-mut1.log`) |
| Same mutation, `bun test -t 'protected live-built route is dropped' ...` (criterion 3) | 1 fail, same shape | ~4.4s (`ra-mut2.log`) |
| `git checkout -- halt-codes.ts`; `bun test -t 'dropped' ...` (post-revert confirm) | 2 pass @ 4.40s + 4.30s | 9.0s (`ra-final.log`) |
| `akrogon run-check --name 'test_changed' ...` (covers parity + contracts) | exit 0; contract warnings only (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`) | minutes (`ra-check-testchanged.log`) |
| `akrogon run-check --name 'selftest' ...` | exit 0 — 3544 pass, 0 fail | 218s (`ra-check-selftest.log`) |
| `akrogon run-check --name 'cheap' ...` | exit 0 (`framework:verify:cheap` sequential run incl. parity, contracts, typechecks, lint) | minutes (`ra-check-cheap.log`) |

No `checks` command executes `deploy-core.test.ts`; the two timed `bun test` invocations are the criterion proofs per plan.md. `merge_checks.verify` (contains `test:cf-workers-deploy`) reserved for merge per the brief and rules.

## Done-criteria

1. **Each test under 10s**: 4.636s and 4.664s real wall (test-internal durations 4.63s/4.65s). Proven.
2. **Same error code and context**: identical `toMatchObject` payloads pass — `UNCHANGED_OUTPUT_FAILED` and `UNCHANGED_OUTPUT_NOT_COMPARED` + `context.uncompared_routes`, plus untouched gate/deployError/log assertions. Proven.
3. **Proofs fail if join-prep stops refusing**: one deliberate break in `halt-codes.ts` made `runPrep` resolve through both halt paths; both tests failed at `expect(thrown).toMatchObject` with `thrown === undefined`. Mutation reverted, uncommitted per design; outputs in `ra-mut1.log`/`ra-mut2.log`. Proven.

## Worker returns

Unit 1 (`brief-1.md`, worktree `rejects-assert-u1`): committed `f7655d04`, 14+/2- in the owned file only, `Test-Change:` trailer present, all three changed-test runs pass (4.78s/4.64s/2-pass run). Reported no limitations, no unverified criteria. Return accepted; cherry-picked cleanly.

## Known limitations

None known.

## Unverified criteria

None. All three brief done-criteria proven above.

## Environment / blockers

No env values needed; `akrogon status` showed no `Missing:` entries. No operator action required.
