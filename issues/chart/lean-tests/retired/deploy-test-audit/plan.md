# Plan: deploy-test-audit

Slot A, plan.synthesis, 2026-12-05. Delegated run (`implement: subagents`): audit units parallel up to 3 per wave, then objection units, then deletion units, then one finalization unit.

Standing design: `/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md`. Deletion follows its lines verbatim: a duplicate goes only after naming the test that still catches the same bug, shown by a planted defect; a batch is judged as a batch; verdicts are the model's choice of the auditing worker, recorded with reason code and evidence, read by the reviewing seat. No new test is written to prove an absence; every proof is a record (signposts 3a, akrogon #187 unlanded).

Prerequisite state verified at planning: `scripted-class-cut` merged (`4726897681` is an ancestor of the leaf head) and `verify-pin-unlock` merged (state phase `merged` in the registered checkout), so the tree is already without class files and `.claude/hooks/tests/verify-on-demand.txt` exists on the head with the cf-pages smoke entry. Leaf ownership overlap check: no file on this leaf's 66-file list appears on any other leaf design's list under `issues/open/lean-tests/test-cuts/` (parsed at planning over all 12 sibling designs, zero overlaps). `bun test ./<dir>/` discovery verified recursive including underscore-prefixed directories at planning (probe: `tests/_internal/b.test.ts` runs under `bun test ./tests/` on Bun 1.4.5), so `integrations/_internal/ssh.test.ts` is inside `test:integrations` and `test:cf-workers-setup`'s directory scan covers `setup-core.test.ts`.

## Decisions

