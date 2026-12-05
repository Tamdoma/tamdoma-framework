# Brief: satellite-chain-test-audit unit U3 — fixture-artifact, ledger and config family audit

## 1. Goal

Audit every test case in the 20 owned files of this leaf (plan D1-U3), write the verdict table `verdicts/u3.md`, and run the plants the verdicts require. This unit has no R-flagged and no protected files, so no cause fixes; you commit nothing. Plan decisions D4-D8, D17; brief criteria A1, A2.

## 2. Numbered acceptance criteria

1. Every test case in the 20 owned files has one verdict row with a code in `DUP`/`CAUGHT`/`TEXT`/`GONE`/`NOFAIL`/`KEEP` and a one-line reason in `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-chain-test-audit/implementation/verdicts/u3.md`, table format exactly: file header `## file: <repo path> inventory: <n> resources: <browser|server|build if any>`, then `- case: <exact test title>` lines, then `- verdict: <exact case title> | code: <CODE> | reason: <one line>` rows with `| catcher: <path>` on DUP/CAUGHT, `| plant: <run-check log path>` where planted, `| risk: <area>` when the case touches login/access, money/spend, data loss or an outside service. `<n>` is the live case count you enumerate. `site-nav-routes.test.ts` is counted 0 in the design but registers cases through `chainTest()` — count them live.
2. Inventory rows and verdict rows cover exactly the live cases: no case missing a verdict, no verdict naming a non-existent case. You write and edit NO test and NO product file — this unit is audit-only.
3. Catcher citations obey the coherence rule: same file, same unit (your 20 files), a C-protected file (`chain-recorded-audit`, `chain-evidence.test`, `chain-capture-private-browser`, `chain-evidence-replay`, `site-design-chain`, `chain-timeout`, `v2-close-order`), or the kept spine `homepage-chain-spine.test.ts`. Never a non-protected file outside your unit. A case whose only catcher is out of reach stays KEEP with the note in its reason.
4. Every DUP/CAUGHT delete verdict and every `| risk:`-marked delete verdict has plant evidence: candidate red under the plant, named catcher red under the same plant, control green after revert — each run through `akrogon run-check` and cited as `check <label>: <exit> <path>`. TEXT/GONE/NOFAIL deletes need no plant. For your files concretely: ledger overwrite/concurrency paths are data-loss surface; deployed-snapshot and anything touching deploy output is outside-service surface.
5. Note the runner-verdict input (helps F1, not your job): three of your files (`satellite-ledger-write-paths`, `satellite-ledger-instructions`, `satellite-ledger-concurrency`) are run by their own single-file `package.json` lines AND inside `test:satellite-network` — if their cases survive as KEEP, the single-file lines are double-run candidates; record this observation once at the top of your table as a `- note:` line.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-chain-test-audit/plan.md` — decisions D4-D19.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Your owned files and what they exercise: `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` and siblings (ledger schema/CLI/concurrency), `scripts/` config readers (legacy-config-compat, pool-paths, client-target-url, satellite-tokens-modes).
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — the executors `run-fixture-network.test.ts`/`phases-run-fixture-network.test.ts`/`fixture-network-bookstore.test.ts`/`topic-ownership-fixtures.test.ts` drive directly.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` — fixture inventory.

## 4. Change list and needed interfaces

Owned files: `.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts`, `phases-run-fixture-network.test.ts`, `topic-ownership-fixtures.test.ts`, `unit-outcomes-declared.test.ts`, `deployed-snapshot.test.ts`, `homepage-chain-review.test.ts`, `audit-ttl-reader.test.ts`, `client-target-url.test.ts`, `page-records.test.ts`, `pool-paths.test.ts`, `site-nav-routes.test.ts`, `three-theme-network.test.ts`, `ledger-schema.test.ts`, `legacy-config-compat.test.ts`, `satellite-ledger-cli.test.ts`, `satellite-ledger-concurrency.test.ts`, `satellite-ledger-core.test.ts`, `satellite-ledger-instructions.test.ts`, `satellite-ledger-write-paths.test.ts`, `satellite-tokens-modes.test.ts`. Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-chain-test-audit-u3. Creation commit: e6e6ec18ec (use this exact id in the git reset --soft step). Nothing must land before you; you own no output consumed by same-wave units. Verdict table to the absolute path in criterion 1 (outside git, never committed).

## 5. Do-not, reasons and exceptions

- Never edit anything in the worktree — this unit is audit-only; a contradiction returns a mismatch with evidence. Exception: a revised brief from A.
- Never delete any file or case — deletions belong to the executor wave. Exception: none.
- Never run any `git stash` subcommand — every worktree shares one stash. You should have nothing to stash; if you do, you are off-brief — return a mismatch.
- Run commands unattended: no interactive prompts, no poll/sleep loops; slow commands run once in the foreground with the tool timeout above their expected duration. `three-theme-network` and `site-nav-routes` replay chain pipelines and can cost tens of seconds — budget, prefer `-t '<exact title>$'` single-case invocation for plants. Re-express a harness denial inside the same grant; if impossible, return a mismatch with the denial text verbatim. Never name an env file path on a command line.
- Never stop a process by command-line pattern; use `akrogon stop-run <run-id>`.
- Keep command output only through `akrogon run-check --name u3-<label> -- <cmd>`, citing the `check <label>: <exit> <path>` line. Read back with `akrogon log <path>`.
- No paid or live calls. If a test tries the network, record it as a finding.
Restated: edits and deletions are forbidden because this is the audit-only unit and deletions are the executor's; stash is forbidden because it is shared; unattended commands because no human answers; the only exception is a revised brief from A.

## 6. Ordered steps

1. `cd` your worktree; `bun install --frozen-lockfile --backend=copyfile` (once).
2. Read every owned file whole plus the product source it exercises; `git log --since=2026-11-12 --oneline -- <file>` per file for the history row.
3. Enumerate live cases per file. Write the table skeleton.
4. Verdict per case: apply the reason codes. TEXT = every assert is a text check on framework files — ledger-schema and config files are the obvious candidates, judge honestly per case. When unsure between delete and keep, choose KEEP with the reason.
5. Plants (criterion 4): scratch copy `/home/ivan/.akrogon/scratch-satellite-audit-u3` = `rsync -a --exclude=node_modules --exclude=.git <worktree>/ <scratch>/` + symlink node_modules + `git init` + one base commit. Minimal defect per verdict; candidate red, catcher red, control green after `git checkout -- .`. Record wall time.
6. Fill all verdict rows including `| resources:` annotations on file headers and the criterion-5 note line.
7. Commit nothing. Return.
Advisory size: 20 files (most small; ~2,581 lines total), under 120 turns.

## 7. Commands

- `bun test --isolate ./<path>` per file, `-t '<exact title>$'` for single cases — always through `akrogon run-check --name u3-<label> -- ...`.
- No other test command; never `akrogon verify`, never a full lane.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold. Report back: the verdict-table path, each plant's three cited `check` lines, wall times of plant runs, any network-reaching findings.

Changed files and reasons: <paths and why — expected none>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
