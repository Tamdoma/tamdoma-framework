# Unit brief T1-U5: audit site-design check suite + dilutor-liveness

## 1. Goal

Produce the verdict table for these test files. Plan decisions D4, D5, D6, D9, D13, D14 of `<leaf>/plan.md` where `<leaf>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-render-test-audit`. Read `plan.md` fully before starting — this brief copies the binding parts but the plan holds the wave context.

Your files (repo-relative):

1. `.claude/skills/_shared/scripts/check-site-design.test.ts` (1,344 lines, 52 cases)
2. `.claude/skills/_shared/libraries/site-design.test.ts` (901 lines, 48 cases)
3. `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` (844 lines, 30 cases)

## 2. Numbered acceptance criteria

1. The verdict table exists at `<leaf>/implementation/verdicts/t1u5.md` in EXACTLY the format at the bottom of this brief, covering every test case of every file, written by you directly (absolute path write; outside git, never committed).
2. Every test case has a verdict row with a code from {DUP, CAUGHT, TEXT, GONE, NOFAIL, KEEP} and one line of reason. DELETE codes: DUP (duplicate of a named test), CAUGHT (a kept end-to-end test catches the same defect), TEXT (every assert is a text/wording check on framework files), GONE (tests a deleted product part), NOFAIL (cannot ever fail). KEEP means keep; its reason names the outcome the case guards. The operator's emphasis is "focus on removing garbage" — but a verdict you cannot evidence is a KEEP, never a guess-delete.
3. DUP/CAUGHT rows name the catcher (`| catcher: <path>`) and carry plant evidence (`| plant: <run-check log paths>`). Catcher stability rule: the catcher may be only (a) a case in the same file, (b) a case in a file of this same unit, (c) the merged protected spines `.claude/hooks/tests/satellite-review-spine.test.ts`, `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` or the runner `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` outcomes, or (d) a file you yourself audit and verdict KEEP in this unit. Never cite a catcher in another unit's or another leaf's files.
4. Every delete verdict for a case touching login/access, money/spend, data loss, or an outside service carries `| risk: yes` and plant evidence even when its code is TEXT/GONE/NOFAIL.
5. File headers carry `| resources:` annotations (`browser`, `server`, `build` for files whose tests start them; `none` otherwise) and `| scriptline:` naming the verify script line the file feeds.
6. Baseline evidence: each file run once green (or its current failure recorded and diagnosed) before your verdicts, cited by run-check log.
7. You write and edit NO test file and NO product file. Zero commits — your deliverable is the table alone. A planned-test problem or a surprising failure is reported in the table/report, never fixed.
8. TEXT applies only when EVERY assert of the case is a wording/text check on framework files. A text assert inside a behavior test does NOT make the case TEXT. Read each case before judging — no file-level shortcuts.

## 3. Read-first list

- `<leaf>/plan.md` — decisions D4-D6, D9, D13, D14, D17 and the A2 proof section.
- `<leaf>/design.md` — verdict rules inside the cut-rule/flaky verbatim sections.
- `run-fixture-network.ts` outcomes and `homepage-chain-spine.test.ts` H-cases validate dilutor closure (H9) and eligibility data end to end — strong CAUGHT candidates for dilutor-liveness overlap.
- The files whole, plus the product sources they exercise.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Binding lessons: (a) builds spawned under `bun test` inherit NODE_ENV=test — plant runs that build must delete or override NODE_ENV in the spawn env; (b) `bun test` file args need the `./` prefix; (c) never any `git stash` subcommand; (d) plants must target a state verifiable from declared inputs.

## 4. Change list and needed interfaces

- WRITE (outside git): `<leaf>/implementation/verdicts/t1u5.md` only. Nothing else anywhere.
- `akrogon run-check --name <label> -- <cmd>` wraps every run whose output you cite; cite the `check <label>: <exit> <path>` line. `bun test --isolate ./<path>`; case filter `-t '<substring>'`.
- Your worktree is `/home/ivan/.akrogon/worktrees/framework/satellite-render-test-audit-u5` created at commit `e6e6ec18ec`; node_modules already symlinked. cd there for every command.

## 5. Plant procedure (binding for criteria 3-4)

