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
