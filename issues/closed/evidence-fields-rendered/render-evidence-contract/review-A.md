# Review A: render-evidence-contract

Base: `c9ba63d77ceab1edaef1d574643f307ce76a16bc`  
Reviewed head: `5352006596f8e6b1e42ff1329c8e55c97fded56b`  
Verdict: **fix**

## Fix

**F1. The shared context builder cannot load in private injector and batch copies.** `.claude/skills/_shared/scripts/context-build.ts:16` now imports the renderer from the satellite content skill at module load, before the worker gate can run. The private copies built by `.claude/hooks/tests/inject-context.test.ts:36` and `.claude/hooks/tests/batch-scripts.test.ts:32` include `_shared` and the selected workers, but not satellite content. As a result, the real injector fails to load for `dev-extract-batch` and the copied `batch-lane.ts` cannot create even a valid non-satellite grouped batch. This violates D2's private-copy contract and breaks two files in `hooks:selftest` (`package.json:8`, part of the merge check).

Ran `akrogon run-check --name review-a-private-context -- bun test --isolate --timeout=30000 ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/batch-scripts.test.ts` on the reviewed head. Result: 52 passed, 43 failed. The failing subprocesses report `Cannot find module '../../write-satellite-content/scripts/evidence-draft-contract'`. `check review-a-private-context: 1 implementation/check-review-a-private-context-1795641773355-1589305.log`.

Keep the renderer inside the already-copied `_shared` tree (or eliminate the eager dependency). Keep reading the satellite schema only inside the page gate. The existing two suites already exercise the failure; rerun them along with C1 and C4 after the repair.

## Other verification

- C1: The existing slot-render proof passes (25 tests), including stamped-field exclusion and choice-only handoffs. It does not cover the private-copy failure above. `check render-evidence-context: 0 implementation/check-render-evidence-context-1795641617188-1352989.log`.
- C2: Read the final batch `SKILL.md`, `kit/quickref.md`, and `repair-page-procedure.md` and compared the doc diff with the base. The copied lists and inline hash recipes are gone. The documents still distinguish draft conversion from an already-linked swap, and batch Work shows the one committed command. No affected `AREA.md` or operator doc.
- C3: The CLI proof feeds the printed hash to the real assembler for both modes and a recorded refusal (133 tests pass). `check render-evidence-hash: 0 implementation/check-render-evidence-hash-1795641621880-1353008.log`.
- C4: The existing fit tests pass unchanged (23 tests). `check render-evidence-fit: 0 implementation/check-render-evidence-fit-1795641625282-1352992.log`.
- Configured leaf check is green: `verify cheap: 0 implementation/check-cheap-1795641686749-1376480.log`. The targeted F1 reproduction was needed because the cheap check does not run those private-copy suites. No merge suite run and no product edits in review.

## Reopened review

Base: `281bc01bfa6e878c0133d88e79576d80f7d29018`  
Reviewed head: `51a050b08f334ed85a8b1b507239b0d5284f4aad`  
Verdict: **ready**

Compared the full leaf diff to current main and used `git range-diff` against the originally reviewed series and the pre-refresh repaired series. The latter's eight patches replayed unchanged. Main's EmDash cleanup fix is not a leaf patch. No new fixes or nits. The frozen test files are unchanged from the initial review.

- F1/C1: The renderer now lives inside `_shared/scripts/`, where the private copies can load it. Schema reads remain inside the satellite page gate. Read the green private-copy receipt (95 passed) at `implementation/check-fix-a-private-context-1795647757109-1680722.log` and the slot-render receipt (25 passed) at `implementation/check-render-evidence-context-1795647735888-1675816.log`. The latter still proves descriptions, stamped-field omission and choice-only exclusion.
- C2: Read all three updated docs on this head. Batch Work alone shows the new hash command and explains when to use the sentinel versus the already-linked swap body. The copy-review blueprint's Writing brief points reviewers to a schema key that contains the verbatim passage rule. No copied field lists or inline hash commands remain. The two previously failing satellite files now show 34 passes in `implementation/check-fix-a-merge-satellite-1795647735943-1675809.log`. No affected `AREA.md`.
- C3/C4: Read the real assembly proof (133 passed, including both CLI modes) at `implementation/check-render-evidence-hash-1795647737871-1675812.log` and the unchanged fit proof (23 passed) at `implementation/check-render-evidence-fit-1795647739849-1675817.log`.
- Rejected merge follow-up: The named EmDash and Cloudflare cases passed on this head in `implementation/check-fix-a-merge-emdash-1795647741226-1675808.log` and `implementation/check-fix-a-merge-cf-pages-1795647736272-1675813.log`. The configured leaf verification passed (`implementation/check-cheap-1795647771102-1680966.log`). `git diff --check` and worktree status were clean. No new tests or merge suite run during review. The full merge check is still owned by the land run.
