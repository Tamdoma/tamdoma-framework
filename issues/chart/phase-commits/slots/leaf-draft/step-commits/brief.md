# Brief: step-commits

## What
One synchronous commit function runs when any blueprint worker finishes (batch, repair or phase). It commits only that dispatch's declared output files on the current branch, named with the real step and manifest position, with no co-author. The commit queue, the executor, auto-branching and auto-merging are deleted.

## Why
Commits are queued at step end and made at a later, unrelated hook, while staging takes every changed file (`git-signals.ts:56-156`, `posttool-skill.ts:73`, `git-executor.ts:164-179`). One step's work lands under another step's name, one commit held 483 files, the "N/N" count is the commit count (`git-executor.ts:198-208`), a co-author is added (`git-config.ts:38`, `git-messages.ts:117,143`), and SubagentStop and TaskStop completions never commit (#93).

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. One exported function takes blueprint or skill, step name, manifest position and total, and the dispatch's declared output paths. It stages only changed files under those paths, excluding the blocklist (`.spec/`, `.temp/`, `.claude/.env`, `*.token`, `node_modules/`, `.hook-state.json`), and commits only those paths, leaving unrelated pre-staged index content out. Subject: `<blueprint>: <step> done (<i>/<total>)`, or `<skill>: done` outside a blueprint. No trailer of any kind. No changed files means no commit and one log line.
2. It runs synchronously on the current branch, main included, at every worker finish: posttool skill completion, SubagentStop, TaskStop, `advance-phase.ts`, and checkpoint approval. Output paths come from the finished dispatch's handoff `outputs`. A manual step with no outputs commits nothing.
3. A failed commit prints the git command, exit code and stderr in the hook output and leaves the work uncommitted. An `index.lock` collision gets a bounded retry with a warning, then the same visible failure.
4. Deleted: `workflow/scripts/git-executor.ts`, `hooks/posttool/posttool-git-executor.ts`, the queue and `git_state` in `hooks/infrastructure/git-signals.ts` and hook state, branch and merge automation, the `co_author` config field and message capability, and the `hooks:git-drain` script. `git_automation.enabled` remains the only switch. `hooks/checksums.json` and affected tests are updated.
5. Tests replay: a phase finish commits exactly its outputs with the right name and position, an unrelated operator-edited file stays uncommitted, two parallel batch finishes make one commit each with their own files, a manual gate step commits nothing, a run on main commits on main, and no message contains `Co-Authored-By`. Negative case: a forced git failure surfaces its error.
6. The configured `checks` commands from `issues/config.yaml` pass.
