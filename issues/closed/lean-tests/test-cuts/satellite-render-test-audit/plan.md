# Plan: satellite-render-test-audit

Slot A, plan.synthesis, 2026-12-04. Delegated run (`implement: subagents` default for this leaf family): audit units parallel up to 3 per wave, then objection units, then deletion units, then one finalization unit.

Standing design: `/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md`. Deletion follows its lines verbatim: a duplicate goes only after naming the test that still catches the same bug, shown by a planted defect; a batch is judged as a batch; verdicts are the model's choice of the auditing worker, recorded with reason code and evidence, read by the reviewing seat. No new test is written to prove an absence; every proof is a record (signposts 3a, akrogon #187 unlanded).

Prerequisite state verified at planning: all four blockers are merged. The leaf base `e87ee83163` is the `renderer-sweep-trigger` merge tip; the tree is already without class files (scripted-class-cut), `.claude/hooks/tests/verify-on-demand.txt` exists at base with the cf-pages and `record-expectations.ts` entries (verify-pin-unlock), and the trimmed spines `.claude/hooks/tests/satellite-review-spine.test.ts`, `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` and runner `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` exist at base as merged catchers (satellite-spine-trim). Leaf ownership overlap check: no file on this leaf's 80-file list appears on any other leaf design's list (parsed at planning over every leaf design under `issues/open/lean-tests/`, zero overlaps); the four non-leaf files inside `test:audit-satellite-network:unit` (`build-record`, `chrome-copy`, `static-http`, `tree-hash`) are owned by `shared-workflow-test-audit`.

## Decisions

