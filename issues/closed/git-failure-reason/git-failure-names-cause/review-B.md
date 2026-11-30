# Slot B review

Base `39324d9017e5ce5a30095fbf1f84085257421823`. Reviewed head `d442e5f54bd3107ec3be7fbbd3ade913e0f31cbc`. Verdict `fix`.

## Fix

**F1. The shipped command guides still direct affected users to run the updater that fails.** The command reference at `.claude/docs/commands.md:27`, read from `.claude/README.md`, tells users to run their previous updater one last time. The architecture guide, LLM context and orchestrator repeat that instruction at `.claude/docs/architecture.md:42`, `.claude/docs/llm-context.md:51` and `.claude/workflow/orchestrator.md:137`. All four paths ship in release `54e4b44907`, and their instructions survive on the reviewed head.

A support reader following those instructions for the affected consumer in #940 reruns the old updater and gets exit 1 with a blank reason. The report records that extracting the release scripts and running that copy succeeded. The former updater's `checkCollisions` passes the incoming tree listing to `execFileSync` with its default buffer limit. Against the actual reported release tree, the same call options reproduced `ENOBUFS` with zero stderr bytes on Bun 1.4.5. Git listed 2,473,569 bytes. Evidence is `check pre-buffer-release-list: 0 implementation/check-pre-buffer-release-list-1795914132932-633205.log` and [the consumer report](https://github.com/Tamdoma/tamdoma-framework/issues/940).

This leaves live instructions that send users back to the failure criterion 2 documents how to recover from. Point the guides to the skill's Transition section in place of the repeated old-updater instruction, retaining the retirement information.

## Verification

- Criterion 1. Read back `check-spawn-error-reason-1795913839251-505261.log` (exit 1, blank reason), `check-spawn-error-violation-1795913855738-508305.log` (exit 1, child stderr replaced), and `check-spawn-error-proof-1795913976200-544919.log` (exit 0, both cases). The planned and reported commands run the same fixture with identical arguments. Only the log label differs. The test blob is identical before and after the opening rebase, and the runner, harness and fixture discovery had no changes in that rebase. The fixture reads stdout and stderr independently and runs from the existing fixture glob.
- Both helpers preserve git's own stderr when it exists. `gitTry` uses the caught error message when stderr is empty. `gitStdoutToFile` uses the spawn error message when stderr is empty and a spawn error exists. Read the latter and its consumers directly, as specified by the design.
- Criterion 2. The new sentence at `.claude/skills/admin-factory-update/SKILL.md:37` names the required commit, date, path, extraction and repo-root invocation. The commit date and the scripts directory in the reported release resolve. F1 covers the conflicting guidance elsewhere.
- Checked the configured `cheap` run at the reviewed SHA using verify record `80de04b5-1038-4fa0-a15a-0ac607d9b870` and the kept setup and cheap logs. Both commands exited 0. `git diff --check` passed. No paid runs or proof-command corrections.

## Test-Change trailers

- `937c7524ed` — `Test-Change: .claude/skills/admin-factory-update/test/spawn-error-reason.fixtures.ts brief criterion 1: the updater's spawn-failure reason reproduction, no existing expectation changed`. Accepted. The path qualifies through its `test` segment and the added consumer fixture exercises the cited outcome. Existing expectations are untouched.

## 2026-11-29 check.repair

Repaired F1 in `b788a0be65edffc2df2ba2b0e69a19575c1a3bc7`. The command reference, architecture guide, LLM context and orchestrator previously said “run your previous updater one last time before this release.” Each now links to `../skills/admin-factory-update/SKILL.md#transition` before upgrading. The retirement notices stay intact. Checked all four relative links against the live file and its Transition heading. The targeted diff removes the old instruction from all four guides and passes `git diff --check`. This also resolves the command reference omission noted as A's N1.

Criterion 1 retains its green fixture evidence. The runner, fixture, harness, runner configuration and lockfile are identical to the reviewed head. Criterion 2 was checked by reading the reached Transition section, which contains the commit cutoff and the recovery steps required by the brief.

`akrogon verify` was green on the repair commit. `verify setup: 0 implementation/check-setup-1795914672371-954815.log` and `verify cheap: 0 implementation/check-cheap-1795914698299-954815.log`.

## 2026-11-29 check.repair after merge

Merge exit `red`, run `2b42aa65-0618-429c-b430-6ae095a0b1c0`, top `9c04ff28373654980792a303d5f6bb41a9de3698`. The merge receipt identifies patch base `e07eb178a273b1993a14bc981512bc60bed22e25`. The prompt and state supplied no `refusal`, `base` or `base_verdict` fields. Whole-green merge receipt `045b02fc-325b-4942-ad08-69fcba9e495e` covers that base. The range-diff from the prior reviewed branch shows all three commits replayed unchanged.

**F2. The leaf's spawn-error fixture duplicates the harness's empty-stdout assertion.** `bun run framework:verify` exited 1 in `implementation/check-verify-1795940239788-1384846.log`. The only failed test, `fixture stream-contract ownership > no fixture file asserts empty stdout on a runner result`, names `spawn-error-reason.fixtures.ts:36`. The automatic `framework:rerun` in `implementation/check-verify-1795940239952-1384846.log` could not map that title to a script. The failure is leaf-caused because the guard found the leaf's added assertion. Criterion 1 requires exit 1, empty stdout and a reason on stderr. `runRunner` calls `spawnRunner`, which already throws on any stdout bytes from a non-zero exit, so the fixture can rely on that contract while keeping both cases and their exit and stderr assertions.

Repair commit `b9f74a84febe9f5cb80f16fc540d5e096ba4af15` removes the inline `result.stdout !== ""` check. The same case still requires exit 1 with the expected stderr and can reach its assertions only after `spawnRunner` has enforced empty stdout. The same two fixture cases and all ten harness proof tests ran.

- Narrow merge reproduction, `bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` through `akrogon run-check`. `check stream-ownership-before: 1 implementation/check-stream-ownership-before-1795940675677-1898257.log` on the rejected head, with only the named guard failing. `check stream-ownership-after: 0 implementation/check-stream-ownership-after-1795940724527-2277385.log` on the repair commit, with ten passing tests.
- Deliberate break with the corrected fixture. Temporarily wrote `added.stderr` to stdout before the remote-add failure exited 1. `check spawn-error-stdout-violation: 1 implementation/check-spawn-error-stdout-violation-1795940688923-2258602.log` shows only `criterion-1-spawn-error` failing because the harness detected stdout bytes. The temporary product edit was removed before commit.
- Criterion 1 on the repair commit. `akrogon run-check --name spawn-error-reason -- bun ./.claude/skills/admin-factory-update/test/spawn-error-reason.fixtures.ts` exited 0, `implementation/check-spawn-error-reason-1795940717832-2277381.log`. Both the spawn-error and real-stderr cases passed. Criterion 2 still has the required cutoff and recovery steps in `## Transition`, checked on the repair commit.

`akrogon verify` passed on the repair commit in receipt `d7b2d85e-f35e-4fe8-ae7b-1e5c7edfc5c5`. `verify setup: 0 implementation/check-setup-1795940731211-2281650.log` and `verify cheap: 0 implementation/check-cheap-1795940755264-2281650.log`. Worktree clean, no outstanding Fixes. The land run owns the merge suite.
