# Sub-brief: unit UH — audit chrome/display gates + R-file cause fixes

Worktree for this unit: /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u2
Dependencies: `node_modules` is not installed in the worker worktree. For any `bun test` invocation symlink it first: `ln -s /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit/node_modules /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u2/node_modules` (read-only use; never mutate it). Inside plant scratch copies symlink the same target. If bun errors on the symlinked modules, run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile"` in your worktree instead and record it.

Worktree: see the header line A added below. Leaf: satellite-content-test-audit. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit/plan.md` decisions D3-D10, D16 govern this unit.

## 1. Goal

Audit six files and own the leaf's A5 rescue-cause work. Files (in mandatory order): `chrome-gate.test.ts` (R1, T0, FIRST), `phase-close.test.ts` (R1, T0, SECOND), then `home-display.test.ts` (T1), `display-copy-rule-context.test.ts` (T1), `chrome-label-context.test.ts` (T1), `contact-no-reply.test.ts` — all under `.claude/skills/write-satellite-content/test/`. Produce `implementation/verdicts/uh.md` per the plan's D4/D5 format. This unit ALSO diagnoses and fixes the rescue causes of the two R files (D9) — the only unit in the leaf that edits code. Cause fixes commit in the worker worktree with `Test-Change:` trailers where a test file changes.

## 2. Numbered acceptance criteria

1. The two R files are read, diagnosed and verdicted BEFORE any other file. Per R file the table carries either delete verdicts under the normal rules, or for every case not deleted: a `| fix: <cause one-liner>` plus the diagnosis recorded in your report.
2. Rescue diagnosis inputs: `akrogon flaky` rows (at planning: `chrome-copy-complete gate` cases rescued 1-2x on 2026-11-22/24 — `nav contract refusal line names the resolved renderer` 2x, `affected site missing its chrome.json` 1x, `first cycle` 1x, `pinned site named in a renderer-upgrade intent` 1x; `phase-close` cases rescued 1-2x on 2026-11-21/23 — `halted dispatch superseded` 2x, `content-verify closes through repairs_with` 1x) and the file's `git log` since 2026-11-12. Check whether the spine-trim R2 silent-skip loudening (commit `9856b47e43`, chain harness) already covers the mechanism; if yes record it with the commit named and make no new fix. Otherwise fix the cause in the owning test, helper or product source: show the failure under the FORCED cause (red run), apply the fix, show it gone (green run), both through `akrogon run-check` with citations.
3. Every case of all six files is enumerated in `uh.md` exactly as in criterion 1 of the VN1 brief: header `## file: <path> inventory: <n>`, `- case:` lines, `- verdict: <case> | code: <CODE> | reason: <one line>` rows.
4. Codes and catcher rules per plan D4/D6: `DUP`/`CAUGHT` need `| catcher:` and `| plant:`; catchers may be same-file cases, same-unit cases (any of the six files above), protected files (`batch-sentinel-instruction.test.ts`, `direction-instructions.test.ts`), cases inside `verify-network.test.ts` (leaf-wide exception), or the kept spines (`satellite-review-spine.test.ts`, `homepage-chain-spine.test.ts`). NEVER other cross-unit unprotected files. Citations must terminate at KEEP/protected cases. A case whose only catcher is inadmissible stays KEEP with the note.
5. Plant discipline per plan D7: scratch root `/home/ivan/.akrogon/scratch-sat-content-audit-uh`, rsync excluding node_modules/.git plus symlink, `git init` + base commit. Deleted candidate red under plant, catcher red under same plant, control green after `git checkout -- .`. `bun test --isolate ./<path>` invocations. All through `akrogon run-check --name plant-uh-<n> --`.
6. Protected files: neither R file is protected — delete verdicts are allowed. But `direction-instructions.test.ts` and `batch-sentinel-instruction.test.ts` are NOT in this unit and never edited here.
7. Cause-fix edits are confined to: the two R test files themselves, test helpers under the same `test/` folder, and the product source lines your verdict row names as the cause. No other edits anywhere.
8. `| resources:` annotation on each file header (browser/server/build) judged from evidence. At planning: no browser launches exist in these files.
9. The verdict table write target is the ABSOLUTE path `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit/implementation/verdicts/uh.md` (never committed). Cause fixes are the ONLY commits: one commit per file's fix, message naming the cause, with `Test-Change: <exact test path> <source and reason>` trailer when a test file changes.