- D1 — Worker batch size (open design question): units grouped cohesive by area at a budget of about 2,600-3,300 lines per unit, floor 8 files, ceiling 25 files, with the exceptions the emdash sibling established (a big file audits cheaper whole than split — `design-prep` alone is 2,938 lines; heavy protected clusters audit cheaper paired). Total 80 files, 35,104 lines, 947 design-listed cases, 15 audit units. T1 totals 18 files / 17,416 lines / 495 cases in 7 units; T2 totals 62 files / 17,688 lines / 452 cases in 8 units. Partition verified by script at planning: totals exact, every file covered exactly once.
- D2 — Wave split (open design question): three macro-phases. Phase 1 audit waves (W1-W6) in the design's order — T1 often-changed files first, then T2 the rest (T0 is empty, D3). Phase 2 objection waves (W4-W7) mirroring the audit partition, each objection unit depending only on finished audit inputs. Phase 3 deletion executors (W7-W8), then the finalization unit F1 (W9) alone. No pipelining of deletions under unfinished objections for the same batch: an executor starts only when every objection covering its files is done. The yield report (A7) is written by X1 after its deletions land (the first batch is T1, since there are no rescued files) and before X2/X3 start.
- D3 — Tier membership measured at planning (30-day window since 2026-11-04, `git log` touch counts on the leaf base): T0 = zero files — the design list carries no R flags, verified by parsing all 80 rows (no `R<n>` annotation on any file); there is no rescued work in this leaf and A5 is vacuous, recorded as such rather than invented. T1 = the 18 files with >=5 touches: `design-prep` (26x), `text-gate` (17x), `verify-rendered-review` (15x), `page-measure` (13x, C), `run-render-sites` (12x, C), `all-kind-review` (11x), `photo-carry` (10x, C), `dilutor-liveness` (10x), `check-site-design` (9x), `design-instructions` (9x), `site-design` (9x), `photo-gate` (7x), `photo-relevance-rule` (6x), `site-address-binding` (6x), `dilutor-liveness-prepass` (6x), `check-site-design-network` (6x), `check-site-design-header-fit` (6x), `photo-verdicts` (5x, C). T2 = the remaining 62 files. The "never red" qualifier: no machine-readable per-file red history exists at leaf scope before this chart (rerun-rescue recording is akrogon #189, unlanded), and the design authored the tiers from history already — the list's absent R flags are authoritative input, not re-derived. Ordering is history-driven exactly as the design states: history sets order, never the verdict.
- D4 — Verdict reason codes, the brief's list as tokens: `DUP` (duplicate of a named test), `CAUGHT` (a kept end-to-end test catches the same defect), `TEXT` (all asserts are text checks on framework files), `GONE` (tests a deleted part), `NOFAIL` (cannot fail), `KEEP` (kept, naming the outcome it guards). Every verdict row carries one line of reason. `DUP`/`CAUGHT` rows name the catcher test or file. Delete verdicts are `DUP`/`CAUGHT`/`TEXT`/`GONE`/`NOFAIL`; `KEEP` is keep. Rows additionally carry `| risk: yes` when the case touches login and access, money and spend, data loss or an outside service (the auditing worker judges this from what the case exercises; that judgment is part of the row's evidence).
- D5 — Verdict table format, one file per audit unit at `<leaf>/implementation/verdicts/<unit>.md` (worker-written, absolute path write allowed, never committed — `issues/` artifacts live only in the registered checkout). Per owned file in the unit: one `## file: <repo path> inventory: <n>` header where `<n>` is the live case count the worker enumerates, followed by `- case: <exact test title>` inventory lines (one per case), then per-case `- verdict: <case title> | code: <CODE> | reason: <one line>` rows, extended with `| catcher: <path>` for DUP/CAUGHT, `| risk: yes` for risk-area rows, `| plant: <run-check log path>` where a plant was required, and `| objection: <text> | answer: <text>` filled by the objection pass. Files with zero delete verdicts carry `- batch-objection:` and `- batch-answer:` lines. File headers carry `| resources: browser|server|build` annotations where applicable (D17) and `| scriptline: <script name>` naming the verify line the file feeds. Runner verdicts go in a `## runner: <name>` section of the assigned unit's table (D13). Whole-file uniform verdicts still enumerate every case row (the completeness check counts rows). Deleting individual cases means editing the test file, which only the deletion executor does.
- D6 — Plant procedure (A2), required exactly for: every `DUP`/`CAUGHT` delete, and every delete marked `| risk: yes`. Not required for `TEXT`/`GONE`/`NOFAIL` deletes of non-risk cases. Plant shape: a real defect in the product source or harness input the case exercises — chosen per case, recorded in one line — applied in a scratch copy, never committed anywhere. Scratch: `rsync -a --exclude=node_modules --exclude=.git <leaf worktree>/ <scratch>/` plus a `node_modules` symlink, `git init` + one base commit, `AKROGON_BASE=HEAD` when the test reads it. Scratch root per unit: `/home/ivan/.akrogon/scratch-satrender-audit-<unit>`. Evidence per plant: (a) the deleted-candidate test file red under the plant, run by exact file invocation `bun test --isolate ./<path>` (the `./` prefix is mandatory — lesson 2026-09-13), (b) the named catcher red under the same plant, (c) a control green of the deleted candidate on the pristine scratch base after revert (`git checkout -- .` — hand cleanup of untracked plant files is not needed when the plant edits tracked files only). Batch planting: several deletes in one file that share one defect catch share one plant only when the same defect really exercises each case; otherwise one plant per defect. Worker cost control: prefer one defect per file that its cases genuinely share. Plant runs that spawn builds strip or override `NODE_ENV` in the spawn env (lesson 2026-12-01: `bun test` leaks `NODE_ENV=test` into vite-style builds). Plants must target a state verifiable from declared inputs (lesson 2026-11-01). All runs through `akrogon run-check --name plant-<file>-<n> -- ...`.
- D7 — Objection pass (A3): five objection units mirroring audit units: O1 = T1-U1..U3, O2 = T1-U4..U7, O3 = T2-U1+T2-U2, O4 = T2-U3+T2-U4+T2-U5, O5 = T2-U6+T2-U7+T2-U8. The objection worker is a different agent than the batch's auditor. Per delete verdict in its covered tables it records either a substantive challenge with evidence or a concurrence line stating what it verified; per all-keep batch (a file with zero delete verdicts) it challenges the weakest keep. Rubber-stamping is a reviewable defect: each objection names what it read (file, lines, git log, or a re-run command). The answer cites evidence — history row, plant output, or a fresh re-run — or reverses the verdict (the row edited to KEEP with the objection as the recorded reason). Reversed verdicts need no plant. Objection units write the objection/answer/batch fields into the same `<unit>.md` verdict tables; no copies are made.
- D8 — Deletion executors: three units (X1 for the T1 files, X2 for T2-U1..U4 files, X3 for T2-U5..U8 files). Executors re-verify at execution time that the verdict table's case enumeration matches the live file (a unit whose audit evidence no longer matches the live file returns a mismatch for the stale rows instead of deleting blind). They delete whole files whose every case is a delete verdict, and edit files removing individual delete-verdict cases; protected files are never touched (D9), nor are `site-address-binding.test.ts`'s protected cases (D9). Executors never edit `package.json`, never delete or edit any fixture file (fixture deletion is centralized in F1, D11). A case edit in a file that itself survives carries no plant requirement beyond what the audit already recorded. Executors run each edited surviving file green after edit through run-check, with the expect-count comparison recorded (count drops exactly by the removed cases, output otherwise unchanged), and commit per unit with script-generated trailers (D15). X1 additionally writes the A7 yield report (D16).
- D9 — Protected list inside this leaf (A4), three families:
  1. C-flagged: `.claude/skills/_shared/libraries/page-measure.test.ts`, `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts`, `.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts`, `.claude/skills/test-audit-satellite-network/test/photo-verdicts.test.ts`.
  2. Renderer sweep files: `record-expectations.test.ts` (tests the sweep machinery itself) and the frozen-renderer closure tests `render-frozen-nav.test.ts`, `render-frozen-tight-list.test.ts`, `render-frozen-titles.test.ts`, `render-pinned-runtime.test.ts`, `frozen-contact-package.test.ts`.
  3. Inside `site-address-binding.test.ts`: the newest-version (`RENDERER_VERSION`) closure and binding cases, identified at planning from the live file as the cases whose assertions exercise the current `RENDERER_VERSION` frozen bundle or its closure — concretely the first case of criterion 1+2 (`write-site-domain then the orchestrated build: new host in every site-owned schema position`), both criterion-6 cases (`the new release exists as a frozen version with recorded expectations`, `every earlier frozen file keeps its closure bytes behind the sweep gate`), and the criterion-3 case (`every emitted @id/url/ref equals a stored schema string; a rewritten-to-same binding is observed`); the criterion-2/4/5/7 and mixed-evidence cases exercise earlier pins, upgrade intents or refusal behavior and are ordinary audit candidates. The auditing worker re-reads the file and applies this rule case by case; the boundary beyond the four named cases is the worker's judgment recorded in the row.
  Protected verdict rows are still written (KEEP with the protection named as the outcome guarded). All protected files stay byte-unchanged on the leaf diff — there is no recorded A5 cause-fix exception since this leaf has no R files. Walk-control replay tests and step-bench files do not exist in this leaf's file list (verified at planning; `photo-carry` reads unit-outcome fixtures but is already C-protected, and the step-bench product files are not leaf files and are never edited). Kept spines (`satellite-review-spine.test.ts`, `homepage-chain-spine.test.ts`, `run-fixture-network.ts`) are not in this leaf's list at all — they are citable catchers only. Frozen renderers under `renderers/` and their pins are built product assets, not test files, and are never deleted (fixtures fork: built assets do not count).
