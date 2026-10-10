# Fork notes: base rerun, slot A, 2026-10-10

## Stock
- /tmp/akrogon-1000 holds 6.7 GB (du, 2026-10-10). base3-WyLx (2.0 GB, 16:08 today) is a registered base checkout the skill text should have removed. 7 `batch-*` dirs from 2026-10-06 hold `file`, `file-c`, `file-m`, `.git`, `issues`: akrogon test-fixture contents, not framework stacks. So akrogon's own tests write into the real leafTemp root, and buildStack's finally did not run for them (killed test runs). Leaf scratch dirs (`<slug>-<hash>`) for merged leaves remain too (cheap-checks, fail-fast, dist-capture-disk, formspark, model-run-harness).
- Inflow: seats run `mktemp -d` + `git worktree add --detach` by hand (check-issue SKILL.md:63, merge-issue shared endings reuse it). buildStack (batch.ts:95-133). Akrogon tests.
- Outflow: skill text "remove before any outcome"; buildStack finally. Neither runs when the process is killed or the seat ends its turn early.

## Pick: `akrogon base-run <slug> --base <sha> -- <command>`
One verb owns the base checkout: create detached at `<store>/.base/<attempt-id>` (same store and guard as boundary 2a), run setup with the constructed env (outside-inputs 1a) and the same `.env` generation as the leaf (2a), run the exact command with logs written outside the checkout, print both exit status and log path, remove in finally. The caller supplies `--base`; the verb records it and never chooses it. Migration 2a's reconciler removes any `.base/*` entry with no running attempt, which covers kills. Reason: one owner for create, run and remove, and the reconciler as the backstop, removes the leak class rather than the base3 case. Cost: one verb (~80 lines reusing buildStack's create/remove and withSetup), skill paragraphs shrink to one command line.

## Rejected
- Keep skill text, add a reminder: today's leak shows text fails.
- Reconciler only: cleans after the fact but every seat still assembles setup, env and logs by hand, which is how a base run differs from the leaf run.

## Pitfalls
- Akrogon's own tests must use a test-owned leafTemp root (AKROGON_LEAF_TEMP_ROOT exists, config.ts:236-245), or the reconciler deletes or reports test debris. Done-criterion.
- Long base runs and the harness's run timeout: the verb streams to the log file and the seat waits on exit, so a killed seat leaves the checkout for the reconciler.
- Leaf scratch dirs of merged leaves: reconciler removes `<slug>-<hash>` when the leaf is not active.
