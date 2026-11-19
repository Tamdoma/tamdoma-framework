# Review A: timed-out-case-keeps-its-root

- Base: `0b944b0f8b919e3156e2674ba6f729a9bd53ef6d`
- Reviewed head: `cd43e94d8f0f10050259f82757e14a43357ac85c`
- Verdict: **fix**

## Fixes

### F1: `editorial-identity-e2e.test.ts` relies on env bound in an earlier case, so `framework:verify` fails (C4)

- Defect: `.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts:61-74` `ensureRunRoot()` binds `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT` and cwd once, inside the first test that calls it (line 155). The second test (line 386) calls it again, gets the memoized `runRoot` back, and does not rebind. The new preload `afterEach` (D1) has already put the env back to the sandbox spec root, while cwd is still `runRoot`.
- Realistic source: the real suite `test:entity-identity` (`package.json:134`). It runs in `framework:verify:rest-c`, which is part of the configured `merge_checks` command `bun run framework:verify`.
- Consequence today: case 2 halts with `INIT_CONTROL_ROOT_MISMATCH`. `runInit` passes `--control-root …/editorial-identity-e2e-*/.spec/…`, but `networkControlRoot()` now resolves to `…/tamdoma-hooks-spec-*/…`. The merge run of `framework:verify` would be red.
- Evidence, file alone with `bun test --isolate --timeout=240000 ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts`:
  - head: `check a-entity-head: 1 implementation/check-a-entity-head-1795065172585-383478.log` (1 pass 1 fail)
  - base 0b944b0f8: `check a-entity-base: 0 implementation/check-a-entity-base-1795065174831-383775.log` (2 pass 0 fail)
  - first seen in `implementation/check-a-c4-outside-hooks-1795065140873-282580.log`
- Criterion hit: brief criterion 4, "no file relies on env set in one case carrying into the next". This is the exact D7 case the plan names.
- Fix: plan D7's repair rule, setup only and no expectation change. Bind in a `beforeAll` (call `ensureRunRoot()` there) so the bind sits inside every case's baseline, the same as `bf3e6221c` did for `client-voice-spine`. Commit it with a `Test-Change:` trailer naming the path, D7 and the head log above.
- Why the implement pass missed it: D7 relied on U3's `framework:verify` run to find these files. The C4 proof-command correction moved that run to merge, so at implement only `hooks:selftest` and C1 exercised the preload against existing files.

## Checks of the rest

- D1 to D5 match the diff. The preload hooks register only inside the `bun:test` guard, and C3's plain-preload case covers that. `cleanup()` always removes its folder and restores only while it owns the env, as D2 says. `publishSnapshot` keeps its signature and delegates through `rootSpecDir()`. `networkControlRootIn` holds the path segments in one place. No other `publishSnapshot` caller changed, as the design requires.
- The C4 proof-command correction is sound. Plain `akrogon verify` runs only `checks`, and `framework:verify` is `merge_checks`. It runs the same command and runner as base run 9c22d192. The cost is F1: the D7 search lost its run, so I made the sweep below.
- The D7 repairs in `bf3e6221c` are setup only, with no expectation changed. The `cd43e94d8` `EXCLUDED` entry follows the guard's existing owner-comment pattern and is required by brief criterion 1's locked child run.
- `.claude/hooks/AREA.md`: every named path exists (`harness/run-hook.ts` resolves under `.claude/hooks/tests/`, on an unchanged line). The changed line at :23 matches the new preload behavior. No other documented behavior changed.

## Verification run by A

- C4 sweep, part 1: every test file outside `.claude/hooks/tests/` that sets either env value directly (59 files), on head. `bun test --isolate --parallel=8 --timeout=240000 <files>` gave `check a-c4-outside-hooks: 1 implementation/check-a-c4-outside-hooks-1795065140873-282580.log`: 1401 pass, 1 fail (F1 only). Wall 196 s.
- C4 sweep, part 2: test files that import env-binding helpers (`site-fixture`, `fixture-ctx`, `run-in-process`, `live-plan-run`, `one-client-link-e2e-runner`, `phase-lib`, `run-fixture-network`, `test-satellite-network-paths`), 60 files, excluding the discard suite already proven in C1. `check a-c4-helpers: 0 implementation/check-a-c4-helpers-1795065326782-386985.log`: 854 pass, 0 fail. Wall 131 s.
- `.claude/hooks/tests/` is covered by the report's `hooks-selftest-2` (5678 pass, 0 fail on cd43e94d8).

## Nits

- N1: the sweep is grep-based. It misses a file that binds through a variable name or `Object.assign(process.env, …)`. Deferred because the merge turn's `framework:verify` is the full proof. A red merge naming another such file would promote it.
