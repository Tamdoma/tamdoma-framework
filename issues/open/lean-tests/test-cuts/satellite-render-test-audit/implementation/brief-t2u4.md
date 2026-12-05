# Unit brief T2-U4: audit frozen/sweep cluster (6 PROTECTED files) + small render files

## 1. Goal

Produce the verdict table for these test files. Plan decisions D4, D5, D6, D9, D13, D14 of `<leaf>/plan.md` where `<leaf>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-render-test-audit`. Read `plan.md` fully before starting — this brief copies the binding parts but the plan holds the wave context.

Your files (repo-relative):

1. `.claude/skills/dev-render-satellite/test/frozen-contact-package.test.ts` (57 lines, 1 cases) — **PROTECTED (renderer sweep file). Every case verdict is KEEP naming the outcome guarded.**
2. `.claude/skills/dev-render-satellite/test/render-frozen-nav.test.ts` (166 lines, 1 cases) — **PROTECTED (renderer sweep file). Every case verdict is KEEP naming the outcome guarded.**
3. `.claude/skills/dev-render-satellite/test/render-frozen-tight-list.test.ts` (215 lines, 1 cases) — **PROTECTED (renderer sweep file). Every case verdict is KEEP naming the outcome guarded.**
4. `.claude/skills/dev-render-satellite/test/render-frozen-titles.test.ts` (210 lines, 1 cases) — **PROTECTED (renderer sweep file). Every case verdict is KEEP naming the outcome guarded.**
5. `.claude/skills/dev-render-satellite/test/render-pinned-runtime.test.ts` (18 lines, 1 cases) — **PROTECTED (renderer sweep file). Every case verdict is KEEP naming the outcome guarded.**
6. `.claude/skills/dev-render-satellite/test/record-expectations.test.ts` (71 lines, 2 cases) — **PROTECTED (renderer sweep file — tests the sweep machinery itself). Every case verdict is KEEP naming the outcome guarded.**
7. `.claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts` (448 lines, 10 cases)
8. `.claude/skills/dev-render-satellite/test/fixture-once.test.ts` (136 lines, 3 cases)
9. `.claude/skills/dev-render-satellite/test/fixture-ctx.test.ts` (45 lines, 3 cases)
10. `.claude/skills/dev-render-satellite/test/link-states-stylesheet.test.ts` (115 lines, 1 cases)
11. `.claude/skills/dev-render-satellite/test/render-page.test.ts` (86 lines, 8 cases)
12. `.claude/skills/dev-render-satellite/test/body-h1.test.ts` (62 lines, 4 cases)
13. `.claude/skills/dev-render-satellite/test/new-pooled-refusal.test.ts` (35 lines, 1 cases)

## 2. Numbered acceptance criteria

1. The verdict table exists at `<leaf>/implementation/verdicts/t2u4.md` in EXACTLY the format at the bottom of this brief, covering every test case of every file, written by you directly (absolute path write; outside git, never committed).
2. Every test case has a verdict row with a code from {DUP, CAUGHT, TEXT, GONE, NOFAIL, KEEP} and one line of reason. DELETE codes: DUP (duplicate of a named test), CAUGHT (a kept end-to-end test catches the same defect), TEXT (every assert is a text/wording check on framework files), GONE (tests a deleted product part), NOFAIL (cannot ever fail). KEEP means keep; its reason names the outcome the case guards. The operator's emphasis is "focus on removing garbage" — but a verdict you cannot evidence is a KEEP, never a guess-delete.
3. DUP/CAUGHT rows name the catcher (`| catcher: <path>`) and carry plant evidence (`| plant: <run-check log paths>`). Catcher stability rule: the catcher may be only (a) a case in the same file, (b) a case in a file of this same unit, (c) the merged protected spines `.claude/hooks/tests/satellite-review-spine.test.ts`, `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` or the runner `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` outcomes, or (d) a file you yourself audit and verdict KEEP in this unit. Never cite a catcher in another unit's or another leaf's files.
4. Every delete verdict for a case touching login/access, money/spend, data loss, or an outside service carries `| risk: yes` and plant evidence even when its code is TEXT/GONE/NOFAIL.
5. File headers carry `| resources:` annotations (`browser`, `server`, `build` for files whose tests start them; `none` otherwise) and `| scriptline:` naming the verify script line the file feeds.
6. Baseline evidence: each file run once green (or its current failure recorded and diagnosed) before your verdicts, cited by run-check log.
7. You write and edit NO test file and NO product file. Zero commits — your deliverable is the table alone. A planned-test problem or a surprising failure is reported in the table/report, never fixed.
8. TEXT applies only when EVERY assert of the case is a wording/text check on framework files. A text assert inside a behavior test does NOT make the case TEXT. Read each case before judging — no file-level shortcuts.
9. PROTECTED files in your unit: `frozen-contact-package` (renderer sweep file); `render-frozen-nav` (renderer sweep file); `render-frozen-tight-list` (renderer sweep file); `render-frozen-titles` (renderer sweep file); `render-pinned-runtime` (renderer sweep file); `record-expectations` (renderer sweep file — tests the sweep machinery itself) — every case in them is KEEP; no delete verdicts, no plants for them. Enumerate and write rows anyway.

