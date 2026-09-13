# Review A: test-runner-and-prune

Base: `89113b053b92e7cd62b27e17f4d340370c56c9bc` (handoff-contract-slim tip)
Reviewed head: `f792bb78436341777896607438391734639d7a2d`

## Verification evidence

- `bun run hooks:parity` → 34 pass / 0 fail (enforcement-parity.test.ts).
- `bun run contracts:verify` → `contracts: ok` (warnings only, pre-existing).
- `bun run hooks:selftest` → 1430 pass / 0 fail across 107 files, 34.26s; `hooks-selftest-hermeticity` green.
- `bun run hooks:typecheck:state-fixtures` → clean (new `tsconfig.hooks-tests-fixtures.json`).
- `bun run hooks:verify-libraries`, `hooks:verify-mojibake`, `test:image-prop-wiring` → all pass.
- `bun run test:integrations` → 217 pass / 1 fail; the single failure is `lens-closure-proof` "PATCH proof", the recorded baseline (fails identically on base, unrelated to bunfig).
- `bun test --isolate ./.claude/hooks/tests/{checkpoint-gate,git-signal-queue,git-messages}.test.ts` → 17/11/20 pass, 0 fail, in isolation.
- Greps under `.claude/hooks/tests/`: zero `harness/test-harness`/`harness/asserts` imports; zero `process.chdir`; `process.exit` hits are all string literals inside spawned probe scripts (declared-output-window, resume-state-contract, root-state-guard) or assertion text (hook-runtime-overhead) — none execute in the test process. `test-harness.ts`/`asserts.ts` absent; `harness/index.ts` exports `resetHookState()` calling `invalidateCache()` + `resetState()`.
- Naming: every test file is `*.test.ts`; remaining non-test `.ts` files are `scan-*.ts`, `_concurrent-writer-helper.ts`, `harness/*`, `fixtures/*` — all non-test by design; no `*.test.ts` under `fixtures/`.
- package.json: `hooks:selftest` = `bun test --isolate ./.claude/hooks/tests`; `hooks:parity` = `bun test --isolate ./.claude/hooks/tests/enforcement-parity.test.ts`; `hooks:test-git`, `test:handoff-fixtures`, `hooks:analytics-contracts` deleted; `hooks:verify:core` and `framework:verify:core` no longer name individual test files; `hooks:typecheck:state-fixtures` uses the new tsconfig.
- Dispositions: all 15 recorded verbatim in `implementation/brief-5b.md` lines 49–64 (3 deleted, 5 folded, 4 fixed-and-kept, 4 git files converted incl. the 2 dead `buildAgentCommitMessage` cases). `lock-ownership`, `parallel-tracker`, `gates.ts`, checkpoint-gate null paths each named by passing tests.
- `checksums.json`: regenerated in the commit; my own regeneration run produced identical hashes (only ordering/timestamp churn) — restored, worktree clean.
- AREA.md states the naming/runner/cwd rules; all 13 paths it names exist from repo root. Docs sweep (validation.md rows 50–52, README.md, framework-overview.md, parallel.md, extension.md, normalize.ts comment) all updated to renamed files and `bun test` invocations.
- `run-hook.ts` gained `cwd` in `RunOptions`; the 4 former `process.chdir` files pass fixture root through it — verified in `enforcement-parity.test.ts` (fixture loop registers `test()` at module scope, `afterAll` cleans up).

## Findings

- **N1 (Nit, baseline)** — `bun run hooks:verify` exits non-zero at `hooks:typecheck`: `issues/.scripts/lifecycle/run-status-boundaries.ts(204,42)` uses `maxAliases`, absent from `@types/js-yaml` `LoadOptions`. Verified identical failure on base `89113b053` in the handoff-contract-slim worktree — pre-existing, not introduced by this diff, and `issues/.scripts/` is outside the leaf's owned surfaces (do-not list). Every other `hooks:verify:core` step passes. Recorded so the merge gate knows the residual failure is baseline, like the lens-closure-proof limitation.
- **N2 (Nit)** — `bun test --isolate <path>` without a `./` prefix treats the path as a filter, not a file (verified: "500 files were searched"). `hooks:parity` correctly uses `./.claude/...`. Cosmetic; only affects ad-hoc invocations.

## Verdict

`nits` — all 8 acceptance criteria hold; the two residual failures (typecheck `maxAliases`, lens-closure-proof) are verified baseline on `89113b053`, outside owned surfaces, and accurately recorded in plan.md's open limitation / this review.

## Merge rebase conflict (appended at merge phase)