- D1 — Worker batch size (open design question): units grouped cohesive by directory at a budget of about 850-3,100 lines per unit, with two exception classes the siblings established: a big file audits cheaper whole than split, and small cohesive clusters pair below the usual 8-file floor. One additional exception is new in this leaf: `dev-cf-workers-deploy/test/deploy-core.test.ts` (15,421 lines, 436 design cases) is split across four audit units by case-inventory ranges, because it is five times any sibling budget and one worker turn cannot hold it with evidence quality; see D5a. Total 66 files, 46,829 lines, 1,584 design-listed cases, 16 audit units with the 4-way split of deploy-core counted as four inside T0.
- D2 — Wave split (open design question): three macro-phases. Phase 1 audit waves (W1-W7) in the design's order — T0 rescued files first, then T1 often-changed files, then T2 the rest. Phase 2 objection waves (W7-W9), units mirroring the audit partition so each objection depends only on finished inputs. Phase 3 deletion executors (W10-W11), then the finalization unit F1 (W12) alone. No pipelining of deletions under unfinished objections: objections re-open audit evidence, executors cut files whose verdicts would still be challengeable, and concurrent executor/audit waves would verify inventories against partially deleted trees. The wall-time cost is accepted: "no speed goal" (n2). The yield report (A7) is written by X1 after its deletions land and before X2/X3 start.
- D3 — Tier membership measured at planning (30-day window since 2026-11-05, `git log --follow` touch counts on the leaf head): T0 = the 4 R-flagged files: workers-deploy `deploy-core.test.ts` (R11 C), pages-deploy `redeploy-reconcile.test.ts` (R6 C), pages-deploy `network-deploy.test.ts` (R2 C), workers-deploy `media-range.test.ts` (R1). T1 = 13 files with >=5 touches: pages-deploy `deploy-core.test.ts` (21x), `purchase-domains.test.ts` (19x), `pagespeed.test.ts` (18x), `dataforseo.test.ts` (12x), `seo-spider-subroutines.test.ts` (10x), `seo-spider.test.ts` (8x), `domain-ready.test.ts` (7x), `url-smoke.test.ts` (6x), `fixture-harness-proof.test.ts` (6x), `network-deploy` counted in T0, plus `lens-closure-proof.test.ts` (5x), `setup-core.test.ts` (5x), `shutdown-core.test.ts` (5x), `check-domains.test.ts` (5x), `liveness.test.ts` (5x) — 14 files after the T0 overlap is removed. T2 = the remaining 48 files. The "never red" qualifier: no machine-readable per-file red history exists at leaf scope before this chart (rerun-rescue recording is akrogon #189, unlanded); the absent R flags are the authoritative input, same reading as satellite-render D3. Ordering is history-driven exactly as the design states: history sets order, never the verdict.
- D4 — Verdict reason codes, the brief's list as tokens: `DUP` (duplicate of a named test), `CAUGHT` (a kept end-to-end test catches the same defect), `TEXT` (all asserts are text checks on framework files), `GONE` (tests a deleted part), `NOFAIL` (cannot fail), `KEEP` (kept, naming the outcome it guards). Every verdict row carries one line of reason. `DUP`/`CAUGHT` rows name the catcher test or file. Delete verdicts are `DUP`/`CAUGHT`/`TEXT`/`GONE`/`NOFAIL`; `KEEP` is keep. Rows carry `| risk: yes` when the case touches login and access, money and spend, data loss or an outside service (the auditing worker judges this from what the case exercises; that judgment is part of the row's evidence). In this leaf most deploy, domain-purchase, forms, DNS and integration cases are risk-area; the brief's reinforcement stands: account-mismatch, domain-purchase spend and destructive-deploy protection negatives stay unless a plant shows a named catcher — meaning their deletes are never carried on TEXT/GONE/NOFAIL alone even when those codes apply (a plant is required for them regardless of code).
- D5 — Verdict table format, one file per audit unit at `<leaf>/implementation/verdicts/<unit>.md` (worker-written, absolute path write allowed, never committed — `issues/` artifacts live only in the registered checkout). Per owned file in the unit: one `## file: <repo path> inventory: <n>` header where `<n>` is the live case count the worker enumerates, followed by `- case: <exact test title>` inventory lines (one per case), then per-case `- verdict: <case title> | code: <CODE> | reason: <one line>` rows, extended with `| catcher: <path>` for DUP/CAUGHT, `| risk: yes` for risk-area rows, `| plant: <run-check log path>` where a plant was required, and `| objection: <text> | answer: <text>` filled by the objection pass. Files with zero delete verdicts carry `- batch-objection:` and `- batch-answer:` lines. File headers carry `| resources: browser|server|build` annotations where applicable (D17) and `| scriptline: <script name>` naming the verify line the file feeds. Runner verdicts go in a `## runner: <name>` section of the assigned unit's table (D13). Case titles containing `|` are written verbatim in case lines and with `|` replaced by `/` inside verdict-row title fields, with the exact title in the case line authoritative. Whole-file uniform verdicts still enumerate every case row (the completeness check counts rows). Deleting individual cases means editing the test file, which only the deletion executor does.
- D5a — Split-file rule (deploy-core only): the four T0-U1x units each own a disjoint case-inventory range of `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, bounded by the file's flat `test(` call ordering: T0-U1a cases 1-110 (lines 1102 through the 110th test), T0-U1b cases 111-220, T0-U1c cases 221-330, T0-U1d cases 331-end. Each unit writes its own `## file:` section in its own table with `inventory:` equal to its own range's live count; the A1 parser merges same-file sections across tables (union of case lines, summed inventories, rows checked against the union). Any case line appearing in two sections is a duplicate-inventory error. Each range owner reads its full range plus the shared harness/header lines 1-1101; protected-file rows are mechanical KEEP rows. The rescue-cause diagnosis (D10) belongs to whichever range owner holds the failing case; a rescue whose failing case cannot be identified from the recorded logs is diagnosed by T0-U1a, which reads the whole-file harness either way. The file is protected (D9): all rows are KEEP, no plants, no deletion — the split exists for enumeration and cause-fix diagnosis quality, not audit judgment. Executor staleness re-verification treats the union as the inventory.
- D6 — Plant procedure (A2), required exactly for: every `DUP`/`CAUGHT` delete, every delete marked `| risk: yes`, and every delete of an account-mismatch, domain-purchase spend or destructive-deploy protection negative whatever its code (D4). Not required for `TEXT`/`GONE`/`NOFAIL` deletes of non-risk, non-protection cases. Plant shape: a real defect in the product source or harness input the case exercises — chosen per case, recorded in one line — applied in a scratch copy, never committed anywhere. Scratch: `rsync -a --exclude=node_modules --exclude=.git <leaf worktree>/ <scratch>/` plus a `node_modules` symlink, `git init` + one base commit, `AKROGON_BASE=HEAD` when the test reads it. Scratch root per unit: `/home/ivan/.akrogon/scratch-deploy-audit-<unit>`. Evidence per plant: (a) the deleted-candidate test file red under the plant, run by exact file invocation `bun test --isolate ./<path>` (the `./` prefix is mandatory — lesson 2026-09-13), (b) the named catcher red under the same plant, (c) a control green of the deleted candidate on the pristine scratch base after revert (`git checkout -- .`). Batch planting: several deletes in one file that share one defect catch share one plant only when the same defect really exercises each case; otherwise one plant per defect. Worker cost control: prefer one defect per file that its cases genuinely share. Plant runs that spawn builds strip or override `NODE_ENV` in the spawn env (lesson 2026-12-01). Plants must target a state verifiable from declared inputs (lesson 2026-11-01). `Bun.spawn` stubbing in deploy-core style harnesses intercepts real subprocesses — a plant needing a real child captures the real binding at module top (lesson 2026-09-18). All runs through `akrogon run-check --name plant-<file>-<n> -- ...`.
- D7 — Objection pass (A3): five objection units: O1 = T0-U1a..d + T0-U2 + T0-U3 (mostly formal: protected files carry no delete rows; the media-range and all-keep batch objections are its substance), O2 = T1-U1 + T1-U2, O3 = T1-U3..U6, O4 = T2-U1 + T2-U2, O5 = T2-U3 + T2-U4 + T2-U5 + T2-U6a + T2-U6b. The objection worker is a different agent than the batch's auditor. Per delete verdict in its covered tables it records either a substantive challenge with evidence or a concurrence line stating what it verified; per all-keep batch (a file with zero delete verdicts) it challenges the weakest keep. Rubber-stamping is a reviewable defect: each objection names what it read (file, lines, git log, or a re-run command). The answer cites evidence — history row, plant output, or a fresh re-run — or reverses the verdict (the row edited to KEEP with the objection as the recorded reason). Reversed verdicts need no plant. Objection units write the objection/answer/batch fields into the same `<unit>.md` verdict tables; no copies are made.
- D8 — Deletion executors: three units. X1 = all T0+T1 files (18 files). X2 = T2 files of pages-deploy, workers-deploy, workers-setup, domain-purchase, factory-update and index-urls (17 files). X3 = T2 files of lens-connector and integrations (21 files). Executors re-verify at execution time that the verdict table's case enumeration matches the live file (a unit whose audit evidence no longer matches the live file returns a mismatch for the stale rows instead of deleting blind). They delete whole files whose every case is a delete verdict, and edit files removing individual delete-verdict cases; protected files are never touched (D9). Executors never edit `package.json`, never delete or edit any fixture file (fixture work is centralized in F1, D11). A case edit in a file that itself survives carries no plant requirement beyond what the audit already recorded. Executors run each edited surviving file green after edit through run-check, with the expect-count comparison recorded (count drops exactly by the removed cases, output otherwise unchanged), and commit per unit with script-generated trailers (D15). X1 additionally writes `implementation/yield.md` (D16) after its commit lands, before X2/X3 are dispatched.
- D9 — Protected list inside this leaf (A4): the three C-flagged files `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, `.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts`, `.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts`; plus the factory-update spine runner `.claude/skills/admin-factory-update/test/run-fixtures.ts` (protected by the brief verbatim — it is a runner, not a test file in the 66-file list, so its protection means byte-unchanged and its runner verdict is forced KEEP, still recorded). Protected test files keep every case: their verdict rows are mechanical KEEP rows naming the protection as the outcome guarded, written per D5/D5a. Byte-unchanged on the leaf diff except a recorded A5 cause fix (A4's own exception). No walk-control replay, step-bench or renderer-sweep files exist in this leaf's file list (verified at planning against the design list). Kept spines are not in the list — the hooks-area spines (`ia-spine.test.ts` etc.) are stable citable catchers (D14), never edited here.
- D10 — A5 cause-fix handling: the four R files are audited first (T0 batch is W1). For `media-range.test.ts` (R1, unprotected): audited normally — deleted under A2 rules or cause-fixed. For the three protected R+C files: cause fixes only. Per rescued case, the cause is diagnosed from `git log`/`gh` history of the file plus the rerun-rescue evidence in `issues/verify-runs.jsonl` rows and their linked leaf implementation logs (236 rows naming deploy-area files exist at planning), fixed in the owning test, helper or product source, with the failure shown under the forced cause (the plant-style reproduction of the original flake condition where reproducible, or the recorded historical failure output when the cause is not reproducible by force, with the reasoning written) and gone after the fix. Cause fixes land in the T0 units' own worktrees; product-source edits are confined to files no other unit's verdicts depend on reading (test helpers under the deploy skills' `test/` trees, the deploy scripts they exercise). If two rescued cases share one cause file, one worker owns both — the range assignment in D5a keeps same-describe cases together. Cause-fix commits carry `Test-Change:` trailers like any test edit (D15).
- D11 — Fixture rule, centralized in F1. Assigned shared folder per the brief: `integrations/tests/fixtures/dataforseo/` (15.5 MB) plus the file `integrations/tests/fixtures/pagespeed/recorded-psi-200.json` (779 KB). Leaf-owned fixture dirs (read only by leaf tests, verified by grep at planning — re-verified at audit time): the `test/fixtures` trees inside `dev-cf-pages-deploy`, `dev-cf-domain-purchase`, `dev-lens-connector`, `dev-cf-workers-setup` skill folders, and `integrations/tests/fixtures/{lens-closure,lens-mockup-types,lens-schema,seo-spider,pagespeed}`. Cross-leaf readers of the assigned dataforseo folder verified at planning: `.claude/hooks/tests/ia-spine.test.ts`, `trust-facts.test.ts` (the synthetic-list shape means some references are filename-only — each is resolved to a real byte-reader at trim time), `.claude/hooks/tests/business-record-lane.test.ts` (passes the real path as `--serp-list` for one case), and the N1-waiting `.claude/skills/test-audit-live-site/test/` files (`evidence-run.ts`, `plan-audit.test.ts`, `live-site-audit-e2e.test.ts`, `evidence-pack.test.ts`). `business-facts-check.test.ts` writes its own synthetic copies and is a non-reader for trim purposes unless the audit finds a real read. F1 performs: (a) orphan deletion — after all executors land, a fresh whole-repo `git grep` per leaf-owned folder plus the verdict tables determines fixtures no surviving test reads; every orphan is deleted, proven by a deletion run over every tracked test that reads the folder (`bun test` on each surviving reader file, green before and after, recorded). (b) assigned trims — `locations-us.json` (9.9 MB), `keyword-ideas-live.json` (5.5 MB) and `recorded-psi-200.json` (779 KB) are trimmed to the rows/fields the surviving reading cases consume, with the reading cases' output and expect counts unchanged before and after, recorded as paste pairs; the deletion/trim run covers every reader — the hooks-test readers and the N1-waiting live-site readers included — run green before and after. (c) the 512 KB exception path: if `locations-us.json` cannot trim under 512 KB with every reader passing, or its remaining reader set is dominated by the N1-waiting tests, it is reported to `verify-root-collapse` for the exception list with those readers named, and the scan criterion treats exactly the named files as exceptions (A6). The sweep-protected tree `.claude/skills/admin-factory-update/test/fixtures/` (read by the protected spine runner) is never trimmed or deleted — recorded as protected in the report.
- D12 — `package.json` ownership, centralized in F1. Line inventory at planning: pure-leaf lines (every file they reference or scan is a leaf file): `test:cf-pages-deploy` (explicit list — includes non-leaf `_shared/libraries/cf-transport/doh-pinned.test.ts`, so it is a mixed line: token edits only, never deleted), `test:cf-workers-setup` (directory scan of the leaf test dir), `test:cf-domain-purchase:unit` (explicit leaf list), `test:cf-domain-purchase` (composition alias), `test:factory-update-proofs` (explicit leaf list), `test:index-urls-runner` (single leaf file), `test:lens-connector` (runner plus directory scan of the leaf test dir), `test:integrations` (directory scan of `./integrations/` — scans outside leaf ownership into non-test integration sources but every `*.test.ts` it discovers is a leaf file, verified at planning; directory scans need no edit when member files die), `test:sb-cf-domain-meta`, `test:sb-lens-meta` (single leaf meta files), `test:mockup-types-release` (leaf-adjacent fixture checker, script path in `integrations/lens/scripts/`). Mixed lines: `test:cf-workers-deploy` (includes emdash-leaf files `emdash-build-site.test.ts`, `emdash-profile.test.ts` — token edits only). Excluded lines (owned by `hook-lane-test-audit`, never edited here): `test:cf-domain-purchase:fixtures` and the `verify-connector-fixtures.ts` command segment inside `test:lens-connector`. F1 performs: (a) explicit-list lines — delete only the file tokens of deleted leaf files; (b) an owned line is cut entirely only when its whole leaf test set dies — then the script definition and its lane token in the verify lanes go, and the verdict is recorded as cut; before cutting any line or token, grep tracked tests for its name — a reader in another leaf's list means the line stays for `verify-root-collapse` (design verbatim); (c) when a line is cut but some of its files survive as invocable, add those file paths to `.claude/hooks/tests/verify-on-demand.txt` per the verify-pin-unlock mechanism; (d) `integrations:verify` and `integration` are runner scripts, not test-file lines — their disposition follows the runner verdicts (D13), and if both their runners die the lines go with the lane token of `integrations:verify` in `framework:verify:rest-d`.
- D13 — Custom-runner verdicts. This leaf owns two custom runners whose script paths lie in the leaf folders: `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` (verdict unit T2-U4) and `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` (verdict unit T1-U2). The protected `.claude/skills/admin-factory-update/test/run-fixtures.ts` gets its forced KEEP verdict recorded in T1-U6's table (D9). The double-run judgment of `test:cf-domain-purchase:fixtures` and the fixture-verifier command of `test:lens-connector` is excluded — owned by `hook-lane-test-audit` (design verbatim); this leaf's runner verdicts cover the runner files and their first-run wiring only. `integrations/_runner.ts` and `integrations/verify.ts` are product/verification scripts of the integrations app surface, not test runners — their test coverage is the leaf files `runner.test.ts`/`verify.test.ts`; recorded as a note, no runner verdict. `run-fixtures-meta.test.mjs` and `verify-connector-fixtures-meta.test.mjs` are audit files in the list (zero bun-`test()` cases — inventory handling per D20). Survivor runners stay exactly as written (wiring 2a) — no runner is rewritten.
- D14 — Catcher stability constraint: a `DUP`/`CAUGHT` verdict may name as its catcher only (a) a case inside the same file, (b) a case inside a file in the same audit unit, (c) a hooks-area spine or workflow test that no audit leaf owns — `ia-spine.test.ts`, `business-record-lane.test.ts`, `business-facts-check.test.ts`, `trust-facts.test.ts` are stable because they sit outside every leaf's file list (verified at planning: no leaf design lists `.claude/hooks/tests/` files except hook-lane's own hygiene area, which does not include these four — re-verified per citation at audit time), or (d) a file the citing unit itself audits and verdicts KEEP, or (e) a C-protected file of this leaf. Catchers must never be cross-unit or cross-leaf unprotected files: sibling audit leaves are live right now deleting in adjacent areas, and an independent unit may delete the cited catcher and collapse the redundancy proof. In particular `test-audit-live-site` files are N1-waiting, outside the cuts, but are excluded as catchers anyway because their leaf status is chart-pending; they may be named as readers, never as catchers. Executors re-verify the catcher still exists at execution time; a broken citation returns a mismatch instead of deleting.
- D15 — Trailer generation by script (A8): the trailer lines are generated with one python invocation reading the verdict tables and `git diff --name-status`: for each deleted or edited-by-executors test file (and each deleted fixture path under a `test`/`tests`/`fixtures` segment, per akrogon `test-files.ts` classification), emit `Test-Change: <exact repo path> <code> — <short reason citation>`. Executors do not hand-write trailers: each executor generates its own commit's trailer block with the same one-liner over its own batch, pasting it mechanically into the commit message. F1 verifies coverage at implement end with `git log --format=%(trailers:key=Test-Change,valueonly,unfold) $AKROGON_BASE..HEAD` set-compared against the executor/F1-touched test-classified paths. One trailer per line, never wrapped (lesson 2026-10-24: wrapped trailers parse as nothing).
- D16 — A7 yield report: X1 writes `<leaf>/implementation/yield.md` immediately after its deletion commit lands and before X2/X3 start: files and cases deleted, kept, fixed for the first batch (T0 rescued + T1 often-changed), computed from the verdict tables and the actual diff. F1 folds final totals into `implementation/report.md`.
- D17 — Serial-membership annotations for `verify-root-collapse`: survivors that start a browser, server or build are recorded per file on the verdict-table header line (`| resources: browser|server|build`). Known at planning: `media-range-live-harness`, `media-range` and the wrangler-replay families spawn workerd/wrangler processes; `deploy-core` files spawn wrangler shims and fixture servers; `url-smoke`/`liveness`/`edge-check` spawn HTTP servers; integrations lens/formspark/pagespeed families run recorded-replay harnesses, mostly pure. Workers correct these annotations as they audit.
- D18 — Docs: no agent or human doc edits are planned. Deleting tests does not stale skill docs (SKILL.md/kit docs describe product behavior, not test inventory). No doc is affected — one line, per the checklist rule — with one exception mechanism: if a deletion or runner cut makes a documented command false (a doc line naming `test:cf-pages-deploy`, `test:cf-workers-setup`, `test:lens-connector`, `test:integrations`, or a cut runner), the owning doc line is updated in the same commit — F1 greps `docs/`, the six skill folders' kit docs, `integrations/docs/` and `.claude/AREA.md` files for the exact command names at execution time and records the grep either way.
- D19 — No new permanent test is written anywhere in this leaf. Every done-criterion is proven by records of direct command invocations (the verdict-table completeness parser run as a `python3` one-off, `git diff` path-scoped reads, `git log` trailer extraction, `bun test` file invocations, the size scan), exactly as scripted-class-cut D9 and the sibling audit leaves established for this leaf family. The completeness parser is a one-off over the report artifact, not machinery: it validates record keys and reference resolution only, and asserts nothing about verdict correctness (model choice, read by B). Nothing is committed on the leaf branch at planning; no test files exist to commit because the planned proofs are all record parsers and direct invocations.
- D20 — Zero-case inventory files: files whose content is a flat script with no bun `test()` calls (`run-fixtures-meta.test.mjs`, `verify-connector-fixtures-meta.test.mjs`, `real-cloudflare.test.ts` if its skip-gate leaves zero registered cases — re-check at audit time) are inventoried as exactly one pseudo-case titled `file: <basename> (whole-file behavior)` so every file carries at least one verdict row; the row's reason states the zero-test-call shape. `media-range-live.test.ts` has one real case (live, never executed by this leaf — N6: live-effect lanes keep fixture-only proofs, no live proof runs anywhere in this leaf; verdicts on live-lane files rest on fixture/record evidence only).
- D21 — Worker bookkeeping: audit and objection workers write verdict tables directly into the registered checkout path `<leaf>/implementation/verdicts/` (absolute write, outside any git tree) and commit nothing; only T0 units (cause fixes), the executors and F1 commit in their worktrees. No worker uses `git stash` anywhere (lesson 2026-10-16). No worker runs `pkill`/`killall` or pattern-kills; stuck runs go through `akrogon stop-run`.

## Read-first paths

1. This leaf's `design.md` — the 66-file list with flags, ownership rules, exclusions.
2. The verbatim fork sections inside `design.md` — cut-rule (verdicts, plants, batch judging), flaky (rescued-test rule), fixtures (trim rules, 512 KB cap), wiring (runner verdicts, on-demand list), the leaf-review N6 line (live-effect lanes keep fixture-only proofs).
3. `.claude/hooks/tests/ia-spine.test.ts` + `.claude/hooks/tests/fixtures/ia-spine/README.md` — the spine that reads `locations-us.json` and its capture contract; needed before any dataforseo trim and before citing it as a catcher.
4. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` lines 1-1101 — the shared harness of the leaf's largest file (stubs, fixture builders); every T0-U1x unit reads it.
5. `package.json` verify lanes (`framework:verify:cheap`, `:core`, `:rest-a`..`:rest-d`, `core-lane-a`) and the script lines of D12/D13.
6. `.claude/hooks/tests/verify-on-demand.txt` and `.claude/hooks/tests/verify-aliases.test.ts` — the on-demand mechanism F1 uses (script excused when every file it runs is on the list).
7. `integrations/docs/README.md` — the integrations area entry point (grounding index link).
8. `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` and `.claude/skills/admin-factory-update/test/run-fixtures.ts` — the two fixture runners being verdicted/protected.
9. `.claude/skills/test-audit-live-site/test/evidence-run.ts` — the N1-waiting reader of `locations-us.json` (rows filtered by `location_name`); defines what the trim must preserve.
10. `/home/ivan/Work/infra/akrogon/src/test-files.ts` — the trailer classification for fixture paths (segments `test/tests/fixtures/...` or `*.test.*`/`*.spec.*` basenames).
11. `issues/verify-runs.jsonl` — the rerun-rescue evidence base for A5 diagnosis (236 rows name deploy-area files).
12. `learnings/LESSONS.md` — read at planning; relevant to workers: 2026-12-01 NODE_ENV leak into spawned builds, 2026-09-13 `bun test` needs `./` prefix, 2026-10-16 no `git stash` in worker worktrees, 2026-11-01 plants must target a state a checker can verify from declared inputs, 2026-09-18 `Bun.spawn` stubbing captures the real binding at module top, 2026-09-18 `as unknown` casts in deploy-core fixtures hide contract drift, 2026-10-15 `process.kill(0, ...)` kills the whole test group, 2026-10-24 `Test-Change` trailers are single-line only, 2026-09-26 file-scoped `bun test` shares one process (`--isolate` is the authoritative signal), 2026-11-19 child `bun test` hides pass lines under agent env — read JUnit output instead.
13. `docs/reference-index.md` — grounding index; no deploy-specific AREA pages exist beyond the integrations entry (checked at planning).

## Needed interfaces

- `akrogon run-check --name <label> -- <cmd>` for every recorded run inside workers and seats.
- `bun test --isolate ./<path>` per-file invocation (the `./` prefix mandatory).
- `git worktree`-free scratch copies per D6.
- No credentials needed: `akrogon status deploy-test-audit` prints no `Missing:` lines at planning; the declared GOOGLE_OAUTH names are consumed only by live capture paths this leaf never executes (N6 — all proofs are fixture-only). No paid launches anywhere in the leaf; `readiness.yaml` grants empty.

## File/criterion checklist — waves

Batch partition (computed and machine-verified at planning — totals exact, every file covered exactly once; names are basenames, full paths in the leaf list):

T0 (6 units — the rescued batch audits first; media-range's two harness-neighbor files audit with it for cohesion even though their touch counts are T2-tier — the tier rule is ordering, not ownership purity):

| Unit | Files | Lines | Cases |
|------|-------|-------|-------|
| T0-U1a | workers-deploy `deploy-core.test.ts` cases 1-110 (R11 C) | ~3,900 of 15,421 | ~110 |
| T0-U1b | workers-deploy `deploy-core.test.ts` cases 111-220 | ~3,900 | ~110 |
| T0-U1c | workers-deploy `deploy-core.test.ts` cases 221-330 | ~3,850 | ~110 |
| T0-U1d | workers-deploy `deploy-core.test.ts` cases 331-end | ~3,770 | ~106 |
| T0-U2 | `media-range.test.ts` (R1), `media-range-live-harness.test.ts`, `media-checker.test.ts` | 749 | 19 |
| T0-U3 | pages-deploy `redeploy-reconcile.test.ts` (R6 C), `network-deploy.test.ts` (R2 C) | 1,892 | 60 |

T1 (14 files, 12,689 lines):

| Unit | Files | Lines | Cases |
|------|-------|-------|-------|
| T1-U1 | pages-deploy `deploy-core.test.ts` (21x), `url-smoke.test.ts` (6x) | 2,773 | 99 |
| T1-U2 | `purchase-domains.test.ts` (19x), `domain-ready.test.ts` (7x), `check-domains.test.ts` (5x) — plus the `run-fixtures.ts` runner verdict (D13) | 2,705 | 82 |
| T1-U3 | `pagespeed.test.ts` (18x), `dataforseo.test.ts` (12x) | 3,017 | 98 |
| T1-U4 | `seo-spider.test.ts` (8x), `seo-spider-subroutines.test.ts` (10x) | 2,706 | 73 |
| T1-U5 | `lens-closure-proof.test.ts` (5x), `setup-core.test.ts` (5x) | 2,642 | 86 |
| T1-U6 | `shutdown-core.test.ts` (5x), `liveness.test.ts` (5x), `fixture-harness-proof.test.ts` (6x) — plus the protected factory-update `run-fixtures.ts` forced KEEP verdict (D13) | 846 | 39 |

T2 (40 files, 15,499 lines):

| Unit | Files | Lines | Cases |
|------|-------|-------|-------|
| T2-U1 | pages-deploy `offline-cloudflare/self-test`, `regression/concurrent-ledger-write`, `renderer-deploy-contract`, `smoke/real-cloudflare`, `subroutines/prep/pick-hosting-account`, `subroutines/validation/edge-check`, `wrangler-replay` | 1,188 | 55 |
| T2-U2 | workers-deploy `access-gate`, `upload-review-rejection`, `upload-worker`, `wrangler-replay`, `wrangler-spawn-scan`, `live/media-range-live` | 1,660 | 67 |
| T2-U3 | `run-fixtures-proof.test.ts`, `purchase-approval.test.ts`, `run-fixtures-meta.test.mjs`, `index-urls-runner.test.ts` | 855 | 41 |
| T2-U4 | lens-connector 8 test files + `verify-connector-fixtures-meta.test.mjs` — plus the `verify-connector-fixtures.ts` runner verdict (D13) | 1,462 | 58 |
| T2-U5 | integrations `lens.test.ts`, `lens-verify-closures.test.ts`, `lens-mockup-support.test.ts`, `lens-mockup-types-release.test.ts` | 3,056 | 118 |
| T2-U6a | integrations formspark family (7 files) + `hyperframes.test.ts` | 3,099 | 143 |
| T2-U6b | integrations `portal-pull`, `portal-push`, `portal`, `runner`, `seo-spider-shared`, `slug-escape`, `verify` + `_internal/ssh` | 2,758 | 110 |

Partition machine-verified at planning: 66 files, each in exactly one unit, zero overlaps, zero missing. Small-cluster exceptions (D1): T0-U2, T0-U3, T2-U3 group cohesive rescued/protected or runner-proof clusters below the usual 8-file floor; splitting them would cut a cohesive file set or exceed a neighbor's line budget.

Wave schedule:

| Wave | Units | Content |
|------|-------|---------|
| W1 | T0-U1a, T0-U1b, T0-U1c | deploy-core audit + cause-fix diagnosis |
| W2 | T0-U1d, T0-U2, T0-U3 | rest of T0 + cause fixes |
| W3 | T1-U1, T1-U2, T1-U3 | T1 audit + plants |
| W4 | T1-U4, T1-U5, T1-U6 | T1 audit finish |
| W5 | T2-U1, T2-U2, T2-U3 | T2 audit |
| W6 | T2-U4, T2-U5, T2-U6a | T2 audit |
| W7 | T2-U6b, O1 | last audit + objections on T0 (formal for protected, substantive for media-range) |
| W8 | O2, O3 | objections on T1-U1+U2 (O2) and T1-U3..U6 (O3) |
| W9 | O4, O5 | objections on T2-U1+U2 (O4) and T2-U3..U6b (O5) |
| W10 | X1 | deletions for T0+T1 files; `implementation/yield.md` written after X1 lands |
| W11 | X2, X3 | deletions for T2 files per D8 |
| W12 | F1 | package.json edits, on-demand list edits, fixture orphan sweep + dataforseo/pagespeed trims with deletion runs, trailer verification, final yield totals, runner disposition record, final fold of report.md |

Dependencies: O1 needs W1-W2's tables; O2 needs W3's T1-U1+U2; O3 needs T1-U3..U6 (W3-W4); O4 needs T2-U1+U2 (W5); O5 needs T2-U3..U6b (W5-W7); X1 needs O1+O2+O3; X2/X3 need O4+O5 and X1's yield report written; F1 needs all executors. O1's pairing with T2-U6b in W7 is disjoint (objection writes only table fields of T0 tables; the audit writes its own new table). Units inside one wave have disjoint owned paths (no file appears in two units — verified in the partition; the deploy-core ranges are disjoint by construction of D5a), no shared test resource (plants run in per-unit scratch roots; tests use ephemeral temp dirs and free ports — verified `mkdtemp`/`freePort` shapes in the deploy harnesses at planning), and no unit consumes another same-wave unit's output.

### Audit unit content (each T*-U*)

Owns: its listed files' verdict tables and plant evidence; T0 units additionally own cause fixes per D10. Steps: read every owned file (or its D5a range plus shared harness) and the product source it exercises; enumerate live cases; check `git log` history rows per file; write the verdict table per D5 with resources and scriptline annotations; write assigned runner verdicts per D13; run plants per D6 for required verdicts; record everything through `akrogon run-check`. No deletion, no `package.json`.

### Objection unit content (O1-O5)

Owns: objection/answer/batch fields of its covered verdict tables. Steps per D7. No worktree edits.

### Deletion executor content (X1-X3)

Owns: deletion/edit execution of its batches' files. Steps per D8: re-verify live cases match the verdict inventory; `git rm` whole-delete files; edit surviving files removing delete-verdict cases; run each edited surviving file green after edit with expect-count comparison; commit per unit with script-generated trailers (D15). Never touch protected files, `package.json`, fixture files. X1 additionally writes `implementation/yield.md` (D16) after its commit lands. Cause-fix commits from T0 units land before X1 starts (same files), so X1 rebases onto them at dispatch — no conflict class since cause fixes never remove verdicted cases.

### Finalization unit F1

Owns: `package.json` script lines and tokens, `.claude/hooks/tests/verify-on-demand.txt`, all fixture work (orphan deletion + assigned trims + deletion runs), runner verdict consolidation, trailer verification, yield totals, doc grep. Steps per D11, D12, D13, D15, D18; write final totals into `implementation/report.md` and fold verdict-table summaries.

Restart boundaries (slow-run leaf): any audit unit's verdict table is durable outside git — a re-run of the pass re-delegates only units without a complete table; objection answers likewise; executor commits are idempotent by re-verification; scratch roots are disposable. Plant runs that spawn wrangler/miniflare harnesses are the leaf's slow tail — sized minutes each, recorded as wall time.

## Done-criterion proofs

All proofs are records of direct command invocations run on the committed leaf head at implement end, each through `akrogon run-check` (sizes: seconds unless noted). Rerun trigger for every proof: any new commit on the leaf touching the leaf areas — rerun on the new head. No paid or model-facing stage exists in any proof (all mechanical), so no model-rerun trigger applies; plants are already-recorded evidence and never re-run.

### A1 — every case verdicted with reason code and one-line reason

- Model-choice reading recorded per the standing-design line: verdict correctness is the auditing model's choice, proven by nothing mechanical; the reviewing seat reads the tables. The record (the verdict tables) gets function checks only.
- Function proof command: the appendix parser (A1-parser below), recreated under `$TMPDIR` and run as `python3 <parser> <leaf>/implementation/verdicts`. Green condition at implement end: every listed file has verdict-table coverage, verdict rows >= inventory cases, no case without a verdict, no verdict row naming a non-inventory case, no duplicate rows or duplicate inventory lines, codes in the fixed set, reasons non-blank, catcher/plant/risk fields present where required, delete rows carry objection+answer, all-keep files carry batch lines, protected files carry no delete verdict, no file other than workers-deploy deploy-core is split across tables. Product failure it catches: silent gaps in audit coverage — a file or case never judged, or forged coverage.
- Red-at-planning evidence, all three required shapes recorded:
  - absence red: `check plan-a1-completeness-red: 1 implementation/check-plan-a1-completeness-red-1796437121454-1825970.log` — exit 1, 66 of 66 files uncovered today.
  - deliberate-break red: `check plan-a1-forge-probe: 1 implementation/check-plan-a1-forge-probe-1796437137797-1830826.log` — a forged full table set with pages-deploy `deploy-core.test.ts` missing one case's verdict row fails naming the exact gap (`1 verdict rows < 2 inventory cases`, `inventory cases without verdict: case 2 of deploy-core.test.ts`).
  - positive control: `check plan-a1-positive-probe: 0 implementation/check-plan-a1-positive-probe-1796437137918-1830929.log` — a complete forged set passes, including workers-deploy deploy-core split across two tables with disjoint inventories (proving the D5a merge), so the check is not unconditionally red. Probe directories were deleted after capture; only the logs remain.
- Condition trace: the criterion's conditions are completeness (every case), valid codes, non-blank reasons — all enumerable states of the record, checked over the real artifact. Decisions that reach them: D5/D5a (table format and split-merge — the forge probe is the violation case, shown red at planning), D7 (objection fields — parser-enforced), D9 (protected files never deleted — parser-enforced as no-delete-verdict rows). No retained code path can violate them after the fact (the tables are static artifacts); a count over passing cases is never claimed. Size: seconds.

### A2 — plant records for DUP/CAUGHT, risk-area and protection-negative deletes

- Proof command: the completeness parser validates `| plant:` fields exist on every DUP/CAUGHT delete row and every `| risk: yes` delete row; the plant logs themselves are read by B (run-check paths cited in the tables). The protection-negative reinforcement (account-mismatch, spend, destructive-deploy) is enforced by the auditing worker marking those rows `| risk: yes` — login/access, money/spend and data loss are exactly the brief's risk areas — so the parser's risk-plant rule covers them; the semantic judgment is the worker's, read by B. Product failure it catches: a redundancy or protection delete with no demonstrated catcher — the exact failure mode the operator's rule exists against.
- Condition trace: "the planted defect makes the deleted test red and the named catcher red" is proven per plant by the run pair itself (decision D6); the control-green after revert proves the plant, not drift, caused the red. The constraint the decision can reachably break — a plant shared across cases it does not exercise — is guarded by D6's sharing rule and read by B in the logs; it cannot be machine-enumerated because exercise is semantic, recorded here as the traced reason. These are recorded runs, not permanent tests — a violation cannot exist after the evidence is recorded. Size: minutes per plant batch; recorded as wall time in the report. Rerun trigger: none after recording (records), unless a verdict changes in objection.

### A3 — objection + answer per delete and per all-keep batch

- Proof command: parser check that every delete-verdict row carries `objection:` and `answer:` non-blank, and every all-keep file section carries non-blank `batch-objection:`/`batch-answer:` lines. Function check on the record; the adversarial quality is B's read. Size: seconds.
- Condition trace: "a second agent" is enforced by assignment (D7: objection units are separate worker launches from audit units); a violation would be visible in the pass's own delegation record, read by B — traced reason recorded, no machine case possible inside one artifact.

### A4 — protected files byte-unchanged except recorded A5 cause fixes, never deleted, keep every case

- Proof command: `git diff $AKROGON_BASE...HEAD --stat -- .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts .claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts .claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts .claude/skills/admin-factory-update/test/run-fixtures.ts` — output must be empty or exactly the recorded cause-fix hunks of the three R+C test files (the runner has no cause-fix exception: it is not R-flagged, so its output must be empty unconditionally), matched against the report's A5 table. Plus `git diff --name-status` over the whole leaf showing no deletion lines for these paths, plus the parser check that protected files carry no delete verdict rows and rows >= inventory (keep every case). Green at planning trivially (no commits yet); the implement-end record is the proof. Size: seconds.
- Condition trace: the only decisions that can reach protected bytes are D8 (executors) and F1 — both forbidden from touching them; the diff-empty proof is the enumerable end-state check over exactly what the criterion states. The cause-fix exception is the criterion's own, matched hunk-for-hunk against the report's A5 table rows.

### A5 — R files handled first, causes fixed with fail-forced/gone-after

- Proof: records in the report per R file: the diagnosis (citing the `issues/verify-runs.jsonl` rescue rows and leaf implementation logs), the forced-failure run (red) and the post-fix run (green), run-check citations. Mechanical check: parser validation that the A5 table has one row per R file (4 rows) with non-blank cause and both run citations. Whether the fix is the true cause is the model's choice, read by B. The order condition ("handled first") is proven by the wave schedule itself plus commit timestamps: proof command `git log --format='%ct %h %s' --reverse $AKROGON_BASE..HEAD` showing T0 cause-fix commits preceding T2 deletion commits. Size: minutes for the forced runs; recorded as wall time.
- Condition trace: `media-range.test.ts` is the only unprotected R file — if it is deleted under A2 instead of fixed, the A5 row records the delete verdict and plant citations instead of a fix, exactly as the criterion allows ("deleted under A2 (never when also protected), or its cause named and fixed").

### A6 — runner verdicts recorded; orphan fixtures gone; trims output-stable; nothing over 512 KB

- Proof commands: (a) the size scan (appendix, akrogon `test-files.ts` classification — test-data files only, test source excluded per the leaf-review 3a correction) rerun green at implement end over the leaf scopes, shown sensitive at planning: `check plan-a6-size-red2: 1 implementation/check-plan-a6-size-red2-1796437163168-1834241.log` — red at base on exactly the three assigned trim targets (`locations-us.json` 9,916,200 bytes; `keyword-ideas-live.json` 5,521,019 bytes; `recorded-psi-200.json` 779,441 bytes). Sensitivity control: the same scan over `.claude/skills/dev-cf-domain-purchase/test/` is green at base (recorded at planning, exit 0), so the scan is not inherently red. Green condition at implement end: no output rows, or rows exactly matching the exception-list files F1 reported to `verify-root-collapse` with their readers named (D11c) — the report records which. (b) F1's fixture deletion-run records: for each fixture folder, `git grep` showing no surviving reader plus `bun test` invocations of every surviving reader file green before and after deletion; for the dataforseo trim specifically the reader set includes the hooks-area readers (`ia-spine.test.ts`, `trust-facts.test.ts`, `business-record-lane.test.ts`) and the N1-waiting `test-audit-live-site` files, all green before and after with output and expect counts unchanged, recorded as paste pairs. (c) runner verdict coverage: the two D13 custom runners plus the protected factory-update runner carry verdict rows in the tables' `## runner:` sections (grep over the verdict tables, recorded). (d) "survivors stay as written": `git diff` emptiness over surviving runner files, included in the implement-end record. Product failure caught: deleting or trimming a fixture a survivor reads (red test surfaces immediately in the deletion run) and silent fixture bloat regrowth (size scan). Size: seconds for the scan, minutes for the deletion runs (ia-spine is the slow reader — sized minutes, recorded as wall time). Rerun trigger: any commit touching fixtures or test files.

### A7 — yield report after the first batch

- Proof: `implementation/yield.md` exists with files/cases deleted, kept, fixed for the first batch (T0 rescued + T1 often-changed), written after X1's commit lands and before X2/X3 start — proven by report content plus the pass's own dispatch order (X1 in W10, X2/X3 in W11; the schedule itself is the ordering guarantee). Mechanical: report-existence check by read, not script. Size: seconds.

### A8 — one Test-Change line per deleted or modified test file, script-written

- Proof command: `git log --format=%(trailers:key=Test-Change,valueonly,unfold) $AKROGON_BASE..HEAD` output set-compared (one python `-c` invocation) against the executor/F1-touched test-classified paths from `git diff --name-status $AKROGON_BASE...HEAD`, using akrogon `test-files.ts` semantics (segment in `test/tests/fixtures/spec/...` or `*.test.*`/`*.spec.*` basename). Green condition: exact set equality. This is the identical extraction akrogon's merge gate enforces, so a pass here cannot fail there. The generation-by-script evidence is the python invocation recorded in the report. Size: seconds.

## Model-choice readings recorded under the standing-design line

- Verdict correctness per case (A1 substance): model's choice of the auditing worker; the record is the verdict table; function checks only; what stays unproven: whether each verdict is right — B reads tables, history rows and plant outputs.
- Objection quality (A3 substance): model's choice of the objecting worker; function checks only for presence and non-blankness.
- Cause-fix correctness (A5 substance): the diagnosis is a model judgment; the fail-before/pass-after runs are the mechanical evidence.
- Runner verdicts (A6 substance): same reading as case verdicts.
- Risk-area marking (A2's `risk: yes` judgment): the auditing worker's judgment of what touches login/access, money/spend, data loss or an outside service; B reads the rows.
None of these buy any paid call; the leaf has no paid or live run (N6: live-effect lanes keep fixture-only proofs).

## Appendix: A1 parser (canonical text, write to `$TMPDIR` at implement end)

```python
import re, glob, sys, os
leaf = '/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit'
verdict_dir = sys.argv[1] if len(sys.argv) > 1 else leaf + '/implementation/verdicts'
design = open(leaf + '/design.md').read()
listed = []
for line in design.splitlines():
    m = re.match(r'^- `((?:\.claude|integrations)/[^`]+)` \((\d+) lines, (\d+) cases\)', line)
    if m: listed.append(m.group(1))
valid_codes = {'DUP','CAUGHT','TEXT','GONE','NOFAIL','KEEP'}
protected = {
 '.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts',
 '.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts',
 '.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts',
}
split_authorized = '.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts'
covered = {}
errors = []
def entry(f):
    if f not in covered:
        covered[f] = {'inv': 0, 'cases': [], 'rows': [], 'file': set(), 'batchobj': False, 'batchans': False}
    return covered[f]
for path in sorted(glob.glob(os.path.join(verdict_dir, '*.md'))):
    cur = None
    for ln in open(path):
        m = re.match(r'^## file: (\S+) inventory: (\d+)', ln)
        if m:
            cur = m.group(1)
            e = entry(cur)
            e['inv'] += int(m.group(2))
            e['file'].add(os.path.basename(path))
            continue
        if re.match(r'^## ', ln):
            cur = None
            continue
        if cur is None: continue
        if re.match(r'^- batch-objection: \S', ln): covered[cur]['batchobj'] = True; continue
        if re.match(r'^- batch-answer: \S', ln): covered[cur]['batchans'] = True; continue
        m = re.match(r'^- case: (.+)$', ln)
        if m: covered[cur]['cases'].append(m.group(1).strip()); continue
        m = re.match(r'^- verdict: (.+?) \| code: (\w+) \| reason: (.+?)(\||$)', ln)
        if m:
            row = {'case': m.group(1).strip(), 'code': m.group(2), 'reason': m.group(3).strip(), 'raw': ln}
            covered[cur]['rows'].append(row)
            if row['code'] not in valid_codes: errors.append(cur + ': invalid code ' + row['code'])
            if len(row['reason'].strip()) == 0: errors.append(cur + ': blank reason on ' + row['case'])
            if row['code'] in ('DUP','CAUGHT') and '| catcher:' not in ln: errors.append(cur + ': ' + row['code'] + ' row without catcher: ' + row['case'])
            if row['code'] in ('DUP','CAUGHT') and '| plant:' not in ln: errors.append(cur + ': ' + row['code'] + ' row without plant: ' + row['case'])
            if row['code'] != 'KEEP' and '| risk: yes' in ln and '| plant:' not in ln: errors.append(cur + ': risk-area delete row without plant: ' + row['case'])
            if row['code'] != 'KEEP' and ('| objection:' not in ln or '| answer:' not in ln):
                errors.append(cur + ': delete row without objection/answer: ' + row['case'])
for f in listed:
    if f not in covered:
        errors.append('no verdict table section: ' + f)
        continue
    c = covered[f]
    if len(c['rows']) < c['inv']:
        errors.append(f + ': ' + str(len(c['rows'])) + ' verdict rows < ' + str(c['inv']) + ' inventory cases')
    rowcases = [r['case'] for r in c['rows']]
    missing = [x for x in c['cases'] if x not in set(rowcases)]
    if missing: errors.append(f + ': inventory cases without verdict: ' + '; '.join(missing[:3]))
    extra = [x for x in rowcases if x not in set(c['cases'])]
    if extra: errors.append(f + ': verdict rows naming no inventory case: ' + '; '.join(extra[:3]))
    if len(set(rowcases)) != len(rowcases): errors.append(f + ': duplicate verdict rows')
    if len(set(c['cases'])) != len(c['cases']): errors.append(f + ': duplicate inventory case lines (split-section overlap?)')
    if len(c['file']) > 1 and f != split_authorized:
        errors.append(f + ': sections split across tables without being a split-authorized file: ' + ', '.join(sorted(c['file'])))
    if f in protected and any(r['code'] != 'KEEP' for r in c['rows']):
        errors.append(f + ': protected file carries a delete verdict')
    if c['rows'] and not any(r['code'] != 'KEEP' for r in c['rows']):
        if not c['batchobj']: errors.append(f + ': all-keep batch without batch-objection line')
        if not c['batchans']: errors.append(f + ': all-keep batch without batch-answer line')
if errors:
    print('A1 INCOMPLETE')
    for e in errors[:25]: print(' ', e)
    sys.exit(1)
print('A1 COMPLETE: all', len(listed), 'files verdicted')
```

## Appendix: size scan (canonical text, run from the leaf worktree)

```sh
python3 -c '
import subprocess,os,sys,re
dirs=sys.argv[1:]
segs={"test","tests","__tests__","fixture","fixtures","__fixtures__","spec","specs","testdata"}
base=re.compile(r"^.+\.(test|spec|e2e)\..+$|^.+_test\..+$")
out=subprocess.run(["git","ls-files","-z"]+dirs,capture_output=True).stdout.decode().split("\0")
big=[]
for f in out:
    if not f or not os.path.isfile(f): continue
    if base.match(os.path.basename(f)): continue
    if not any(s in segs for s in f.split("/")): continue
    sz=os.stat(f).st_size
    if sz>524288: big.append((sz,f))
print("OVER 512KB:" if big else "size scan green: no tracked test-data file over 512 KiB under scope")
for s,f in sorted(big,reverse=True): print(" ",s,f)
sys.exit(1 if big else 0)' .claude/skills/dev-cf-workers-deploy/test/ .claude/skills/dev-cf-pages-deploy/test/ .claude/skills/dev-cf-domain-purchase/test/ .claude/skills/dev-cf-workers-setup/test/ .claude/skills/admin-factory-update/test/ .claude/skills/dev-index-urls/ .claude/skills/dev-lens-connector/ integrations/tests/fixtures/ integrations/tests/ integrations/_internal/
```

## Appendix: trailer generation script shape (per executor, over its own batch)

Reads that executor's verdict tables plus `git diff --name-status $AKROGON_BASE...HEAD` filtered to the executor's touched paths; emits one line per test-classified path: `Test-Change: <repo path> <CODE> — <first 60 chars of reason>`. One `python3 -c` invocation; exact text written in the executor sub-briefs derived from the verdict-table parser shape above. F1's verification compares the trailer set against the diff set for exact equality.

## Notes for review

- N1 — Case-count drift: the design's per-file case counts sum to 1,584, but workers enumerate live cases at audit time; static counting at planning already shows variance (workers-deploy deploy-core: 417 flat+nested `test(` tokens vs 436 design cases — generated cases inside loops inflate the live count). Drift is expected and handled by inventory-at-audit-time, with the executor re-verification as the backstop.
- N2 — U-flag staleness: the design flags `run-fixtures-meta.test.mjs` and `verify-connector-fixtures-meta.test.mjs` as run by no script, but `test:sb-cf-domain-meta` and `test:sb-lens-meta` exist in `package.json` at the leaf head (added by `d684f077e7` test-cleanup-site-build). The verdicts proceed on live wiring, not the stale flag; `real-cloudflare.test.ts` is genuinely outside its script (documented in its own header) and on the on-demand list; `media-range-live.test.ts` is genuinely unrun (grant-closed live proof, N6). Recorded so B reads the same meaning.
- N3 — The brief assigns the dataforseo trim with readers in N1-waiting files. The deletion/trim run covers them but never edits them (they are outside the leaf's file list); if a trim cannot keep them passing, the trim does not land — the file goes to the exception report instead (D11c). This is the shared-fixture rule applied verbatim.
- N4 — `test:integrations` directory-scans `./integrations/`, which contains non-test product sources; the scan only discovers `*.test.ts` files, all leaf-owned (verified at planning). If every integrations test file dies the line is cut, but the leaf's expectation is survivors — recorded so the collapse leaf knows the line was judged here.
- N5 — `deploy-core.test.ts`'s protection means the leaf's largest rescued file (R11) gets cause fixes but no deletion; its 15,421 lines stay in the tree regardless of verdict quality. This is the brief's A4 applied verbatim (C-flagged = protected), not a planning gap.
- N6 — Split-range boundary risk (D5a): the four range owners enumerate from the same live file at possibly different times within W1-W2; a mid-audit edit to deploy-core by a cause-fix commit of an earlier-finishing range owner could invalidate a neighbor's enumeration. Mitigation: cause-fix commits land only after all four range tables are complete (A enforces at dispatch: T0-U1x units write tables first, fix commits after the last table lands; fixes touch product/helper lines, never the case inventory). Executors re-verify the union at execution time as the final backstop.

## Implementation notes

- 2026-12-05 (planning): proof-command shapes follow satellite-render-test-audit's corrected parser (reset `cur` on any `## ` heading so `## runner:` sections never count against a file inventory) with three leaf-specific adaptations: path regex extended to `integrations/`, same-file section merging for the D5a split, and non-blank reason check per the emdash check.repair correction (no length floor — model-choice line).
- 2026-12-05 (implement): deploy-core cause-fix ownership refined within D10/N6. The four T0-U1x range units produce verdict tables plus per-case diagnosis notes (cause hypothesis, forced reproduction or the non-reproducibility reasoning with recorded evidence) but commit nothing — no T0-U1x unit owns deploy-core exclusively, so none may edit it. A applies and validates the deploy-core cause fixes on the lane after all four range tables are complete (the N6 boundary), committing with `Test-Change:` trailers. T0-U2 and T0-U3 units own their files exclusively and commit their own cause fixes as planned. Unrescued unprotected files never carry fix work; `media-range.test.ts` is audited normally (delete or fix) by T0-U2.
- 2026-12-05 (implement, W1): T0-U1a reported the line-bounded ranges hold different token counts than the flat-enumeration ordinals (range 1 holds 111 tokens, not 110 — some titles exceed the 120-char regex used at implement start). The line-bounded range definitions are the operative contract (each unit enumerates tokens whose `test(` opening line falls inside its lines); verified boundary-clean: no test straddles lines 3729/3730, 7708/7709 or 12553/12554. The A1 completeness check sums the four ranges, so exact ordinals never mattered.
- 2026-12-05 (implement, W2): T0-U3's rescue diagnosis proved the pages-deploy rescue class is a missing per-test timeout floor on the `test:cf-pages-deploy` scriptline (sibling `test:cf-workers-deploy` floored in spawn-deadlines a9253998a4) — mechanism reproduced (exact-5000ms victim in a sibling test under verify replication) and post-fix control green with a 5467ms test passing. The fix is a `--timeout=30000` flag on that one scriptline (commit f251a3d96a, cherry-picked as 370c0280e8). This is a package.json edit outside F1's token-edit scope, deviating from D12's ownership letter but consistent with its purpose (scriptline ownership centralized): recorded here as the deviation; A's own alternative per-case edits in protected redeploy-reconcile were prepared, then reverted uncommitted in favor of this lane-floor root cause. The media-range cancel-propagation fix landed as 8483835d04 (lane-verified green, check lane-media-pick). The two remaining deadline-class redeploy-reconcile cases and any floorless-lane class members in other leaves are notes for their own leaves, out of scope here.
- 2026-12-05 (implement, W1 close): all four deploy-core range tables complete (497 runtime cases across ranges, zero duplicate titles, disjoint line ranges; design count 436 was pre-loop-expansion). A5 cause fix for the two capture rescues landed as c690412e7d (product source unchanged-output.ts; teardown race on failure path only). The A5 batch for T0 is complete: media-range 8483835d04, pages lane floor 370c0280e8, capture teardown c690412e7d. No remaining rescued case lacks a fix or a documented unforceable-cause record.
- 2026-12-05 (implement, resumed after a lost A seat): the W2 T0-U2 worker audited `redeploy-reconcile` and `media-range` (its brief's pairing), T0-U3 audited `network-deploy`; `media-checker.test.ts` and `media-range-live-harness.test.ts` (plan's T0-U2 row) had no table. They get a remainder unit T0-U2r (`verdicts/t0-u2r.md`), covered by O1. Ownership stays one table per file, so D5's no-split rule holds. Runner verdicts use D13's `## runner:` sections with D4 codes only; the `REMOVE` code some briefs offered is not a D4 code and is corrected in O2. Audit, objection and later briefs got path corrections against the live tree (integrations files live under `integrations/tests/`, lens-connector under `dev-lens-connector/`, liveness under pages-deploy, run-fixtures-proof under admin-factory-update, index-urls under `dev-index-urls/scripts/test/`) and the D5 objection-field format. Remaining waves regrouped by the same rule: W4 T1-U4..U6; W5 T2-U1..U3; W6 T2-U4, T2-U5, T2-U6a; W7 T2-U6b, T0-U2r, O2; W8 O1, O3, O4; W9 O5 (O1 reads T0-U2r, so it waits a wave); W10 X1; W11 X2, X3; W12 F1.
- 2026-12-05 (implement, W9): O1 found the media-range plant logs (f1-f7) name no planted defect and predate the cause fix 8483835d04, against D6's one-line defect record. Repair unit T0-U2p re-records those plants on the lane head with the defect named, editing only the media-range plant fields of `verdicts/t0-u2.md` (reversing any row whose catcher no longer goes red). It runs in W9 beside O5 (disjoint tables).