## 3. Read-first list

- `<leaf>/plan.md` — decisions D4-D6, D9, D13, D14, D17 and the A2 proof section.
- `<leaf>/design.md` — verdict rules inside the cut-rule/flaky verbatim sections.
- For the unprotected files: same-file catchers preferred. The protected sweep coverage is NOT a legal catcher for redundancy deletion (it is protected but outside the legal catcher list for your deletes — actually it IS citable as a KEEP-verdicted file in your own unit per rule (d): you audit and verdict KEEP `record-expectations.test.ts` in this unit, so it qualifies as a same-unit KEEP file catcher. Cite it only for defects the sweep genuinely reproduces).
- The files whole, plus the product sources they exercise.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Binding lessons: (a) builds spawned under `bun test` inherit NODE_ENV=test — plant runs that build must delete or override NODE_ENV in the spawn env; (b) `bun test` file args need the `./` prefix; (c) never any `git stash` subcommand; (d) plants must target a state verifiable from declared inputs.

## 4. Change list and needed interfaces

- WRITE (outside git): `<leaf>/implementation/verdicts/t2u4.md` only. Nothing else anywhere.
- `akrogon run-check --name <label> -- <cmd>` wraps every run whose output you cite; cite the `check <label>: <exit> <path>` line. `bun test --isolate ./<path>`; case filter `-t '<substring>'`.
- Your worktree is `/home/ivan/.akrogon/worktrees/framework/satellite-render-test-audit-u11` created at commit `e6e6ec18ec`; node_modules already symlinked. cd there for every command.

## 5. Plant procedure (binding for criteria 3-4)

1. One scratch copy: `rsync -a --exclude=node_modules --exclude=.git /home/ivan/.akrogon/worktrees/framework/satellite-render-test-audit-u11/ /home/ivan/.akrogon/scratch-satrender-audit-t2u4/` then `ln -s /home/ivan/.akrogon/worktrees/framework/satellite-render-test-audit-u11/node_modules /home/ivan/.akrogon/scratch-satrender-audit-t2u4/node_modules`, then inside: `git init -q -b main && git add -A && git -c user.email=w@w -c user.name=w commit -qm base`. Reuse for all plants.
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

Advisory size: 13 files, ~1,664 lines, 37 cases, plus plants — budget up to 75 minutes. Beyond that, mismatch with evidence.

## 8. Commands

- Baselines: `cd /home/ivan/.akrogon/worktrees/framework/satellite-render-test-audit-u11 && akrogon run-check --name t2u4-base-<short> -- bun test --isolate ./<path>`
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
- verdict: exact test title two | code: CAUGHT | reason: <catcher> catches the same defect | catcher: <path> | plant: implementation/check-plant-t2u4-x-....log
```

Every inventory case needs exactly one verdict row naming it verbatim. Extra fields are pipe-suffixed on the verdict line.

## 9. Unit-specific notes

- SIX of your files are PROTECTED renderer-sweep files (plan D9 family 2): every case in them is KEEP with the protection named as the outcome guarded. Enumerate and write rows anyway. No plants needed for protected rows.
- RUNNER VERDICT DUTY (D13): you own the runner verdict for `.claude/skills/dev-render-satellite/test/record-expectations.ts` — the frozen sweep runner itself, invoked on-demand via `test:renderer-sweep-gate`. It is protected; its verdict is KEEP unless you find concrete evidence it is dead. Add the `## runner:` section at the end of your table.
- `renderer-pair-release`, `fixture-once`, `fixture-ctx`, `render-page`, `body-h1`, `new-pooled-refusal`, `link-states-stylesheet` are ordinary audit candidates — check NOFAIL tautologies and TEXT pinning carefully in these small files.
