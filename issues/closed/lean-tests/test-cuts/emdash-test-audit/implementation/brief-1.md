# Unit brief T0-U1: audit the 8 rescued-by-rerun emdash test files + A5 cause fixes

## 1. Goal

Produce the verdict table for the leaf's eight R-flagged files (test cases rescued by test rerun since 2026-11-12), and fix the flake causes that survive the audit (A5). Plan decisions D4, D5, D6, D9, D10 of `<leaf>/plan.md` where `<leaf>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/emdash-test-audit`. Read `plan.md` fully before starting — this brief copies the binding parts but the plan holds the wave context.

Your files (all in the worktree, repo-relative):

1. `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` (157 lines, R1, flag C — protected, never delete, never remove cases)
2. `.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts` (152 lines, R1)
3. `.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` (792 lines, R1)
4. `.claude/skills/dev-build-emdash/test/static-parity.test.ts` (451 lines, R5)
5. `.claude/skills/dev-build-emdash/test/client-acceptance.test.ts` (448 lines, R1)
6. `.claude/skills/dev-build-emdash/test/route-fidelity.test.ts` (336 lines, R2)
7. `.claude/skills/dev-build-emdash/test/spine.test.ts` (239 lines, R2 — protected spine, never delete, never remove cases)
8. `.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts` (40 lines, R7, flag C — protected)

## 2. Numbered acceptance criteria