- D10 — A5 is vacuous: zero R files (D3). The proof records this fact and the parse evidence; nothing is fixed because nothing is rescued. If a worker encounters a live flake while auditing, it records the observation in the verdict table as a note for the chart and continues; it does not manufacture A5 work.
- D11 — Fixture rule. Leaf-owned fixture dirs (read only by leaf tests, verified by grep at planning): `.claude/skills/dev-render-satellite/test/fixtures/` (832 KB tracked: photo-generate, renderer-expectations [sweep-protected], site-nav, photos, chrome-copy-e2e, misc), `.claude/skills/design-satellite-homepage/test/fixtures/` (56 KB, fontsource files), `.claude/skills/test-audit-satellite-network/test/fixtures/` (356 KB, 2 files), `.claude/skills/_shared/scripts/fixtures/` (180 KB, read by leaf check-site-design tests — the reader mapping is re-verified at audit time; if any reader outside the leaf exists it is recorded and the folder treated as shared). Shared, not assigned: `.claude/workspaces/seo/satellite-network/test/fixture-network/` (read by hooks tests, other leaves and the spines — trim owned by satellite-spine-trim, merged) and `render-paragraph-coverage/kit/fixtures/` (read by deploy-leaf tests too). `unit-outcome` walk-control fixtures are excluded per the fixtures fork. F1 performs the only fixture work: after all executors land, a fresh whole-repo `git grep` per leaf-owned folder plus the verdict tables determines orphans; every orphan fixture is deleted, proven by a deletion run — `bun test` on each surviving tracked reader file of that folder, green before and after, recorded. `renderer-expectations/` is sweep-protected and never deleted. A fixture trim (rows/bytes a surviving test still reads) is performed only when the reading cases' output and expect counts are unchanged before and after, recorded as paste pairs; deep service-answer trims belong to other leaves per the fixtures fork and none are planned here. Executors never delete fixtures (centralization avoids X2/X3 write conflicts on shared folders).
- D12 — `package.json` ownership, centralized in F1. Line inventory at planning: `test:render-satellite` (directory scan of `dev-render-satellite/test/` — all 43 tracked test files in the directory are leaf files, verified) and `test:homepage-design` (explicit file list — every listed file is a leaf file, verified) are owned lines: the leaf may cut them if their whole test set dies. `test:audit-satellite-network` / `:fixtures` / `:unit` are mixed lines (the `:unit` list includes four files owned by `shared-workflow-test-audit`): F1 edits only the file tokens of deleted leaf files inside them, never deletes the lines, per the design's `package.json`-line ownership rule. `test:renderer-expectations` no longer exists in package.json — the sweep runner moved to `verify-on-demand.txt` behind `test:renderer-sweep-gate` (the gate line sits in `framework:verify:rest-d`, owned by renderer-sweep-trigger, never touched). F1 performs: (a) if an owned directory-scan line's whole test set is deleted — the script definition and its lane token go, verdict recorded as cut; (b) explicit-list owned lines — delete only the file tokens of deleted files; (c) before cutting any script line or token, grep tracked tests for its name; a reader in another leaf's list means the line stays for `verify-root-collapse` (design verbatim); (d) if files survive but their owning line is cut, add the surviving file paths to `.claude/hooks/tests/verify-on-demand.txt` per the verify-pin-unlock mechanism — expected rare, since directory scans with survivors stay.
- D13 — Custom-runner verdicts. This leaf owns three custom runners whose script paths lie in the leaf folders: `test-audit-satellite-network/test/run-fixtures.ts` (fixtures runner), `test-audit-satellite-network/scripts/check-photo-relevance-rule.ts` (verify:cheap runner), `dev-render-satellite/test/record-expectations.ts` (sweep runner, protected — verdict is KEEP unless evidence shows otherwise). Runner verdict rows (same codes as D4, recorded in the assigned unit's verdict table under a `## runner:` section) are assigned: `run-fixtures.ts` → T1-U5 (audits most of the files that runner feeds); `check-photo-relevance-rule.ts` → T1-U7; `record-expectations.ts` → T2-U4 (audits `record-expectations.test.ts` and the closure tests). Survivors stay exactly as written (wiring 2a) — no runner is rewritten. `dev-render-satellite/scripts/run-sites.ts` is a product CLI entry point exercised by tests, not a test runner (same reading as emdash D13). Not-owned dispositions recorded as recommendations only: `validators:verify-render-coverage-fixtures` (runner path under `_shared/libraries/render-paragraph-coverage/`, shared with the deploy area), `test:satellite-fixture-network` and the spine runners (workspaces area, spine-trim/collapse scope), `test:renderer-sweep-gate` (renderer-sweep-trigger scope).
- D14 — Catcher stability constraint (prevents cross-unit citation collapse): a `DUP`/`CAUGHT` verdict may name as its catcher only (a) a case inside the same file, (b) a case inside a file in the same audit unit, (c) the merged protected spines `satellite-review-spine.test.ts`, `homepage-chain-spine.test.ts` or the `run-fixture-network.ts` runner outcomes, or (d) a file the citing unit itself audits and verdicts KEEP. Catchers must never be cross-unit or cross-leaf unprotected files: the sibling audit leaves (`satellite-chain-test-audit`, `satellite-plan-test-audit`) are live right now deleting in adjacent areas, and an independent unit may delete the cited catcher and collapse the redundancy proof. Executors re-verify the catcher still exists at execution time; a broken citation returns a mismatch instead of deleting.
- D15 — Trailer generation by script (A8): the trailer lines are generated with one python invocation reading the verdict tables and `git diff --name-status`: for each deleted or edited-by-executors test file (and each deleted fixture path under a `test/` segment, per akrogon `test-files.ts` classification), emit `Test-Change: <exact repo path> <code> — <short reason citation>`. Executors do not hand-write trailers: each executor generates its own commit's trailer block with the same one-liner form over its own batch, pasting it mechanically into the commit message. F1 verifies coverage at implement end with `git log --format=%(trailers:key=Test-Change,valueonly,unfold) $AKROGON_BASE..HEAD` set-compared against the executor/F1-touched test-classified paths.
- D16 — A7 yield report: X1 writes `<leaf>/implementation/yield.md` immediately after its deletion commit lands and before X2/X3 start: files and cases deleted, kept, fixed for the first batch (T1 — there are no rescued files, so the batch is the often-changed set), computed from the verdict tables and the actual diff. F1 folds final totals (both batches) into `implementation/report.md`.
- D17 — Serial-membership annotations for `verify-root-collapse`: survivors that start a browser, server or build are recorded per file on the verdict-table header line (`| resources: browser|server|build`). Known at planning: `operator-photos-e2e`, `favicon-e2e`, `page-measure-case-browser` spawn browsers; `run-render-sites`, `site-package-render`, `package-*`, `render-*`, `frozen-*`, `site-address-binding` spawn builds through fixture tooling; `photo-gate`/`photo-generate` spawn image pipelines. Workers correct these annotations as they audit.
- D18 — Docs: no agent or human doc edits are planned. Deleting tests does not stale skill docs (SKILL.md/kit docs describe product behavior, not test inventory). Exception: if a deletion or runner cut makes a documented command false (a doc line naming `test:render-satellite`, `test:homepage-design`, or a cut runner), the owning skill's doc line is updated in the same commit — F1 greps `docs/`, the three skill folders' kit docs, and `.claude/AREA.md` files for the exact command names at execution time and records the grep either way.
- D19 — No new permanent test is written anywhere in this leaf. Every done-criterion is proven by records of direct command invocations (the verdict-table completeness parser run as a `python3` one-off, `git diff` path-scoped reads, `git log` trailer extraction, `bun test` file invocations, the size scan), exactly as scripted-class-cut D9 and emdash-test-audit D16 established for this leaf family. The completeness parser is a one-off over the report artifact, not machinery: it validates record keys and reference resolution only, and asserts nothing about verdict correctness (model choice, read by B). Nothing is committed on the leaf branch at planning; no test files exist to commit because the planned proofs are all record parsers and direct invocations.
- D20 — Worker bookkeeping: audit and objection workers write verdict tables directly into the registered checkout path `<leaf>/implementation/verdicts/` (absolute write, outside any git tree) and commit nothing; only the executors and F1 commit in their worktrees. No worker uses `git stash` anywhere (lesson 2026-10-16: stashes are shared across worktrees of the same repo).

## Read-first paths

1. This leaf's `design.md` — the 80-file list with flags, ownership rules, exclusions.
2. The verbatim fork sections inside `design.md` — cut-rule (verdicts, plants, batch judging), flaky (rescued-test rule, renderer sweep), fixtures (trim rules, 512 KB cap), wiring (runner verdicts, on-demand list).
3. `.claude/hooks/tests/satellite-review-spine.test.ts` and `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` — the merged protected spines; what "kept end-to-end test" means in this area, needed for every CAUGHT verdict. `issues/open/lean-tests/kept-spines/satellite-spine-trim/implementation/report.md` — what the trimmed spines provably catch (the plant table).
4. `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` + `fixture-network/README.md` — the fixture network the leaf's tests read; spine outcomes citable as catchers.
5. `package.json` verify lanes (`framework:verify:cheap`, `:core`, `:rest-a`..`:rest-d`, `core-lane-a`) and the lines of D12/D13.
6. `.claude/hooks/tests/verify-on-demand.txt` and `.claude/hooks/tests/verify-aliases.test.ts` — the on-demand mechanism F1 uses.
7. `.claude/skills/dev-render-satellite/scripts/renderer-sweep-gate.ts` — the sweep decision contract (what the frozen sweep covers; read before any CAUGHT verdict naming the sweep).
8. `.claude/skills/dev-render-satellite/test/record-expectations.ts` — the sweep runner being verdicted (D13).
9. `/home/ivan/Work/infra/akrogon/src/test-files.ts` — the trailer classification for fixture paths.
10. `learnings/LESSONS.md` — read at planning; relevant to workers: 2026-12-01 NODE_ENV leak into spawned builds, 2026-09-13 `bun test` needs `./` prefix, 2026-10-16 no `git stash` in worker worktrees, 2026-11-01 plants must target a state a checker can verify from declared inputs, 2026-09-26 file-scoped `bun test` shares one process.
11. `docs/reference-index.md` — grounding index; the satellite fixture spine's capture/provenance docs are linked there.

## Needed interfaces

- `akrogon run-check --name <label> -- <cmd>` for every recorded run inside workers and seats.
- `bun test --isolate ./<path>` per-file invocation (the `./` prefix mandatory).
- `git worktree`-free scratch copies per D6.
- No credentials needed: `akrogon status satellite-render-test-audit` prints no `Missing:` lines; the declared GOOGLE_OAUTH names are consumed only by live capture paths this leaf never executes (tests run over committed recordings). No paid launches anywhere in the leaf; `readiness.yaml` grants empty.

## File/criterion checklist — waves

Batch partition (computed and machine-verified at planning — totals exact, every file covered exactly once; names are basenames, full paths in the leaf list):

T1 (18 files, 17,416 lines, 495 cases):

| Unit | Files | Lines | Cases |
|------|-------|-------|-------|
| T1-U1 | design-prep, design-instructions | 3,370 | 107 |
| T1-U2 | page-measure (C), verify-rendered-review | 3,536 | 79 |
| T1-U3 | photo-gate, text-gate | 2,677 | 42 |
| T1-U4 | run-render-sites (C), all-kind-review | 1,935 | 55 |
| T1-U5 | check-site-design, site-design, dilutor-liveness | 3,089 | 130 |
| T1-U6 | check-site-design-network, check-site-design-header-fit, photo-verdicts (C), dilutor-liveness-prepass | 1,592 | 35 |
| T1-U7 | photo-carry (C), photo-relevance-rule, site-address-binding | 1,217 | 47 |

T2 (62 files, 17,688 lines, 452 cases):

| Unit | Files | Lines | Cases |
|------|-------|-------|-------|
| T2-U1 | variant-assignment, persona-bounds, profile-assignment | 2,006 | 55 |
| T2-U2 | photo-generate, favicon-e2e, favicon-marks, photo-gate-completion, operator-photos-e2e, photo-display-bound, page-measure-case-browser | 2,831 | 52 |
| T2-U3 | package-nav-groups, package-output-signatures, site-package-render, package-desktop-nav, package-freeze, package-scriptless-menu, package-menu | 2,609 | 52 |
| T2-U4 | frozen-contact-package (prot), render-frozen-nav (prot), render-frozen-tight-list (prot), render-frozen-titles (prot), render-pinned-runtime (prot), record-expectations (prot), renderer-pair-release, fixture-once, fixture-ctx, link-states-stylesheet, render-page, body-h1, new-pooled-refusal | 1,664 | 37 |
| T2-U5 | home-display-render, local-qa-answer-attribution, jsonld-slot-fill, site-dist-photos, menu-photo-release, site-dist-frontmatter, site-dist-client-link, home-display-freshness | 3,324 | 58 |
| T2-U6 | homepage-directions, design-step-log, homepage-design, site-design-constraint, log-outputs, repair-regressions, site-package-rules-context, replay-no-design, fetch-font, vendored-skill | 2,269 | 82 |
| T2-U7 | satellite-review-records, satellite-site-capture, chrome-repeat, dilutor-probe-identity, package-audit, ranked-list, transient-fs | 1,867 | 85 |
| T2-U8 | check-site-design-state-contrast, check-site-design-reachability, page-measure-runtime, page-measure-full-id, page-measure-lifecycle, page-measure-text-style, link-payload-core | 1,118 | 31 |

Floor exceptions (D1): T1-U1/U2/U3/U4/U7 and T2-U1/U7 pair big files below the 8-file floor — splitting any of them would cut a cohesive file pair or exceed a neighbor's line budget; same exception class emdash recorded.

Wave schedule:

| Wave | Units | Content |
|------|-------|---------|
| W1 | T1-U1, T1-U2, T1-U3 | audit + verdicts + plants |
| W2 | T1-U4, T1-U5, T1-U6 | audit + verdicts + plants |
| W3 | T1-U7, T2-U1, T2-U2 | audit + verdicts + plants |
| W4 | T2-U3, T2-U4, O1 | T2 audit + objections on T1-U1..U3 |
| W5 | T2-U5, T2-U6, O2 | T2 audit + objections on T1-U4..U7 |
| W6 | T2-U7, T2-U8, O3 | last audits + objections on T2-U1+U2 |
| W7 | O4, O5, X1 | objections on T2-U3..U5 (O4) and T2-U6..U8 (O5) + T1 deletions |
| W8 | X2, X3 | T2 deletions (X2: T2-U1..U4 files, 30 files; X3: T2-U5..U8 files, 32 files) |
| W9 | F1 | package.json edits, fixture sweep, trailer verification, final yield totals, runner disposition record, final fold of report.md |

Dependencies: O1 needs W1's tables; O2 needs T1-U4..U7 (W1-W3); O3 needs T2-U1+U2 (W3); O4 needs T2-U3+U4 (W4) and T2-U5 (W5); O5 needs T2-U6 (W5) and T2-U7+U8 (W6); X1 needs O1+O2; X2 needs O3+O4; X3 needs O4+O5; F1 needs all executors. Wave-slot check: T2-U1/U2 in W3 share a wave with T1-U7 — permitted because every T1 unit is already dispatched (W1-W2) or same-wave (T1-U7 itself); the tier order is preserved ahead-first. Units inside one wave have disjoint owned paths (verified in the partition: no file appears in two units; objection units own only table fields, disjoint by mirror), no shared test resource (plants run in per-unit scratch roots; tests use ephemeral temp dirs and free ports; executor fixture work is centralized in F1), and no unit consumes another same-wave unit's output. X1 in W7 edits only T1 files while O4/O5 write only verdict-table fields — disjoint. T2-U7/U8 audit in W6 while no deletion unit is in flight — verdict inventories are never taken against partially deleted trees.

### Audit unit content (each T*-U*)

Owns: its listed files' verdict tables and plant evidence; writes nothing in the worktree. Steps: read every owned file and the product source it exercises; enumerate live cases; check `git log` history rows per file; write the verdict table per D5 with resources and scriptline annotations; write assigned runner verdicts per D13; run plants per D6 for required verdicts; record everything through `akrogon run-check`. No deletion, no test edits, no `package.json`.

### Objection unit content (O1-O5)

Owns: objection/answer/batch fields of its covered verdict tables. Steps per D7. No worktree edits.

### Deletion executor content (X1-X3)

Owns: deletion/edit execution of its batches' files. Steps per D8: re-verify live cases match the verdict inventory; `git rm` whole-delete files; edit surviving files removing delete-verdict cases; run each edited surviving file green after edit with expect-count comparison; commit per unit with script-generated trailers (D15). Never touch protected files or protected cases, `package.json`, fixture files. X1 additionally writes `implementation/yield.md` (D16) after its commit lands.

### Finalization unit F1

Owns: `package.json` script lines and tokens, `.claude/hooks/tests/verify-on-demand.txt`, leaf-owned fixture folders (orphan deletion + deletion runs), runner verdict consolidation, trailer verification, yield totals, doc grep. Steps per D11, D12, D13, D15, D18; write final totals into `implementation/report.md` and fold verdict-table summaries.

Restart boundaries (slow-run leaf): any audit unit's verdict table is durable outside git — a re-run of the pass re-delegates only units without a complete table; objection answers likewise; executor commits are idempotent by re-verification; scratch roots are disposable. Plant runs that spawn builds (run-render-sites, package/render families) are the leaf's slowest operations — sized minutes each, recorded as wall time.

## Done-criterion proofs

All proofs are records of direct command invocations run on the committed leaf head at implement end, each through `akrogon run-check` (sizes: seconds unless noted). Rerun trigger for every proof: any new commit on the leaf touching the leaf areas — rerun on the new head. No paid or model-facing stage exists in any proof (all mechanical), so no model-rerun trigger applies; plants are already-recorded evidence and never re-run.

### A1 — every case verdicted with reason code and one-line reason

- Model-choice reading recorded per the standing-design line: verdict correctness is the auditing model's choice, proven by nothing mechanical; the reviewing seat reads the tables. The record (the verdict tables) gets function checks only.
- Function proof command: the appendix parser (A1-parser below), recreated under `$TMPDIR` and run as `python3 <parser> <leaf>/implementation/verdicts`. Green condition at implement end: every listed file has a verdict-table section, verdict rows >= inventory cases, no case without a verdict, no verdict row naming a non-inventory case, no duplicate rows, codes in the fixed set, reasons non-blank, catcher/plant/risk fields present where required, delete rows carry objection+answer, all-keep files carry batch lines, protected files carry no delete verdict. Product failure it catches: silent gaps in audit coverage — a file or case never judged, or forged coverage.
- Red-at-planning evidence, all three required shapes recorded:
  - absence red: `check plan-a1-completeness-red: 1 implementation/check-plan-a1-completeness-red-1796417175417-2727486.log` — exit 1, 80 of 80 files uncovered today.
  - deliberate-break red: `check plan-a1-forge-probe: 1 implementation/check-plan-a1-forge-probe-1796417830377-2764146.log`, re-recorded with the runner-section correction as `check plan-a1-forge-probe2: 1 implementation/check-plan-a1-forge-probe2-1796426943169-3524703.log` (the implement-end evidence) — a forged full table set with `page-measure.test.ts` missing one case's verdict row fails naming the exact gap (`55 verdict rows < 56 inventory cases`, `inventory cases without verdict: case-1`). Run with the final appendix parser.
  - positive control: `check plan-a1-positive-probe: 0 implementation/check-plan-a1-positive-probe-1796417830504-2764219.log`, re-recorded as `check plan-a1-positive-probe2: 0 implementation/check-plan-a1-positive-probe2-1796426943321-3524775.log` — a complete forged set passes (including a `## runner:` section, proving runner rows no longer count against file inventory), so the check is not unconditionally red. Probe directories were deleted after capture; only the logs remain.
- Condition trace: the criterion's conditions are completeness (every case), valid codes, non-blank reasons — all enumerable states of the record, checked over the real artifact. Decisions that reach them: D5 (table format — the forge probe is its violation case, shown red at planning), D7 (objection fields — parser-enforced), D9 (protected files never deleted — parser-enforced as no-delete-verdict rows). No retained code path can violate them after the fact (the tables are static artifacts); a count over passing cases is never claimed. Size: seconds.

### A2 — plant records for DUP/CAUGHT and risk-area deletes

- Proof command: the completeness parser validates `| plant:` fields exist on every DUP/CAUGHT delete row and every `| risk: yes` delete row; the plant logs themselves are read by B (run-check paths cited in the tables). Mechanical half: grep-count of plant logs cited vs required rows. Product failure it catches: a redundancy delete with no demonstrated catcher — the exact failure mode the operator's rule exists against.
- Condition trace: "the planted defect makes the deleted test red and the named catcher red" is proven per plant by the run pair itself (decision D6); the control-green after revert proves the plant, not drift, caused the red. The constraint the decision can reachably break — a plant shared across cases it does not exercise — is guarded by D6's sharing rule and read by B in the logs; it cannot be machine-enumerated because exercise is semantic, recorded here as the traced reason. These are recorded runs, not permanent tests — a violation cannot exist after the evidence is recorded. Size: minutes per plant batch (build-spawning candidates are the slow tail); recorded as wall time in the report. Rerun trigger: none after recording (records), unless a verdict changes in objection.

### A3 — objection + answer per delete and per all-keep batch

- Proof command: parser check that every delete-verdict row carries `objection:` and `answer:` non-blank, and every all-keep file section carries non-blank `batch-objection:`/`batch-answer:` lines. Function check on the record; the adversarial quality is B's read. Size: seconds.
- Condition trace: the condition "a second agent" is enforced by assignment (D7: objection units are separate worker launches from audit units); a violation would be visible in the pass's own delegation record, read by B — traced reason recorded, no machine case possible inside one artifact.

### A4 — protected files byte-unchanged, never deleted, keep every case

- Proof command: `git diff $AKROGON_BASE...HEAD --stat -- .claude/skills/_shared/libraries/page-measure.test.ts .claude/skills/dev-render-satellite/test/run-render-sites.test.ts .claude/skills/test-audit-satellite-network/test/photo-carry.test.ts .claude/skills/test-audit-satellite-network/test/photo-verdicts.test.ts .claude/skills/dev-render-satellite/test/render-frozen-nav.test.ts .claude/skills/dev-render-satellite/test/render-frozen-tight-list.test.ts .claude/skills/dev-render-satellite/test/render-frozen-titles.test.ts .claude/skills/dev-render-satellite/test/render-pinned-runtime.test.ts .claude/skills/dev-render-satellite/test/frozen-contact-package.test.ts .claude/skills/dev-render-satellite/test/record-expectations.test.ts` — output must be empty — plus the same diff over `renderers/` (frozen renderers and pins, product assets) also empty. Plus `git diff --name-status` over the whole leaf showing no deletion lines for these paths, plus the parser check that protected files carry no delete verdict rows, plus a targeted guard on `site-address-binding.test.ts`: if the file is edited, the four D9-named protected cases must still exist in the post-edit file — proof command `grep -F` of their exact titles against the head version. Green at planning trivially (no commits yet); the implement-end record is the proof. Size: seconds.
- Condition trace: the only decisions that can reach protected bytes are D8 (executors) and F1 — both forbidden from touching them; the diff-empty proof is the enumerable end-state check over exactly what the criterion states.

### A5 — R files handled first, causes fixed

- Vacuous: zero R files in this leaf's list (D3, parse evidence). Proof: the parse record in this plan plus one line in `implementation/report.md` stating no rescued work existed. No fail-forced/pass-after records exist because there is nothing to fix. Size: seconds.

### A6 — runner verdicts recorded; orphan fixtures gone; trims output-stable; nothing over 512 KB

- Proof commands: (a) the size scan rerun green at implement end over the four leaf-owned scopes, shown sensitive at planning — `check plan-a6-size-red: 1 implementation/check-plan-a6-size-red-1796417282979-2730737.log` (the scan with the emdash negative fixture dir included catches the 20 MB `gallery-1.jpg` present at base, proving the scan bites) and `check plan-a6-size-baseline: 0 implementation/check-plan-a6-size-baseline-1796417283134-2730812.log` (leaf-owned scopes clean at base); the scan is the python one-liner in the appendix. (b) F1's fixture deletion-run records: for each leaf-owned fixture folder, `git grep` showing no surviving reader plus `bun test` invocations of every surviving reader file green before and after deletion. (c) runner verdict coverage: check that the three D13 custom runners and the owned package lines have verdict rows in the tables' `## runner:` sections (grep over the verdict tables, recorded). (d) trim stability where any trim happens: the reading cases' output and expect counts before/after, recorded as paste pairs. Product failure caught: deleting a fixture a survivor reads (red test surfaces immediately in the deletion run) and silent fixture bloat regrowth (size scan). Size: seconds for the scan, minutes for the deletion runs. The exception path (a leaf-owned file over 512 KB that cannot be trimmed with every reader passing, or one whose remaining reader waits for lean-walk-control or N1) is reported to `verify-root-collapse` with its reader named — none exists at base (scan green), and deleting tests never grows fixtures, so none is expected.
- Condition trace: "survivors stay as written" — the decision reaching it is D13 (no runner rewrites); the proof is `git diff` emptiness over surviving runner files, included in the implement-end record.

### A7 — yield report after the first batch

- Proof: `implementation/yield.md` exists with files/cases deleted, kept, fixed for the first batch (T1), written after X1's commit lands and before X2/X3 start — proven by report content plus the pass's own dispatch order (X1 in W7, X2/X3 in W8; the schedule itself is the ordering guarantee). Mechanical: report-existence check by read, not script. Size: seconds.

### A8 — one Test-Change line per deleted or modified test file, script-written

- Proof command: `git log --format=%(trailers:key=Test-Change,valueonly,unfold) $AKROGON_BASE..HEAD` output set-compared (one python `-c` invocation) against the executor/F1-touched test-classified paths from `git diff --name-status $AKROGON_BASE...HEAD`, using akrogon `test-files.ts` semantics (segment in `test/tests/fixtures` or `*.test.*`/`*.spec.*` basename). Green condition: exact set equality. This is the identical extraction akrogon's merge gate enforces, so a pass here cannot fail there. The generation-by-script evidence is the python invocation recorded in the report. Size: seconds.

## Model-choice readings recorded under the standing-design line

- Verdict correctness per case (A1 substance): model's choice of the auditing worker; the record is the verdict table; function checks only; what stays unproven: whether each verdict is right — B reads tables, history rows and plant outputs.
- Objection quality (A3 substance): model's choice of the objecting worker; function checks only for presence and non-blankness.
- Runner verdicts (A6 substance): same reading as case verdicts.
- The `site-address-binding` protected-case boundary beyond the four named cases (D9): the worker's judgment of which cases bind through RENDERER_VERSION is a model choice; B reads the rows.
None of these buy any paid call; the leaf has no paid or live run.

## Appendix: A1 parser (canonical text, write to `$TMPDIR` at implement end)

```python
import re, glob, sys, os
leaf = '/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-render-test-audit'
verdict_dir = sys.argv[1] if len(sys.argv) > 1 else leaf + '/implementation/verdicts'
design = open(leaf + '/design.md').read()
listed = []
for line in design.splitlines():
    m = re.match(r'^- `(\.claude/[^`]+)` \((\d+) lines, (\d+) cases\)', line)
    if m: listed.append(m.group(1))
valid_codes = {'DUP','CAUGHT','TEXT','GONE','NOFAIL','KEEP'}
protected = {
 '.claude/skills/_shared/libraries/page-measure.test.ts',
 '.claude/skills/dev-render-satellite/test/run-render-sites.test.ts',
 '.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts',
 '.claude/skills/test-audit-satellite-network/test/photo-verdicts.test.ts',
 '.claude/skills/dev-render-satellite/test/render-frozen-nav.test.ts',
 '.claude/skills/dev-render-satellite/test/render-frozen-tight-list.test.ts',
 '.claude/skills/dev-render-satellite/test/render-frozen-titles.test.ts',
 '.claude/skills/dev-render-satellite/test/render-pinned-runtime.test.ts',
 '.claude/skills/dev-render-satellite/test/frozen-contact-package.test.ts',
 '.claude/skills/dev-render-satellite/test/record-expectations.test.ts',
}
covered = {}
errors = []
for path in sorted(glob.glob(os.path.join(verdict_dir, '*.md'))):
    if os.path.basename(path) == 'runners.md':
        continue
    cur = None
    for ln in open(path):
        m = re.match(r'^## file: (\S+) inventory: (\d+)', ln)
        if m:
            cur = m.group(1)
            covered[cur] = {'inv': int(m.group(2)), 'cases': [], 'rows': [], 'file': path, 'batchobj': False, 'batchans': False}
            continue
        if re.match(r'^## ', ln):
            cur = None
            continue
        if cur and re.match(r'^- batch-objection: \S', ln): covered[cur]['batchobj'] = True; continue
        if cur and re.match(r'^- batch-answer: \S', ln): covered[cur]['batchans'] = True; continue
        m = re.match(r'^- case: (.+)$', ln)
        if m and cur: covered[cur]['cases'].append(m.group(1).strip()); continue
        m = re.match(r'^- verdict: (.+?) \| code: (\w+) \| reason: (.+?)(\||$)', ln)
        if m and cur:
            row = {'case': m.group(1).strip(), 'code': m.group(2), 'reason': m.group(3).strip(), 'raw': ln}
            covered[cur]['rows'].append(row)
            if row['code'] not in valid_codes: errors.append(cur + ': invalid code ' + row['code'])
            if len(row['reason']) < 8: errors.append(cur + ': blank or trivial reason on ' + row['case'])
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
    rowcases = {r['case'] for r in c['rows']}
    missing = [x for x in c['cases'] if x not in rowcases]
    if missing: errors.append(f + ': inventory cases without verdict: ' + '; '.join(missing[:3]))
    extra = [r['case'] for r in c['rows'] if r['case'] not in set(c['cases'])]
    if extra: errors.append(f + ': verdict rows naming no inventory case: ' + '; '.join(extra[:3]))
    if len(rowcases) != len(c['rows']): errors.append(f + ': duplicate verdict rows')
    if f in protected and any(r['code'] != 'KEEP' for r in c['rows']):
        errors.append(f + ': protected file carries a delete verdict')
    if not any(r['code'] != 'KEEP' for r in c['rows']):
        if not c['batchobj']: errors.append(f + ': all-keep batch without batch-objection line')
        if not c['batchans']: errors.append(f + ': all-keep batch without batch-answer line')
if errors:
    print('A1 INCOMPLETE')
    for e in errors[:25]: print(' ', e)
    sys.exit(1)
print('A1 COMPLETE: all', len(listed), 'files verdicted')
```

## Appendix: size scan (canonical one-liner, run from the leaf worktree)

```sh
python3 -c 'import subprocess,os,sys;dirs=sys.argv[1:];out=subprocess.run(["git","ls-files","-z"]+dirs,capture_output=True).stdout.decode().split("\0");big=[(os.stat(f).st_size,f) for f in out if f and os.path.isfile(f) and os.stat(f).st_size>524288];print("OVER 512KB:" if big else "size scan green: no tracked file over 512 KiB under scope");[print(" ",s,f) for s,f in sorted(big,reverse=True)];sys.exit(1 if big else 0)' .claude/skills/dev-render-satellite/test/ .claude/skills/design-satellite-homepage/test/ .claude/skills/test-audit-satellite-network/test/ .claude/skills/_shared/scripts/fixtures/
```

## Appendix: trailer generation script shape (per executor, over its own batch)

Reads that executor's verdict tables plus `git diff --name-status $AKROGON_BASE...HEAD` filtered to the executor's touched paths; emits one line per test-classified path: `Test-Change: <repo path> <CODE> — <first 60 chars of reason>`. One `python3 -c` invocation; exact text written in the executor sub-briefs derived from the verdict-table parser shape above. F1's verification compares the trailer set against the diff set for exact equality.

## Notes for review

- N1 — Case-count drift: the design's per-file case counts sum to 947. Workers enumerate live cases at audit time; drift between design counts and live counts (files changed since a68771f027; the base here is the later e87ee83163) is expected and handled by inventory-at-audit-time, with the executor re-verification as the backstop.
- N2 — No R files: the brief's A5 machinery (cause fixes, forced-failure records) does not fire in this leaf. This is a property of the design's input data (no rescued-by-rerun flags on any of the 80 files since 2026-11-12), verified by parsing, not a gap in the plan.
- N3 — The yield report's "first batch" reads naturally as rescued-then-often-changed; with zero rescued files the first batch is the T1 often-changed set alone. Recorded here so B reads the same meaning.
- N4 — `test:audit-satellite-network:unit`'s mixed ownership means audit verdicts deleting leaf files inside it produce token edits in a line another leaf's files also use. The edit is minimal (file tokens only) and the design's ownership text sanctions it; the alternative (leaving dead tokens) would break the line at collapse time.
- N5 — Cross-leaf parallelism: `satellite-chain-test-audit` and `satellite-plan-test-audit` are implementing concurrently in adjacent areas. Owned paths are disjoint (verified), but catcher citations into their files are forbidden (D14) precisely because their trees are in flux.
- N6 — `test:renderer-sweep-gate` and the sweep's on-demand entry are untouched by design; the frozen sweep's coverage means some frozen-renderer behavior tests are plausible CAUGHT candidates, but the sweep files themselves are protected — workers must not confuse "the sweep catches it" (valid catcher for non-protected duplicates) with "the sweep file is redundant" (protected, never deletable).

## Implementation notes

- 2026-12-04 (implement): A1 completeness parser corrected before first implement-end use — `cur` now resets on any `## ` heading that is not `## file:`, because workers write `## runner:` sections inside the same table files and their rows were counted against the last file's inventory. Proof-command correction under the plan.synthesis rule: the parser observes the same result (row/inventory agreement per file) with the same break sensitivity; forge and positive probes re-recorded with the corrected text (see A1 section).