1. One scratch copy: `rsync -a --exclude=node_modules --exclude=.git /home/ivan/.akrogon/worktrees/framework/satellite-render-test-audit-u5/ /home/ivan/.akrogon/scratch-satrender-audit-t1u5/` then `ln -s /home/ivan/.akrogon/worktrees/framework/satellite-render-test-audit-u5/node_modules /home/ivan/.akrogon/scratch-satrender-audit-t1u5/node_modules`, then inside: `git init -q -b main && git add -A && git -c user.email=w@w -c user.name=w commit -qm base`. Reuse for all plants.
2. Per plant: apply one real defect as an uncommitted working-tree edit in the scratch product source or fixture input; run the deletion-candidate red (wrapped in run-check, `cd` into scratch); run the named catcher red the same way; revert with `git checkout -- .`; one control-green per file on the pristine base. Spine runs can take minutes — batch your plant design so one defect proves candidate-red and catcher-red in as few runs as honestly possible.
3. If the candidate does not go red under a defect it claims to catch, re-verdict NOFAIL instead. If the catcher stays green, the redundancy claim is false — verdict KEEP. Record what happened.
4. Cost discipline: unit-level cases plant in seconds — do them all. Heavy build/boot cases share one defect only when genuinely exercised by each. A plant that cannot run inside your remaining budget after honest effort is recorded as `| plant: deferred-cost` with the exact proving command — never fake it.

## 6. Do-not, reasons and exceptions

- No edits to test or product files, no commits: the audit must not move the ground under its own verdicts; exception: none — a wrong or red test is a mismatch/report item.
- Never `git stash` any subcommand: every worktree of the repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use your scratch copy instead. No exception.
- Commands run unattended: no prompt/confirmation/editor/pager; no hand-written poll or sleep loop; a slow command runs once in the foreground with the tool timeout above its expected run time. A harness denial is re-expressed inside the same grant and identity (simpler single command, configured runner, your own read/edit tools), never around a secret, `.env` or grant rule; when no permitted formulation answers, report it as a mismatch with the denial text verbatim. No command line names an env file path. Reason: no human answers your commands. No exception.
- Return a mismatch with evidence instead of changing scope or guessing: exception is a revised brief from A.
Restating: these exclusions exist because parallel workers share this repository and because unverifiable verdicts destroy the audit's value; the only exception to any of them is an explicit revised brief from A.

## 7. Ordered steps

1. Read plan.md verdict sections, the files whole, the read-first catcher material, and the product sources.
2. Baseline run of each file through run-check (`bun test --isolate`). Record wall time. Run the heaviest file first so you know your time.
3. Enumerate live cases exactly (test titles verbatim), write the table skeleton.
4. Verdicts per case with reasons; check `git log` history rows where a verdict leans on change/red history.
5. Plants per section 5.
6. Complete the table; self-check format by re-reading (every inventory case has exactly one verdict row naming it verbatim).
7. Delete the scratch root; report per section 8 with `hc send` to terminal `t52d`.

Advisory size: 3 files, ~3,089 lines, 130 cases, plus plants — budget up to 90 minutes. Beyond that, mismatch with evidence.

## 8. Commands

- Baselines: `cd /home/ivan/.akrogon/worktrees/framework/satellite-render-test-audit-u5 && akrogon run-check --name t1u5-base-<short> -- bun test --isolate ./<path>`
- Plants as section 5. Never `akrogon verify`, never the full suite.

## 8b. Done-when, evidence and report

Done when: table complete per the criteria, plants recorded, baselines cited, zero commits in your worktree. Report with `hc send` to `t52d`, filling:

Changed files and reasons: none — audit only (or explain)
Tests run: <commands and results, as check citations>
Known limitations: <deferred plants, anything incomplete>
Unverified criteria: <criterion numbers and why, or none>

Plus: verdict counts per code per file, and which files you recommend for whole-file deletion vs partial vs all-keep.

Verdict table format (exact):

```markdown
## file: <repo path> inventory: <n> | resources: none | scriptline: <script>
- case: exact test title one
- verdict: exact test title one | code: KEEP | reason: guards the <outcome>
- verdict: exact test title two | code: CAUGHT | reason: <catcher> catches the same defect | catcher: <path> | plant: implementation/check-plant-t1u5-x-....log
```

Every inventory case needs exactly one verdict row naming it verbatim. Extra fields are pipe-suffixed on the verdict line.

## 9. Unit-specific notes

- RUNNER VERDICT DUTY (D13): you own the runner verdict for `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (script `test:audit-satellite-network:fixtures`). Add a `## runner:` section at the end of your table: read the runner, judge it under the same codes (does it duplicate coverage the surviving tests provide? is it dead? does it guard a real outcome?), verdict KEEP or a delete code with reason. Note its cheap-lane membership (`test:audit-satellite-network` core lane).
- `dilutor-liveness` may probe liveness of dilutor URLs — check carefully whether cases reach outside services (network). Cases exercising outside-service behavior are `| risk: yes`; also a case whose asserts can never fail because responses are structurally empty is NOFAIL evidence, not TEXT.
