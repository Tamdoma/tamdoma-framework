# Brief: satellite-chain-test-audit unit U1 — chain replay family audit

## 1. Goal

Audit every test case in the 10 chain-replay-family files of this leaf (plan D1-U1), write the verdict table `verdicts/u1.md`, run the plants the verdicts require, diagnose and fix the rescue causes of the R-flagged files, and commit only the cause fixes. Plan decisions D4-D10, D17; brief criteria A1, A2, A5.

## 2. Numbered acceptance criteria

1. Every test case in the 10 owned files has one verdict row with a code in `DUP`/`CAUGHT`/`TEXT`/`GONE`/`NOFAIL`/`KEEP` and a one-line reason in `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-chain-test-audit/implementation/verdicts/u1.md`, table format exactly: file header `## file: <repo path> inventory: <n> resources: <browser|server|build if any>`, then `- case: <exact test title>` lines, then `- verdict: <exact case title> | code: <CODE> | reason: <one line>` rows with `| catcher: <path>` on DUP/CAUGHT, `| plant: <run-check log path>` where planted, `| risk: <area>` when the case touches login/access, money/spend, data loss or an outside service, `| fix: <cause one-liner>` for cause-fixed cases. `<n>` is the live case count you enumerate. chainTest cases ARE cases: `chainTest(import.meta.path, '<title>', ...)` registers one bun test of that exact title. Files the design counts as 0 cases (chain-evidence-replay, site-design-chain) really carry cases — count them.
2. Inventory rows and verdict rows cover exactly the live cases: no case missing a verdict, no verdict naming a non-existent case. You write and edit NO test as part of verdicting; the only test-file edits allowed are A5 cause fixes in your owned files.
3. Catcher citations obey the coherence rule: same file, same unit (your 10 files), a C-protected file (`chain-recorded-audit`, `chain-evidence.test`, `chain-capture-private-browser`, `chain-evidence-replay`, `site-design-chain`, `chain-timeout`, `v2-close-order` — all inside your unit except v2-close-order), or the kept spine `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts`. Never a non-protected file outside your unit. A case whose only catcher is out of reach stays KEEP with the note in its reason.
4. Every DUP/CAUGHT delete verdict and every `| risk:`-marked delete verdict has plant evidence per section 6 step order: candidate red under the plant, named catcher red under the same plant, control green after revert — each run through `akrogon run-check` and cited as `check <label>: <exit> <path>`. TEXT/GONE/NOFAIL deletes need no plant.
5. Protected files (`chain-recorded-audit` R9, `chain-evidence` R3, `chain-capture-private-browser` R2, `chain-evidence-replay` R1, `site-design-chain` R1, `chain-timeout`) get only KEEP verdicts. Their rows still carry the outcome each guards.
6. A5: for each R file in your unit (the five protected ones plus `run-fixture-network` R1), the rescue cause is diagnosed and either fixed (failure shown under the forced cause, gone after, both runs cited) or recorded as already fixed by the spine-trim merge with evidence: `akrogon flaky` rows for the file's cases all predate 2026-12-04 (the spine-trim merge date), and the mechanism is one the trim's loud-skip/input-validation changes (commits `9856b47e43`, `b00101ad3f`) plausibly removed — say which in one line. If any flaky row for the file postdates 2026-12-04, the trim did not fix it and a real cause fix is required. `run-fixture-network` cases may alternatively be deleted under the normal verdict rules; only surviving cases need cause fixes.
7. Cause-fix commits carry `Test-Change:` trailers per edited test file (format in section 8). Non-test helper edits (chain-test.ts, chain-evidence.ts, run-fixture-network.ts, product lines the verdict row names) go in the same commit series.
8. Your final commit is ONE commit (soft-reset pattern, section 5). No deletions of any file or case — deletion is the executor's job, a later wave.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-chain-test-audit/plan.md` — decisions D4-D19 (copy of record).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- `.claude/workspaces/seo/satellite-network/test/chain-test.ts` — the chainTest self-respawn harness.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — the fixture runner the chain tests exercise.
- `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` — the trimmed kept spine; read its cases before any CAUGHT verdict.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` — fixture tree inventory and step table.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/satellite-spine-trim/plan.md` — what the spine leaf already kept/cut (S2/S3/H8 outcomes, R1-R3 runner trims).

## 4. Change list and needed interfaces

Owned files (audit only): `.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts` (R9 C), `chain-evidence.test.ts` (R3 C), `chain-capture-private-browser.test.ts` (R2 C), `chain-evidence-replay.test.ts` (R1 C), `site-design-chain.test.ts` (R1 C), `run-fixture-network.test.ts` (R1), `chain-timeout.test.ts` (C), `chain-capture-font-gate.test.ts`, `chain-capture-refresh.test.ts`, `chain-design-close.test.ts`. Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-chain-test-audit-u1. Creation commit: e6e6ec18ec (use this exact id in the git reset --soft step). Nothing must land before you; you own no output consumed by same-wave units. Your verdict table goes to the absolute registered-checkout path in criterion 1 (outside git, never committed).