1. The verdict table exists at `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/emdash-test-audit/implementation/verdicts/t0-u1.md` in EXACTLY the format below, covering every test case of every file, written by you directly (absolute path write; this file is outside git and never committed).
2. Every test case has a verdict row with a code from {DUP, CAUGHT, TEXT, GONE, NOFAIL, KEEP} and one line of reason. DELETE codes: DUP (duplicate of a named test), CAUGHT (a kept end-to-end test catches the same defect), TEXT (every assert is a text/wording check on framework files — instruction text, doc text, prompt text), GONE (tests a deleted product part), NOFAIL (cannot ever fail). KEEP means keep, and its reason names the outcome the case guards.
3. DUP/CAUGHT rows name the catcher (`| catcher: <path>`) and carry plant evidence (`| plant: <run-check log paths>`) per the plant procedure below. Catcher stability rule: the catcher may be only (a) a case in the same file, (b) a case in a file of this same unit, (c) the protected spine `spine.test.ts`, or (d) a file you yourself audit and verdict KEEP in this unit. Never cite a catcher in another unit's files.
4. Every delete verdict for a case touching login/access, money/spend, data loss, or an outside service carries plant evidence even when its code is TEXT/GONE/NOFAIL.
5. The table's file headers carry `| resources:` annotations: `browser`, `server`, `build` for files whose tests start a browser, a server, or a build (used by a later leaf for serial grouping).
6. A5 cause fixes: for every R-file case that is NOT deleted, the flake cause is named in the table (`| fix: <cause one-liner>` rows on the file section) and fixed in the owning test, helper, or product source. Each fix has evidence: the failure shown under the forced cause (or the recorded historical failure output when the cause cannot be force-reproduced, with your reasoning written) and the green run after the fix. Protected files (1, 7, 8) get cause fixes only — zero deletions.
7. Cause fixes land as ONE commit in your worktree with `Test-Change:` trailers for every test file touched. Audit-only files have no commits.
8. You write and edit no test EXCEPT the A5 cause-fix edits of criterion 6 (this leaf's explicit exception). No new test file, no new test case, ever.
9. Baseline evidence: each of the 8 files run once green (or its current failure recorded and diagnosed) before your verdicts, cited by run-check log.

## 3. Read-first list

- `<leaf>/plan.md` — decisions D4-D10, D16, D17 and the A2/A5 proof sections.
- `<leaf>/design.md` — the leaf architecture, protected list, exclusions.
- `.claude/skills/dev-build-emdash/test/spine.test.ts` and `../scripts/spine.ts` — what the protected spine proves end-to-end; it is your primary CAUGHT catcher.
- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` — the server harness behind the local-dev flakes.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.
- Lessons that bind you: (a) a build spawned inside `bun test` inherits `NODE_ENV=test` and emits dev bytes — plant/verify runs that build must delete or override NODE_ENV in the spawn env; (b) `bun test` file arguments need the `./` prefix or they are name filters that run nothing green; (c) never any `git stash` subcommand in any worktree — stage as a WIP commit instead; (d) plants must target a state verifiable from declared inputs, not invisible wording.

## 4. Change list and needed interfaces

- WRITE (outside git): `implementation/verdicts/t0-u1.md` — the verdict table.
- EDIT (in your worktree, only for cause fixes): test files of your unit, test helpers under `.claude/skills/dev-build-emdash/test/helpers/` or `dev-build-astro/kit/emdash/local-dev.ts` and product source files a diagnosed cause lives in. Nothing else. Never `package.json`. Never `.claude/hooks/tests/verify-on-demand.txt`.
- Diagnosis evidence sources: `git log --follow -p` on each R file, `akrogon flaky` output (run it in the leaf worktree — it lists rescued test titles with counts and dates; match your files' case titles), and the rescue counts in the design list. For each flaky case answer: what made it red on the first run and green on rerun? Timing/deadline? Port? Leftover process? Order dependence? Environment (NODE_ENV)? Missing cleanup?
- Interfaces: `akrogon run-check --name <label> -- <cmd>` wraps every run whose output you cite; cite the `check <label>: <exit> <path>` line. `akrogon log <path>` reads it back. Bun 1.4.5; tests run with `bun test --isolate ./<path>`; case filtering `bun test --isolate ./<path> -t '<substring of test title>'`.

## 5. Plant procedure (binding for criteria 3 and 4)

A plant proves: the defect the deleted case catches is still caught by the named catcher. Shape:

1. One scratch copy per unit: `rsync -a --exclude=node_modules --exclude=.git <your worktree>/ /home/ivan/.akrogon/scratch-emdash-audit-t0u1/` then `ln -s <your worktree>/node_modules /home/ivan/.akrogon/scratch-emdash-audit-t0u1/node_modules`, then inside the scratch `git init -q -b main && git add -A && git -c user.email=w@w -c user.name=w commit -qm base`. Reuse this one scratch for all your plants.
2. Choose a REAL defect in the product source (or harness input) the deleted case exercises — a boundary the case exists to catch. One defect per plant run; prefer defects several cases genuinely share (batch planting) but never claim a case a defect does not exercise.
3. Apply the defect as a working-tree edit in the scratch (never commit it). Run the deletion-candidate test red: `akrogon run-check --name plant-t0u1-<file>-<n> -- sh -c 'cd /home/ivan/.akrogon/scratch-emdash-audit-t0u1 && exec bun test --isolate ./<path> -t "<case pattern>"'` — expected exit NON-zero, failing output shown.
4. Run the named catcher the same way — expected NON-zero (it catches the defect). If the catcher runs through a different invocation (spine: `bun .claude/skills/dev-build-emdash/scripts/spine.ts` or its test file), use that.
5. Revert: `git checkout -- .` inside the scratch (plus remove untracked plant files if you created any). Control run: the candidate test green on the pristine base — proves the plant, not drift, caused the red. One control per file covers all its plants when the file is otherwise untouched.
6. If the candidate does NOT go red under a defect it claims to catch, that case is a NOFAIL candidate instead — re-verdict. If the catcher stays green when the candidate is red, the redundancy claim is FALSE: the verdict must become KEEP. Record what happened either way.
7. Cost discipline: unit-level cases (pure logic, fast) plant in seconds — do them all. Orchestration-heavy cases (build/server/boot, minutes per run): plant only the verdicts that need it, share defects across cases when honest, and use `-t` filtering. A plant that cannot be run inside your remaining budget after honest effort is recorded as `| plant: deferred-cost` with the exact command that WOULD prove it — never fake it, and expect objections.

## 6. Ordered steps

1. Read plan.md, design.md verdict sections, the 8 files whole, and the product source areas they exercise. Check out no other work.
2. Run `akrogon flaky` in the leaf worktree and `git log --follow` per R file; write per-file flake-cause hypotheses.
3. Baseline run of each file (green or diagnosed failure) through run-check, from your worktree. Heavy files may run case by case with `-t` if the whole file exceeds ~10 minutes; record wall time.
4. Verdict pass: write the table skeleton (file sections, case inventory lines `- case: <exact title>`), then verdicts with reasons. Enumerate exact test titles from the source.
5. Plants for the verdicts that need them.
6. Cause fixes for surviving flaky cases, each with forced-failure/green-after evidence. Commit as one commit in your worktree; the commit message ends with `Test-Change: <exact repo path> cause fix for rerun-rescued flake, brief A5` per test file touched, in the final trailer block.
7. Final table completion: every row filled, `resources:` annotations, `fix:` lines, plant citations. Verify your table parses against the format in section 2 of this brief (self-check by reading it once more).
8. Report per section 8. Delete your scratch root after the report is written.

Advisory size: 8 files, ~2,600 lines of tests plus source reading, plants and up to a handful of cause fixes — this is the heaviest audit unit; budget up to 90 minutes of wall time. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

- Baselines: `cd <your worktree> && akrogon run-check --name t0u1-base-<short> -- bun test --isolate ./<path>` (heavy files: with `-t` per case group).
- Plants: exactly as section 5, from the leaf worktree cwd for run-check or with the `sh -c 'cd ... && exec ...'` wrapper.
- Cause-fix proof: the forced-cause run (red) and post-fix run (green), both through run-check.
- Never `akrogon verify`, never the full suite — those are A's.

## 8. Done-when, evidence and report

Done when: the table is complete per criteria 1-5, plants recorded per 3-4, cause fixes committed with forced-red/green-after evidence per 6, baseline citations present. Report with `hc send` to your parent, filling these four lines (they may be long — use the heredoc form from your template instructions):

Changed files and reasons: <worktree edits for cause fixes with commit id, or "none — audit only">
Tests run: <commands and results, as check citations>
Known limitations: <deferred plants, unreproducible causes, anything incomplete>
Unverified criteria: <criterion numbers and why, or none>

Plus in the same report: the count of verdicts per code (KEEP/DUP/CAUGHT/TEXT/GONE/NOFAIL) per file, and the list of files you verdicted with whole-file deletion recommendation (every case a delete code) vs partial vs all-keep.

Verdict table format (exact):

```markdown
## file: .claude/skills/dev-build-emdash/test/static-parity.test.ts inventory: 4 | resources: server build
- case: exact test title one
- case: exact test title two
- verdict: exact test title one | code: KEEP | reason: guards the dist-vs-src parity outcome end to end | resources:
- verdict: exact test title two | code: CAUGHT | reason: the spine's served-page step catches the same missing asset | catcher: .claude/skills/dev-build-emdash/test/spine.test.ts | plant: implementation/check-plant-t0u1-parity-1-....log
- fix: <only on files with A5 fixes> cause one-liner and evidence log path
```

Notes: the inventory count is the number of `- case:` lines; verdict rows must cover every inventory case exactly once, naming it verbatim. Extra fields (`catcher`, `plant`, `resources`) are pipe-suffixed on the verdict line. The `fix:` lines are file-level, after the verdict rows.
