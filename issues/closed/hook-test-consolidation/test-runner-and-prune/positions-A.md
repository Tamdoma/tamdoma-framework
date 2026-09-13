# Position A: test-runner-and-prune

## Recommendation

Implement the locked design as written: one `bun test --isolate .claude/hooks/tests` runner fed by a root `bunfig.toml` preload, every surviving file renamed `<module>.test.ts` and converted to `bun:test`, the harness deleted, the 15 orphans dispositioned per-file, and `resetHookState()` exported from `harness/index.ts`. No deviation from the design is needed; the live surface matches its assumptions (bun 1.4.0 supports `--isolate`; `hook-state-core` exports `resetState()` and `invalidateCache()`; `runCliHook` already takes a `cwd` option).

## Concrete changes

1. **Runner + scripts.** New root `bunfig.toml` with `[test] preload = [".claude/hooks/tests/harness/spec-sandbox-preload.ts"]`. `hooks:selftest` → `bun test --isolate .claude/hooks/tests`. `hooks:parity` → `bun test --isolate .claude/hooks/tests/enforcement-parity.test.ts`. Delete `hooks:test-git`. Update `hooks:verify:core` (drop `test:handoff-fixtures`), `test:handoff-fixtures` (file folds into the suite), and `framework:verify:core` (drop the direct `test-workspace-paths.ts` call — it runs under selftest after rename).

2. **Rename + convert.** ~105 files `test-*.ts` → `<module>.test.ts`. Per file: swap `harness/test-harness` `test`/`finish` and `harness/asserts` for `bun:test` `test`/`expect`; delete `finish()`, `process.exit`, `require.main === module` footers, and self-executing shebang runners. Audit call-site ordering per file (harness ran bodies immediately; bun collects first) — module-scope setup that interleaved between `test()` calls moves into `beforeAll`/`beforeEach`. Set explicit `{ timeout }` on the ~26 spawn-heavy files (default is 5s). The 4 `process.chdir` files (enforcement-parity, batch-prep-enforcement, rule-pipeline-order, satellite-approve-trust-boundary) drop `chdir` and pass the fixture root through `runCliHook`'s existing `cwd` option and any direct `spawnSync` `cwd`.

3. **Harness.** Delete `harness/test-harness.ts` and `harness/asserts.ts`. Keep `run-hook.ts`, `temp-project-root.ts`, `state-fixtures.ts`, `spec-sandbox-preload.ts`, `fixtures/`. New `harness/index.ts` exporting `resetHookState(): void` that calls `invalidateCache()` + `resetState()` from `hook-state-core`; files needing a clean slate call it in `beforeEach` (checkpoint-gate, git-messages, git-signal-queue among them).

4. **Orphan dispositions (15).**
   - Delete: `test-clause-splitting.ts` (dead require-based runner), `test-checkpoint-gate-integration.ts` (spawns real hooks against checkout cwd — the worktree-destruction lesson), `test-hooks-selftest-sandbox-wiring.ts`, and the selftest list-assertions inside `test-verify-script-graph.ts`.
   - Fix + wire (sole coverage): `test-lock-ownership` → `lock-ownership.test.ts`, `test-parallel-tracker` → `parallel-tracker.test.ts`, `test-gates-integration` → `gates.test.ts`, `test-checkpoint-gate` → `checkpoint-gate.test.ts` (must keep a passing test naming each of `lock-ownership`, `parallel-tracker`, `gates.ts`, checkpoint-gate null paths).
   - Fold unique cases into owner files: `test-handoff-schema-blueprint-variant`, `test-paragraph-rhythm`, `test-satellite-token-edge-registration`, `test-satellite-token-location-gate`, `test-satellite-token-output-contract` — audit each; fold what is unique, drop what duplicates.
   - Wire: `test-git-ops`, `test-git-messages` (minus the 2 dead `buildAgentCommitMessage` cases), `test-git-signal-queue`, `test-git-executor` — renamed and converted like the rest; they join the single runner.

5. **Docs + generated.** `.claude/hooks/AREA.md` gains the rule: one test file per source module named `<module>.test.ts`, bun:test only, never spawn real hooks against the checkout cwd. Regenerate `.claude/hooks/checksums.json` after rebase (per the checksums lesson). Rebase onto `handoff-contract-slim` first — it edits 32 paths under `tests/`.

## Risks

- **R1 — bunfig preload is global.** `[test] preload` runs for every `bun test` in the repo, including `test:integrations` and the 10 existing bun:test suites. The preload only sets `TEST_SPEC_ROOT` env + a tmp dir, so impact is low, but all suites must be run once to confirm.
- **R2 — Ordering regressions.** Files whose module-scope code interleaved with immediate `test()` calls can silently change behavior under collect-first semantics. Mitigation: per-file audit (B1) and running each converted file in isolation plus the full run.
- **R3 — Spawn timeouts.** ~26 files spawn `bun`/`spawnSync`; default 5s per-test timeout can flake. Mitigation: explicit `{ timeout }` on spawn-heavy files (B4).
- **R4 — Rename fallout.** `framework:verify:core`, `test:handoff-fixtures`, and `test-verify-script-graph` reference old filenames; each must be updated in the same diff or verify breaks.
- **R5 — chdir removal.** The 4 chdir files rely on cwd-sensitive `require`/spawn; passing `cwd` through `runCliHook` covers spawns, but module-scope `require` resolution must be checked per file.

## Simpler alternative

Keep the `&&` chain and only fix the 15 orphans. Rejected — it is the foreclosed option: the chain, its list-asserting test, and 20 hand-rolled runners are exactly the cost this leaf removes.

## Acceptance evidence

- `bun run hooks:selftest` exits 0 on a clean checkout; `test-hooks-selftest-hermeticity` confirms no `.spec` write outside the temp root.
- `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:verify`, `bun run test:integrations` exit 0; the 10 pre-existing bun:test suites pass under the root bunfig.
- No test file imports `harness/test-harness`/`harness/asserts`, calls `process.exit`, or calls `process.chdir`; both harness files are gone.
- Every test file is `*.test.ts`; no script lists individual hook test files except `hooks:parity`; `hooks:test-git` and `test-hooks-selftest-sandbox-wiring` are gone.
- Each of the 15 orphans has a one-line disposition in the leaf log; `lock-ownership`, `parallel-tracker`, `gates.ts`, and checkpoint-gate null paths each still have a passing test naming them.
- `harness/resetHookState()` exists and calls `invalidateCache()` + `resetState()`; `checkpoint-gate`, `git-messages`, `git-signal-queue` pass in isolation and in the full run.
- `checksums.json` regenerated after rebase; `hooks:verify` checksum check passes.
- `.claude/hooks/AREA.md` states the naming/runner/cwd rules.

## Read-first paths

- `issues/open/hook-test-consolidation/test-runner-and-prune/brief.md`, `design.md`
- `package.json` (script graph), `bunfig.toml` (new)
- `.claude/hooks/tests/harness/{test-harness,asserts,run-hook,spec-sandbox-preload,temp-project-root}.ts`
- `.claude/hooks/infrastructure/hook-state-core.ts` (`resetState`, `invalidateCache`)
- `.claude/hooks/tests/{test-enforcement-parity,test-checkpoint-gate,test-parallel-tracker,test-lock-ownership,test-gates-integration,test-git-messages,test-verify-script-graph,test-hooks-selftest-hermeticity}.ts`
- `.claude/hooks/AREA.md`, `.claude/hooks/checksums.json`
- `learnings/LESSONS.md` + `learnings/history/2026-09-12-checkpoint-gate-worktree-destruction.md`, `2026-09-12-checksums-after-rebase.md`