## 5. Do-not, reasons and exceptions

- Never delete or edit a test file or case for verdicting — the executor wave does deletions; your edits are cause fixes only. Exception: none.
- Never edit `package.json`, fixtures, or files outside your 10 owned test files plus the test helpers (`chain-test.ts`, `chain-evidence.ts`, `run-fixture-network.ts`) and product lines a recorded cause fix requires. Exception: a helper edit other units' verdicts depend on reading returns a mismatch instead.
- A planned-test problem is impossible here (no planned tests); a contradiction between brief and reality returns a mismatch with evidence, never a scope change. Exception: a revised brief from A.
- Never run any `git stash` subcommand — every worktree shares one stash and a pop can lift a sibling worker's edit. To set work aside: commit it as WIP; before returning run `git reset --soft <creation commit>` and make the unit's single returned commit. To inspect base behavior use a second worktree or your scratch copy.
- Run commands unattended: no interactive prompts, no poll/sleep loops; slow commands run once in the foreground with the tool timeout above their expected duration; chain replay cases can take tens of seconds each — budget your runs, prefer `-t <exact title>` single-case invocation for plants and cause-fix evidence. Re-express a harness denial inside the same grant; if impossible, return a mismatch with the denial text verbatim. Never name an env file path on a command line.
- Never stop a process by command-line pattern (`pkill -f`, `killall`); use `akrogon stop-run <run-id>`; a run you cannot stop is returned as stuck.
- Keep command output only through `akrogon run-check --name <label> -- <cmd>`, citing the `check <label>: <exit> <path>` line. Read back with `akrogon log <path>`.
- No paid or live calls: every satellite test replays committed recordings headlessly. If a test tries the network, that is a finding, record it.
Restated: deletions, package.json, fixtures and foreign files are forbidden because they belong to later waves or other leaves; stash is forbidden because it is shared; unattended commands because no human answers; the only exceptions are a revised brief from A.

## 6. Ordered steps

1. `cd` your worktree; `bun install --frozen-lockfile --backend=copyfile` (once).
2. Read the R files first, in this order: `chain-recorded-audit` (R9 — heaviest), `chain-evidence` (R3), `chain-capture-private-browser` (R2), `chain-evidence-replay`, `site-design-chain`, `run-fixture-network`. For each: read the file whole, the product/harness it exercises, `git log --since=2026-11-12 --oneline -- <file>` in the worktree, and `akrogon flaky` rows for its case titles (run `akrogon flaky`, no flags).
3. Then read the four non-R files the same way (T2 files verdicted only after R files per plan D9).
4. Enumerate live cases per file (source read; `bun test --isolate ./<path> --print-test-file-count` or a list-run if useful). Write the table skeleton.
5. Verdict per case: apply the reason codes. TEXT = every assert is a text check on framework files. NOFAIL = cannot fail. CAUGHT usually cites the kept spine or a protected file — read the spine cases before claiming. When unsure between delete and keep, choose KEEP with the reason; deletion unproven is worse.
6. Plants (criterion 4): scratch copy `/home/ivan/.akrogon/scratch-satellite-audit-u1` = `rsync -a --exclude=node_modules --exclude=.git <worktree>/ <scratch>/` + symlink node_modules + `git init` + one base commit. Choose the minimal defect per verdict (one defect per file where its cases genuinely share it). Apply, run candidate red via `bun test --isolate ./<path> -t '<exact title>'` inside the scratch, run named catcher red the same way, `git checkout -- .`, control green of the candidate. Record wall time in your report.
7. Cause fixes (criterion 6): diagnose, fix in the owning test/helper/product line, show fail-forced then pass-after. For already-fixed-by-trim cases record the two commits and the one-line mechanism match.
8. Fill all verdict rows including `| resources:` annotations on file headers (browser/server/build starters).
9. `git reset --soft <creation commit>`, one commit, message `test(lean-tests): satellite-chain-test-audit U1 chain-family audit — cause fixes` with `Test-Change:` trailers per edited test file. If you made zero edits, commit nothing and say so.
Advisory size: 10 files, under 100 turns.

## 7. Commands

- `bun test --isolate ./<path>` per file (from the worktree root), `-t '<exact title>$'` for single cases — always through `akrogon run-check --name u1-<label> -- ...`.
- `akrogon flaky` (read-only).
- No other test command; never `akrogon verify`, never a full lane.

## 8. Done-when, evidence and report

Done when criteria 1-8 hold. Report back: the verdict-table path (the file itself is the evidence), the single commit id (or "no edits"), each plant's three cited `check` lines, each cause fix's forced-red and pass-after citations, wall times of plant runs, the flaky-row analysis per R file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