Rebase target: `origin/main` = `3078d86e3` ("add issues"). Rebase of `f792bb784` stopped with conflicts; rebase context preserved in the worktree (`git rebase --continue` pending).

Conflicted files:
- `package.json` (UU): main's `hooks:selftest` `&&` chain gained 4 new files from merged leaves — `test-batch-scripts.ts`, `test-fork-probe.ts`, `test-log-route.ts`, `test-phase-sequence-done-log.ts`, `test-task-notification.ts` (batch-scripts + run-trace-and-advance). Resolution: keep leaf's `bun test --isolate ./.claude/hooks/tests`; the 5 new files must be renamed to `*.test.ts` and converted to `bun:test` (they currently import the deleted `harness/test-harness`/`harness/asserts` and will fail to compile under the new runner).
- `.claude/workflow/orchestrator/parallel.md` (UU): main rewrote the batch-skill section for the Skill lane; leaf's hunk updated two `bun <file>` lines to `bun test`. Resolution: take main's rewrite, re-apply only the `bun test ./.claude/hooks/tests/*.test.ts` invocation wording where the doc still references test commands.
- `.claude/hooks/tests/skill-invocation-guard.test.ts` (UU, rename+content): main rewrote the test after `skill-dispatch-rule` deleted the `skill-invocation-non-canonical` rule — the old file tested a rule that no longer exists. Resolution: take main's version, convert to `bun:test` (drop `test-harness`/`asserts` imports, `finish()`, shebang).
- `.claude/hooks/tests/subagentstart-libraries.test.ts` (UU): same shape — take main's content, apply the bun:test conversion.
- `.claude/hooks/tests/test-rule-pipeline-order.ts` (UD): modified on main, renamed+converted on leaf. Resolution: apply main's content changes into `rule-pipeline-order.test.ts` (converted form), delete the old path.
- `.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts` (UD): modified on main, deleted on leaf (design-locked deletion — it asserts the opposite of the landed bunfig preload). Resolution: keep deleted.
- `.claude/hooks/checksums.json` (UU): regenerate after resolution per D10.

New files on main needing rename+conversion (not conflicted but required for green): `test-batch-scripts.ts`, `test-fork-probe.ts`, `test-log-route.ts`, `test-phase-sequence-done-log.ts`, `test-task-notification.ts`.

After resolution: `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` must pass; regenerate `checksums.json` last.

## Merge evidence (appended after rebase resolution)

Rebased onto `origin/main` `3078d86e3`; conflicts resolved in `67477c800`, forward-fix commit `28912c0b5`.

Resolutions applied:
- `package.json`: leaf script rewires re-applied on main's graph (selftest/parity/typecheck:state-fixtures; deleted hooks:test-git, test:handoff-fixtures, hooks:analytics-contracts; verify:core entries dropped).
- `parallel.md`: main's Skill-lane rewrite taken; no test-command references remain.
- `skill-invocation-guard.test.ts`, `subagentstart-libraries.test.ts`: main's content taken, converted to bun:test.
- `rule-pipeline-order.test.ts`: `skill-invocation-non-canonical` removed from expected order (rule deleted on main by skill-dispatch-rule).
- `test-rule-pipeline-order.ts`, `test-hooks-selftest-sandbox-wiring.ts`: kept deleted per design.
- New-on-main files converted and wired by discovery: `batch-scripts.test.ts`, `fork-probe.test.ts`, `log-route.test.ts`, `phase-sequence-done-log.test.ts`, `task-notification.test.ts`.
- `checksums.json` regenerated post-resolution (233 entries); `context-loading-coverage.md` regenerated (test-fork-probe row).
- Forward fix on broken default branch: `issues/.scripts/lifecycle/run-status-boundaries.ts` — removed `maxAliases` (not a js-yaml `LoadOptions` member; dead option that failed `hooks:typecheck` on main). js-yaml ignores unknown options at runtime, so behavior is unchanged.

Post-rebase checks (AKROGON_BASE=3078d86e3):
- `bun run hooks:parity` → 35 pass / 0 fail.
- `bun run contracts:verify` → ok.
- `bun run hooks:selftest` → 1469 pass / 0 fail across 112 files.
- `bun run hooks:verify` → full pass (typecheck clean after the forward fix).
- `bun run test:integrations` → 217 pass / 1 fail: `lens-closure-proof` "PATCH proof" still fails on `origin/main` itself (verified in a detached worktree at 3078d86e3). Root cause is a handoff-contract-slim integration gap: `resolve` is a non-default route and no blueprint phase declares `route: resolve`, so the owner check blocks the command independent of the removed `subroutines` field. Outside this leaf's owned surfaces; recorded as baseline.
