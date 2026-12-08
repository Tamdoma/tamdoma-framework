# Brief: satellite-chain-test-audit unit U2 — v2 lifecycle family audit

## 1. Goal

Audit every test case in the 9 v2-lifecycle-family files of this leaf (plan D1-U2), write the verdict table `verdicts/u2.md`, run the plants the verdicts require, diagnose and fix the rescue causes of the two R-flagged files, and commit only the cause fixes. Plan decisions D4-D10, D17; brief criteria A1, A2, A5.

## 2. Numbered acceptance criteria

1. Every test case in the 9 owned files has one verdict row with a code in `DUP`/`CAUGHT`/`TEXT`/`GONE`/`NOFAIL`/`KEEP` and a one-line reason in `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-chain-test-audit/implementation/verdicts/u2.md`, table format exactly: file header `## file: <repo path> inventory: <n> resources: <browser|server|build if any>`, then `- case: <exact test title>` lines, then `- verdict: <exact case title> | code: <CODE> | reason: <one line>` rows with `| catcher: <path>` on DUP/CAUGHT, `| plant: <run-check log path>` where planted, `| risk: <area>` when the case touches login/access, money/spend, data loss or an outside service, `| fix: <cause one-liner>` for cause-fixed cases. `<n>` is the live case count you enumerate.
2. Inventory rows and verdict rows cover exactly the live cases: no case missing a verdict, no verdict naming a non-existent case. You write and edit NO test as part of verdicting; the only test-file edits allowed are A5 cause fixes in your owned files.
3. Catcher citations obey the coherence rule: same file, same unit (your 9 files), a C-protected file (`v2-close-order` inside your unit; also `chain-recorded-audit`, `chain-evidence.test`, `chain-capture-private-browser`, `chain-evidence-replay`, `site-design-chain`, `chain-timeout` outside it), or the kept spine `homepage-chain-spine.test.ts`. Never a non-protected file outside your unit. A case whose only catcher is out of reach stays KEEP with the note in its reason.
4. Every DUP/CAUGHT delete verdict and every `| risk:`-marked delete verdict has plant evidence: candidate red under the plant, named catcher red under the same plant, control green after revert — each run through `akrogon run-check` and cited as `check <label>: <exit> <path>`. TEXT/GONE/NOFAIL deletes need no plant. For this leaf concretely: ledger overwrite/discard paths are data-loss surface; anything touching domain purchase or deploy is money/outside-service surface.
5. Protected file in your unit (`v2-close-order` C) gets only KEEP verdicts, rows carrying the outcome each guards.
6. A5: for `rework-content-review` (R2) and `body-binding` (R1): cases may be deleted under the normal verdict rules; every surviving case gets its rescue cause diagnosed and fixed (failure shown under the forced cause, gone after, both runs cited) or recorded as already fixed by a named merged commit with the one-line mechanism match. Input: `akrogon flaky` rows for the case titles and the file's `git log` since 2026-11-12.
7. Cause-fix commits carry `Test-Change:` trailers per edited test file (format in section 8). Test-helper or product-line edits a recorded fix requires go in the same commit series.
8. Your final commit is ONE commit (soft-reset pattern, section 5). No deletions of any file or case — deletion is the executor's job, a later wave.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-chain-test-audit/plan.md` — decisions D4-D19.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Your owned files and the v2 machinery they exercise: `.claude/workspaces/seo/satellite-network/scripts/` (satellite-ledger, v2 entry/close machinery) — read what each test drives before verdicting.
- `.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts` — the protected sibling, your strongest legal catcher.

## 4. Change list and needed interfaces

Owned files: `.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts` (R2), `body-binding.test.ts` (R1), `v2-bindings.test.ts`, `v2-blocked-entry.test.ts`, `v2-close-order.test.ts` (C), `v2-entry-phases.test.ts`, `v2-parallel.test.ts`, `v2-resume.test.ts`, `update-cycle.test.ts`. Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-chain-test-audit-u2. Creation commit: e6e6ec18ec (use this exact id in the git reset --soft step). Nothing must land before you; you own no output consumed by same-wave units. Verdict table to the absolute path in criterion 1 (outside git, never committed).

## 5. Do-not, reasons and exceptions

- Never delete or edit a test file or case for verdicting — the executor wave does deletions; your edits are cause fixes only. Exception: none.
- Never edit `package.json`, fixtures, or files outside your 9 owned test files plus test helpers and product lines a recorded cause fix requires. Exception: a foreign edit returns a mismatch instead.
- A contradiction between brief and reality returns a mismatch with evidence, never a scope change. Exception: a revised brief from A.
- Never run any `git stash` subcommand — every worktree shares one stash. To set work aside: commit as WIP; before returning `git reset --soft <creation commit>` and make the unit's single returned commit.
- Run commands unattended: no interactive prompts, no poll/sleep loops; slow commands run once in the foreground with the tool timeout above their expected duration. Re-express a harness denial inside the same grant; if impossible, return a mismatch with the denial text verbatim. Never name an env file path on a command line.
- Never stop a process by command-line pattern; use `akrogon stop-run <run-id>`.
- Keep command output only through `akrogon run-check --name u2-<label> -- <cmd>`, citing the `check <label>: <exit> <path>` line. Read back with `akrogon log <path>`.
- No paid or live calls; these tests use fixture networks and temp project roots. If a test tries the network, record it as a finding.
Restated: deletions, package.json, fixtures and foreign files are forbidden because they belong to later waves or other leaves; stash is forbidden because it is shared; unattended commands because no human answers; the only exceptions are a revised brief from A.

## 6. Ordered steps

1. `cd` your worktree; `bun install --frozen-lockfile --backend=copyfile` (once).
2. Read the R files first: `rework-content-review` (R2), `body-binding` (R1) — file whole, the machinery exercised, `git log --since=2026-11-12 --oneline -- <file>`, `akrogon flaky` rows.
3. Then the seven T2 files the same way.
4. Enumerate live cases per file. Write the table skeleton.
5. Verdict per case: apply the reason codes. TEXT = every assert is a text check on framework files. When unsure between delete and keep, choose KEEP with the reason.
6. Plants (criterion 4): scratch copy `/home/ivan/.akrogon/scratch-satellite-audit-u2` = `rsync -a --exclude=node_modules --exclude=.git <worktree>/ <scratch>/` + symlink node_modules + `git init` + one base commit. Minimal defect per verdict; candidate red, catcher red, control green after `git checkout -- .`. Record wall time.
7. Cause fixes (criterion 6).
8. Fill all verdict rows including `| resources:` annotations on file headers.
9. `git reset --soft <creation commit>`, one commit `test(lean-tests): satellite-chain-test-audit U2 v2-family audit — cause fixes` with `Test-Change:` trailers per edited test file. Zero edits means no commit — say so.
Advisory size: 9 files, under 110 turns (body-binding alone is 671 lines / 11 cases).

## 7. Commands

- `bun test --isolate ./<path>` per file, `-t '<exact title>$'` for single cases — always through `akrogon run-check --name u2-<label> -- ...`.
- `akrogon flaky` (read-only).
- No other test command; never `akrogon verify`, never a full lane.

## 8. Done-when, evidence and report

Done when criteria 1-8 hold. Report back: the verdict-table path, the single commit id (or "no edits"), each plant's three cited `check` lines, each cause fix's forced-red and pass-after citations, wall times of plant runs, the flaky-row analysis per R file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
