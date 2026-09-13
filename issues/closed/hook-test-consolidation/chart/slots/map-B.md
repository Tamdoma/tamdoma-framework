# Map B: consolidate hook test suite (issue #3)

## 1. Seed verification against live tree

| seed claim | verified | note |
|---|---|---|
| 118 test .ts files | yes | 112 `test-*`, 2 `*.test.ts`, 3 `scan-*`, 1 `_concurrent-writer-helper` |
| 33,230 test lines | yes | 33,231 |
| 14 files exercise validateHandoffSchema | yes | exact grep count |
| 11 files not wired into any script | yes | list matches seed verbatim |
| 19 hand-rolled `test()` | ~ | 13 by strict `function test(`; 24 files bypass `harness/test-harness` entirely (some use `harness/asserts` only). Seed's 19 sits between; define the metric in the plan |
| 22 spawn bun per case | ~ | 18 spawn `bun`/`process.execPath`; 20 use `spawnSync` at all |
| 9 browser files | no | 11: 9 `test-browser-*` + `browser-default-chain.test.ts` + `default-browser-policy.test.ts` |
| 7 satellite files | yes | |
| 5 failing on main | yes (3 spot-checked) | `test-clause-splitting`: `splitIntentClauses` gone from `infrastructure/skill-registry.ts`. `test-git-messages`: `buildAgentCommitMessage` gone from `infrastructure/git-messages.ts` (2/22 fail). `test-git-signal-queue`: `emitGitCommitSignal` enqueue returns 0 (1/12 fail) |
| `hooks:selftest` is `&&` chain | yes | 96 entries, each `bun --preload <sandbox> <file>` |
| lock: handoff-contract-slim in implement | yes | `issues/open/skill-lane-rebuild/lane-flip/handoff-contract-slim/state.yaml` phase=implement |

Arithmetic note: seed says "delete the 5 failing and the other 6 orphans" but only 3 of the 5 failing are orphans (`test-checkpoint-gate`, `test-checkpoint-gate-integration`, `test-clause-splitting`). `test-git-messages` and `test-git-signal-queue` are wired into selftest. So the real set is: 11 orphans + 2 wired-but-failing = 13 candidates, not 11.

## 2. Material forks

- **F1 Module granularity.** One test file per source module under `infrastructure/`, `validation/`, `pretool/`, `posttool/` vs per feature area. Recommend: strict per-module. The seed's pain (14 files on `validateHandoffSchema`) only disappears if the mapping is mechanical; feature buckets recreate the drift.
- **F2 Runner contract.** Keep `harness/test-harness.ts` (`test`/`finish`) vs adopt `bun:test`. Recommend: keep the harness. The two `*.test.ts` files already use it, not `bun:test`; `finish()` owns the exit-code contract and importing the harness auto-installs the spec sandbox. `bun:test` would rewrite every file and lose the import-time sandbox.
- **F3 Orphan disposition.** Delete all 11 vs salvage unique cases. Recommend: audit-then-delete per file. `test-handoff-schema-blueprint-variant` and `test-gates-integration` (uses harness, tests `infrastructure/gates.ts`) look like live coverage; `test-clause-splitting` tests deleted code and is pure dead weight.
- **F4 Script wiring shape.** Keep the `&&` chain vs a manifest/runner script vs `bun test` glob. Recommend: keep `&&` chain, regenerate the list. `test-hooks-selftest-sandbox-wiring.ts` asserts the exact entry shape and order; a runner would have to re-implement the preload boundary and that test's contract for no functional gain at 35 s.
- **F5 Sequencing.** Wait for handoff-contract-slim merge vs start on non-handoff files now. Recommend: full wait. The leaf rewrites the handoff schema, its fixtures, and the same 14 test files; consolidating them first guarantees a rebase collision on the leaf's critical path.
- **F6 Naming.** Unify on `test-<module>.ts` vs keep `*.test.ts`. Recommend: `test-<module>.ts`. The `.test.ts` suffix implies `bun:test` semantics that do not exist here; wiring tests treat both identically.

## 3. Practitioner questions

- Q1 Which of the 11 orphans is sole coverage of a live module (`gates.ts`, `hook-state-checkpoint.ts`, satellite token contract)? Needs a per-file coverage pass before any delete.
- Q2 Does consolidation target ~60 module files (one per source module) or fewer grouped files? File count drives the selftest list diff size.
- Q3 Do `scan-*.ts` instruments stay unwired by convention (`scan-assertion-inventory.ts` documents itself as support-only)?
- Q4 Are `fixtures/` and `harness/fixtures/` merged or left as-is?
- Q5 Does the docs rule land in `.claude/hooks/AREA.md`, `tests/` README, or both?

## 4. Pitfalls (grounded)

- P1 `tests/test-hooks-selftest-sandbox-wiring.ts` hardcodes `BASELINE_TARGETS` + `SANCTIONED_ADDITIONS` (the full selftest list) and asserts each entry matches `bun --preload <module> <file>` exactly. Every rename, merge, or wiring change breaks it. It must be updated in the same commit or selftest goes red.
- P2 `tests/test-verify-script-graph.ts` asserts `hooks:verify` equals `run-with-root-state-guard -- bun run hooks:verify:core` verbatim. Any script restructure hits it.
- P3 `tests/test-checkpoint-gate-integration.ts` builds `.spec` paths from `process.cwd()` (line 11) and spawns the real posttool hook with `cwd: CWD` (line 156). The preload only redirects code that resolves through `infrastructure/paths.ts`; cwd-relative `.spec` writes bypass it. This is the file that committed/merged the live tree.
- P4 `tests/test-hooks-selftest-hermeticity.ts` scans every test file for `.spec` path-construction patterns with a 3-entry `SANCTIONED_CONSTRUCTION_PROOFS` allowlist. Consolidated files must not introduce literal `.spec` paths or the scan fails.
- P5 `framework:verify:core` (package.json:80) invokes `test-workspace-paths.ts` bare, without the preload; it survives only because importing `harness/test-harness` auto-installs a temp spec root. Any consolidated file that skips the harness import loses that safety net.
- P6 `harness/run-hook.ts` is used by only 4 files; most spawning tests roll their own `spawnSync`. Consolidation is the moment to route spawn cases through it, but its `RunOptions`/`Expected` contract may not cover every case (e.g. `test-spawn-gate-rule.ts` has 79 spawn call sites).
- P7 `test-git-messages` / `test-git-signal-queue` are wired into selftest, so deleting them shrinks the `&&` chain and changes `BASELINE_TARGETS`; keeping them means fixing dead exports, which is out of scope ("changing what hooks do" is banned, but fixing a test to match current exports is in scope).
- P8 `context-loading-coverage.md` is generated output from `scan-context-loading.ts` (`hooks:verify-libraries`); it is not test documentation and should not be edited by hand.
