# Unit brief T2-U8: audit gates, smalls, helpers, live-logic, unit/* (25 files)

## 1. Goal

Produce the verdict table for three often-changed emdash-area test files. Plan decisions D4, D5, D6 of `<leaf>/plan.md` where `<leaf>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/emdash-test-audit`. Read `plan.md` fully before starting — this brief copies the binding parts but the plan holds the wave context.

Your files (repo-relative):

1. `.claude/skills/dev-build-emdash/test/simple-banner.test.ts` (151 lines, 1 case)
2. `.claude/skills/dev-build-emdash/test/removal-persistence.test.ts` (103 lines, 1 case)
3. `.claude/skills/dev-build-emdash/test/markdown-roundtrip.test.ts` (76 lines, 10 cases)
4. `.claude/skills/dev-build-emdash/test/contrast.test.ts` (68 lines, 8 cases)
5. `.claude/skills/dev-build-emdash/test/verify-emdash-compare.test.ts` (58 lines, 3 cases)
6. `.claude/skills/dev-build-emdash/test/json-ld-route-map.test.ts` (46 lines, 1 case)
7. `.claude/skills/dev-build-emdash/test/import-validators.test.ts` (26 lines, 1 case)
8. `.claude/skills/dev-build-emdash/test/placeholder-worker.test.ts` (21 lines, 1 case)
9. `.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts` (289 lines, 15 cases)
10. `.claude/skills/dev-build-emdash/test/gates/dist-dir.test.ts` (215 lines, 16 cases)
11. `.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts` (174 lines, 3 cases)
12. `.claude/skills/dev-build-emdash/test/gates/run-gates.test.ts` (72 lines, 3 cases)
13. `.claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts` (43 lines, 1 case)
14. `.claude/skills/dev-build-emdash/test/gates/coverage-dist-root.test.ts` (36 lines, 1 case)
15. `.claude/skills/dev-build-emdash/test/gates/image-dist-report.test.ts` (32 lines, 1 case)
16. `.claude/skills/dev-build-emdash/test/gates/conversion-dist-root.test.ts` (29 lines, 1 case)
17. `.claude/skills/dev-build-emdash/test/helpers/copy-fixture.test.ts` (58 lines, 3 cases)
18. `.claude/skills/dev-build-emdash/test/live/cache-proof-live.test.ts` (226 lines, 16 cases)
19. `.claude/skills/dev-build-emdash/test/unit/emdash-api.test.ts` (275 lines, 13 cases)
20. `.claude/skills/dev-build-emdash/test/unit/block-mapping.test.ts` (253 lines, 16 cases)
21. `.claude/skills/dev-build-emdash/test/unit/capture.test.ts` (183 lines, 6 cases)
22. `.claude/skills/dev-build-emdash/test/unit/redirect-split.test.ts` (121 lines, 13 cases)
23. `.claude/skills/dev-build-emdash/test/unit/offer-content.test.ts` (109 lines, 3 cases)
24. `.claude/skills/dev-build-emdash/test/unit/step-record.test.ts` (97 lines, 7 cases)
25. `.claude/skills/dev-build-emdash/test/unit/offer-registry.test.ts` (89 lines, 6 cases)

## 2. Numbered acceptance criteria

1. The verdict table exists at `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/emdash-test-audit/implementation/verdicts/t2-u8.md` in EXACTLY the format at the bottom of this brief, covering every test case of every file, written by you directly (absolute path write; outside git, never committed).
2. Every test case has a verdict row with a code from {DUP, CAUGHT, TEXT, GONE, NOFAIL, KEEP} and one line of reason. DELETE codes: DUP (duplicate of a named test), CAUGHT (a kept end-to-end test catches the same defect), TEXT (every assert is a text/wording check on framework files), GONE (tests a deleted product part), NOFAIL (cannot ever fail). KEEP means keep; its reason names the outcome the case guards. The operator's emphasis for this audit is "focus on removing garbage" — but a verdict you cannot evidence is a KEEP, never a guess-delete.
3. DUP/CAUGHT rows name the catcher (`| catcher: <path>`) and carry plant evidence (`| plant: <run-check log paths>`). Catcher stability rule: the catcher may be only (a) a case in the same file, (b) a case in a file of this same unit, (c) the protected spine `.claude/skills/dev-build-emdash/test/spine.test.ts`, or (d) a file you yourself audit and verdict KEEP in this unit. Never cite a catcher in another unit's files.
4. Every delete verdict for a case touching login/access, money/spend, data loss, or an outside service carries plant evidence even when its code is TEXT/GONE/NOFAIL.
5. File headers carry `| resources:` annotations: `browser`, `server`, `build` for files whose tests start a browser, a server, or a build.
6. Baseline evidence: each of the 25 files run once green (or its current failure recorded and diagnosed) before your verdicts, cited by run-check log.
7. You write and edit NO test file and NO product file. Zero commits — your deliverable is the table alone. A planned-test problem or a surprising failure is reported in the table/report, never fixed.
8. Text-check judgment: TEXT applies only when EVERY assert of the case is a wording/text check on framework files. A text assert inside a behavior test does NOT make the case TEXT. Read each case before judging — no file-level shortcuts.