## 3. Read-first list

- The plan — decisions D3-D10, D16, and the wave partition entry for UH.
- The six owned files plus the product sources they exercise: `.claude/skills/write-satellite-content/scripts/` (chrome gate, phase-close wiring, home display), and for phase-close `.claude/hooks/` batch-lane/completion machinery it spawns.
- `akrogon flaky` output and `git log` for both R files.
- `ponytail.md` in the implement-issue skill folder.
- `learnings/LESSONS.md` entries the plan names: `bun test` needs `./` prefix; no `git stash`; NODE_ENV leak into spawned builds; plants must target verifiable state; capture harness patches the mandated surface not a token (2026-12-04) — relevant if a rescue cause involves output capture.

## 4. Change list and needed interfaces

- Writes: verdict table (absolute path above), cause-fix edits per criterion 7, plant scratch (outside repo).
- Owned paths: the six test files' verdicts; edit ownership only per criterion 7.
- Shared test resource: none — tests use mkdtemp scratch roots, spawnSync child processes, no fixed ports.
- Chunks that must land first: none (wave 1).
- Creation commit: ccd69959f17c25194411d31356cafd09923beb47

## 5. Do-not, reasons and exceptions

- Do NOT delete any case or file: deletion is the executors' job after objections. Verdicts only. Exception: none.
- Do NOT edit anything outside criterion 7's confinement: unowned edits collide with sibling units and other leaves. Exception: none — return a mismatch.
- Do NOT write verdicts for files outside your six: they belong to sibling units; double verdicts corrupt the parser. Exception: none.
- Do NOT run `akrogon verify` or lane commands: those are A's. Exception: none.
- Return a mismatch with evidence instead of changing scope or any interface; the exception is a revised brief from A authorizing the change.
- Standing exclusion: never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit(s) once, so A's cherry-pick carries all the work.
- Standing exclusion: run every command unattended — no command that waits on a human, no poll or sleep loop; run a slow command once in the foreground with the tool timeout set above its expected run time and wait on its exit inside your turn. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch. Reason: no human answers a seat's command and you read only this brief; there is no exception.
- These exclusions exist because deletion without objections bypasses review, unowned edits collide across workers, double ownership corrupts the parser, lane commands hang the run, and human-waiting commands never get answered; the only exceptions are the ones stated.

## 6. Ordered steps

1. Read the plan decisions. Read `chrome-gate.test.ts` first: enumerate cases, pull its flaky rows and git history, diagnose the rescue cause(s). Either verdict cases for deletion under the rules or diagnose-fix: force the failure (red), fix, show green. Same for `phase-close.test.ts` second.
2. Verdict both R files' cases fully before touching the T1 files.
3. Audit the four remaining files in the listed order (T1 before T2). Enumerate, history-check, verdict, plant where required.
4. Write the table rows continuously to the absolute path as you go — never hold the whole table in memory until the end.
5. Commit cause fixes per criterion 9. If no fix is needed (already fixed by a merged commit), record that with citations and commit nothing.
6. Fill the report lines.

Advisory size: 6 files, 1,872 lines, ~52 cases, plus 2 cause diagnoses, under 70 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

- `bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts` and same pattern for each owned file.
- `bun test --isolate ./<path> -t '<exact title>'` for single-case plant runs.
- `akrogon flaky`; `git log --since=2026-11-12 --oneline -- <path>`.
- Every evidentiary run through `akrogon run-check --name <label> -- <cmd>`.
- A runs criterion proof and checks separately; you never run them.

## 8. Done-when, evidence and report

Table covers every case of all six files; R-file diagnoses recorded with forced-red/fixed-green run-check citations (or the merged-fix citation); cause-fix commits carry trailers. Report back:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
