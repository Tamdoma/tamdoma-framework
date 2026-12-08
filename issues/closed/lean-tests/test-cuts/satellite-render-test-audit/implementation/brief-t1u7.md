# Unit brief T1-U7: audit photo-carry (PROTECTED) + photo-relevance-rule + site-address-binding (partial protection)

## 1. Goal

Produce the verdict table for these test files. Plan decisions D4, D5, D6, D9, D13, D14 of `<leaf>/plan.md` where `<leaf>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-render-test-audit`. Read `plan.md` fully before starting — this brief copies the binding parts but the plan holds the wave context.

Your files (repo-relative):

1. `.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts` (541 lines, 28 cases) — **PROTECTED (C-flagged: caught a real defect). Every case verdict is KEEP naming the outcome guarded.**
2. `.claude/skills/test-audit-satellite-network/test/photo-relevance-rule.test.ts` (153 lines, 8 cases)
3. `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` (523 lines, 11 cases)

## 2. Numbered acceptance criteria

1. The verdict table exists at `<leaf>/implementation/verdicts/t1u7.md` in EXACTLY the format at the bottom of this brief, covering every test case of every file, written by you directly (absolute path write; outside git, never committed).
2. Every test case has a verdict row with a code from {DUP, CAUGHT, TEXT, GONE, NOFAIL, KEEP} and one line of reason. DELETE codes: DUP (duplicate of a named test), CAUGHT (a kept end-to-end test catches the same defect), TEXT (every assert is a text/wording check on framework files), GONE (tests a deleted product part), NOFAIL (cannot ever fail). KEEP means keep; its reason names the outcome the case guards. The operator's emphasis is "focus on removing garbage" — but a verdict you cannot evidence is a KEEP, never a guess-delete.
3. DUP/CAUGHT rows name the catcher (`| catcher: <path>`) and carry plant evidence (`| plant: <run-check log paths>`). Catcher stability rule: the catcher may be only (a) a case in the same file, (b) a case in a file of this same unit, (c) the merged protected spines `.claude/hooks/tests/satellite-review-spine.test.ts`, `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` or the runner `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` outcomes, or (d) a file you yourself audit and verdict KEEP in this unit. Never cite a catcher in another unit's or another leaf's files.
4. Every delete verdict for a case touching login/access, money/spend, data loss, or an outside service carries `| risk: yes` and plant evidence even when its code is TEXT/GONE/NOFAIL.
5. File headers carry `| resources:` annotations (`browser`, `server`, `build` for files whose tests start them; `none` otherwise) and `| scriptline:` naming the verify script line the file feeds.
6. Baseline evidence: each file run once green (or its current failure recorded and diagnosed) before your verdicts, cited by run-check log.
7. You write and edit NO test file and NO product file. Zero commits — your deliverable is the table alone. A planned-test problem or a surprising failure is reported in the table/report, never fixed.
8. TEXT applies only when EVERY assert of the case is a wording/text check on framework files. A text assert inside a behavior test does NOT make the case TEXT. Read each case before judging — no file-level shortcuts.
9. PROTECTED files in your unit: `photo-carry` (C-flagged: caught a real defect) — every case in them is KEEP; no delete verdicts, no plants for them. Enumerate and write rows anyway.

## 3. Read-first list

- `<leaf>/plan.md` — decisions D4-D6, D9, D13, D14, D17 and the A2 proof section.
- `<leaf>/design.md` — verdict rules inside the cut-rule/flaky verbatim sections.
- The chain spine binds site addresses end to end through the newest renderer (H8 identity, H6 verifiable bindings); the frozen sweep reproduces closure bytes. For site-address-binding deletion candidates, prefer same-file catcher cases where the behaviors genuinely overlap.
- The files whole, plus the product sources they exercise.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Binding lessons: (a) builds spawned under `bun test` inherit NODE_ENV=test — plant runs that build must delete or override NODE_ENV in the spawn env; (b) `bun test` file args need the `./` prefix; (c) never any `git stash` subcommand; (d) plants must target a state verifiable from declared inputs.

## 4. Change list and needed interfaces

- WRITE (outside git): `<leaf>/implementation/verdicts/t1u7.md` only. Nothing else anywhere.
- `akrogon run-check --name <label> -- <cmd>` wraps every run whose output you cite; cite the `check <label>: <exit> <path>` line. `bun test --isolate ./<path>`; case filter `-t '<substring>'`.
- Your worktree is `/home/ivan/.akrogon/worktrees/framework/satellite-render-test-audit-u7` created at commit `e6e6ec18ec`; node_modules already symlinked. cd there for every command.

## 5. Plant procedure (binding for criteria 3-4)

1. One scratch copy: `rsync -a --exclude=node_modules --exclude=.git /home/ivan/.akrogon/worktrees/framework/satellite-render-test-audit-u7/ /home/ivan/.akrogon/scratch-satrender-audit-t1u7/` then `ln -s /home/ivan/.akrogon/worktrees/framework/satellite-render-test-audit-u7/node_modules /home/ivan/.akrogon/scratch-satrender-audit-t1u7/node_modules`, then inside: `git init -q -b main && git add -A && git -c user.email=w@w -c user.name=w commit -qm base`. Reuse for all plants.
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

Advisory size: 3 files, ~1,217 lines, 47 cases, plus plants — budget up to 75 minutes. Beyond that, mismatch with evidence.

## 8. Commands

- Baselines: `cd /home/ivan/.akrogon/worktrees/framework/satellite-render-test-audit-u7 && akrogon run-check --name t1u7-base-<short> -- bun test --isolate ./<path>`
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
- verdict: exact test title two | code: CAUGHT | reason: <catcher> catches the same defect | catcher: <path> | plant: implementation/check-plant-t1u7-x-....log
```

Every inventory case needs exactly one verdict row naming it verbatim. Extra fields are pipe-suffixed on the verdict line.

## 9. Unit-specific notes

- RUNNER VERDICT DUTY (D13): you own the runner verdict for `.claude/skills/test-audit-satellite-network/scripts/check-photo-relevance-rule.ts` (script `test:photo-relevance-rule`, member of `framework:verify:cheap`). Add a `## runner:` section at the end of your table with its verdict under the same codes.
- `site-address-binding.test.ts` PARTIAL PROTECTION (plan D9): these cases are NEVER deletable — verdict KEEP with protection as the reason: (1) `write-site-domain then the orchestrated build: new host in every site-owned schema position, old host nowhere in dist`, (2) `the new release exists as a frozen version with recorded expectations`, (3) `every earlier frozen file keeps its closure bytes behind the sweep gate`, (4) `every emitted @id/url/ref equals a stored schema string; a rewritten-to-same binding is observed`. Also KEEP any further case you judge binds through the current RENDERER_VERSION frozen bundle or its closure, recording that judgment in the reason. Cases exercising earlier pins, upgrade intents (criterion 7), override/refusal behavior (criterion 5), or mixed-evidence halts are ordinary audit candidates. This file spawns builds — mark `| resources: build`.