Area notes: (1) the `gates/` files mostly assert dist-artifact wiring after builds — check whether each gate case re-runs a build or reads shared artifacts, and whether `run-gates` already composes them (duplication inside the same harness). (2) `live/cache-proof-live.test.ts` is pure logic over measured rows — its companion scripts `live/cache-proof-live.ts`, `fresh-bringup-live.ts`, `launch-recovery-live.ts` are paid one-off leaf-proof runners OUTSIDE your audit scope; do not verdict them. (3) `helpers/copy-fixture.test.ts` tests a test helper — helpers are machinery; a helper test is a prime TEXT/NOFAIL/DUP candidate family but verify what breaks if the helper rots. (4) `removal-persistence` and `content-update`-adjacent cases are DATA LOSS territory. (5) Most of this unit is fast unit-level — plants are cheap, deferred-cost should be rare.

## 3. Read-first list

- `<leaf>/plan.md` — decisions D4-D6, D16, D17 and the A2 proof section.
- `<leaf>/design.md` — verdict rules inside the cut-rule/flaky verbatim sections.
- `.claude/skills/dev-build-emdash/test/spine.test.ts` — the protected spine: your primary CAUGHT catcher; know exactly which outcomes it proves.
- The three files whole, plus the product sources they exercise (`scripts/` of dev-build-emdash and the emdash kit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Binding lessons: (a) builds spawned under `bun test` inherit NODE_ENV=test — plant runs that build must delete or override NODE_ENV in the spawn env; (b) `bun test` file args need the `./` prefix; (c) never any `git stash` subcommand; (d) plants must target a state verifiable from declared inputs.

## 4. Change list and needed interfaces

- WRITE (outside git): `implementation/verdicts/t2-u8.md` only. Nothing else anywhere.
- `akrogon run-check --name <label> -- <cmd>` wraps every run whose output you cite; cite the `check <label>: <exit> <path>` line. `bun test --isolate ./<path>`; case filter `-t '<substring>'`.
- Worker worktree created at commit `2aa27fdba9`; node_modules already symlinked.

## 5. Plant procedure (binding for criteria 3-4)

1. One scratch copy: `rsync -a --exclude=node_modules --exclude=.git <your worktree>/ /home/ivan/.akrogon/scratch-emdash-audit-t2u8/` then `ln -s <your worktree>/node_modules /home/ivan/.akrogon/scratch-emdash-audit-t2u8/node_modules`, then inside: `git init -q -b main && git add -A && git -c user.email=w@w -c user.name=w commit -qm base`. Reuse for all plants.
2. Per plant: apply one real defect as an uncommitted working-tree edit in the scratch product source; run the deletion-candidate red (`sh -c 'cd <scratch> && exec bun test --isolate ./<path> -t "<pattern>"'` wrapped in run-check); run the named catcher red the same way; revert with `git checkout -- .`; one control-green per file on the pristine base.
3. If the candidate does not go red under a defect it claims to catch, re-verdict NOFAIL instead. If the catcher stays green, the redundancy claim is false — verdict KEEP. Record what happened.
4. Cost discipline: unit-level cases plant in seconds — do them all. Orchestration-heavy cases (first-boot boots whole sites: minutes): share one defect across genuinely-sharing cases, use `-t` filtering, and prefer defects in library code over defects requiring full boots. A plant that cannot run inside your remaining budget after honest effort is recorded as `| plant: deferred-cost` with the exact proving command — never fake it.

## 6. Ordered steps

1. Read plan.md verdict sections, the files whole, the spine, and the product source.
2. Baseline run of each file through run-check (heavy: `-t` case groups; record wall time). Budget the heaviest file's baseline first so you know your time.
3. Write the table skeleton with exact case titles, then verdicts.
4. Plants per section 5.
5. Complete the table; self-check the format by re-reading.
6. Delete the scratch root; report per section 8.

Advisory size: 25 files, ~2,850 lines, plus plants — budget up to 90 minutes. Beyond that, mismatch with evidence.

## 7. Commands

- Baselines: `cd <your worktree> && akrogon run-check --name t2u8-base-<short> -- bun test --isolate ./<path>`
- Plants as section 5. Never `akrogon verify`, never the full suite.

## 8. Done-when, evidence and report

Done when: table complete per criteria 1-5, plants recorded, baselines cited, zero commits in your worktree. Report with `hc send` to your parent, filling:

Changed files and reasons: none — audit only (or explain)
Tests run: <commands and results, as check citations>
Known limitations: <deferred plants, anything incomplete>
Unverified criteria: <criterion numbers and why, or none>

Plus: verdict counts per code per file, and which files you recommend for whole-file deletion vs partial vs all-keep.

Verdict table format (exact):

```markdown
## file: <repo path> inventory: <n> | resources: server build
- case: exact test title one
- verdict: exact test title one | code: KEEP | reason: guards the first-boot gate ordering outcome
- verdict: exact test title two | code: CAUGHT | reason: spine boot step catches the same defect | catcher: .claude/skills/dev-build-emdash/test/spine.test.ts | plant: implementation/check-plant-t2u8-boot-1-....log
```

Every inventory case needs exactly one verdict row naming it verbatim. Extra fields are pipe-suffixed on the verdict line.
