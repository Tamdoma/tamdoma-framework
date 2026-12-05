# Plan: satellite-content-test-audit

Slot A, plan.synthesis, 2026-12-05. Delegated run (`implement: subagents`): eleven audit units across audit waves, six objection units mirroring them, two serial deletion executors, one finalization unit.

Standing design: `/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md`. Deletion follows its lines verbatim: a duplicate goes only after naming the test that still catches the same bug, shown by a planted defect; a batch is judged as a batch; verdicts are the model's choice of the auditing worker, recorded with reason code and evidence, read by the reviewing seat. No new test is written to prove an absence; every proof is a record (signposts 3a, akrogon #187 unlanded). Because the design locks proofs to records, no permanent criterion test files are planned or committed in this leaf; the red-at-planning requirement is discharged by probe runs of the proof machinery itself, recorded below.

Prerequisite state verified at planning: `scripted-class-cut` (commit `4726897681`), `verify-pin-unlock` (`a652cd41a6`) and `satellite-spine-trim` (`9856b47e43`) are ancestors of the leaf head (`e6e6ec18ec`, equal to `origin/main`; zero leaf commits at planning). The trimmed spines `satellite-review-spine.test.ts` (3 cases) and `homepage-chain-spine.test.ts` are present on the head and are stable cross-file catchers for audit verdicts. Ownership overlap check: none of this leaf's 38 files appears on any other leaf design's owned-file list (parsed at planning over all `test-cuts`, `kept-spines` and `test-wiring` designs; `scripted-class-cut` owns only `dilutor-page-groups-docs`, `reader-focused-copy`, `topic-fact-docs` in the same folder — no overlap); all 38 files exist in the worktree.

`akrogon status satellite-content-test-audit` shows no `Missing:` lines. No proof or step in this leaf needs GOOGLE_OAUTH values: every test replays committed fixtures headlessly; grep of both test trees at planning finds no `GOOGLE_OAUTH` reference and no playwright/chromium/puppeteer launch in any leaf test. No paid or live call is made anywhere in the leaf (`grants: []` empty, none needed).

## Decisions

- D1 — Worker batch size (open design question): the design offers 8 to 25 files per worker. This leaf cannot hold that floor: 38 files, 35,070 lines, average 923 lines per file, so even the minimum 4 units at 8-10 files each would average ~8,800 lines per unit, beyond any audit quality budget. The sibling leaves resolved the same tension by line budget (satellite-plan D1: `network-plan` 5,402 lines as a one-file unit; emdash: sub-floor tail exception). Decision: units are grouped cohesive by test family at a budget of about 2,000-4,000 lines per unit, accepting sub-floor file counts where family or file size forces it, recorded per unit. Eleven audit units of 2-8 files plus the two-case-range split of `verify-network.test.ts`. The cross-file redundancy surface is held inside single units so catcher citations stay intra-unit (D6).
- D2 — Wave split (open design question): three macro-phases mirroring the satellite-chain/emdash siblings. Phase 1 audit waves W1-W4, tier-weighted (R files in wave 1; T1-heavy units early). Phase 2 objection waves W4-W6, pipelined behind finished audit tables. Phase 3 deletion executors X1 (W7) and X2 (W8), serial: X1 deletes T0+T1 files, writes and commits the A7 yield report, then X2 deletes T2 files. Phase 4 finalization F1 (W9). No pipelining of deletions under unfinished objections; the design favors reviewable correctness over wall time (signposts n2, no speed goal). Total 20 units including F1.
- D3 — Tier membership measured at planning (30-day window, `git log --since=2026-11-05` touch counts): T0 = the 2 R-flagged files (`chrome-gate` R1, `phase-close` R1). T1 candidates (five or more touches in window): `verify-network` 70, `prepare-briefs` 23, `predeploy-dilutor-swap` 17, `content-weaver-contract` 15, `assemble-page` 12, `finalize-network` 11, `finding-records` 10, `chrome-label-context` 10, `writer-contract-context` 8, `readable-outbound-links-e2e` 8, `cross-site-copy-rule` 8, `rebalance-dilutors` 7, `recorded-fit-pages` 6, `home-display` 6, `display-copy-rule-context` 5. The never-red half of the T1 predicate is judged by each audit worker at audit time from `git log`/`gh` history and `akrogon flaky` rows (at planning no flaky row names any T1 candidate's case titles; the only leaf rows are the R files' own — see D9); a file proven red in the window still audits in its wave but the fact is recorded, per the design's "history sets order and protection, never the reason for a delete". T2 = the remaining 21 files. Ordering is history-driven exactly as the design states: inside every unit, R files first, then T1, then T2; wave 1 carries the units richest in T0/T1 mass.
- D4 — Verdict reason codes, the brief's list as tokens: `DUP` (duplicate of a named test), `CAUGHT` (a kept end-to-end test catches the same defect), `TEXT` (all asserts are text checks on framework files), `GONE` (tests a deleted part), `NOFAIL` (cannot fail), `KEEP` (kept, naming the outcome it guards). Delete verdicts are `DUP`/`CAUGHT`/`TEXT`/`GONE`/`NOFAIL`; `KEEP` is keep.
- D5 — Verdict table format, one file per audit unit at `<leaf>/implementation/verdicts/<unit>.md` (worker-written, absolute path write into the registered checkout, never committed — `issues/` artifacts live only there). Per owned file: one `## file: <repo path> inventory: <n>` header where `<n>` is the live case count the worker enumerates, followed by `- case: <exact test title>` inventory lines, then per-case `- verdict: <case title> | code: <CODE> | reason: <one line>` rows, extended with `| catcher: <path>` for DUP/CAUGHT, `| plant: <run-check log path>` where a plant was required, `| risk: <area>` when the case touches login and access, money and spend, data loss or an outside service, `| objection: <text> | answer: <text>` filled by the objection pass, `| fix: <cause one-liner>` for cause-fixed R-file cases. All-keep files additionally carry `- batch-objection: <text>` and `- batch-answer: <text>` lines. Whole-file uniform verdicts still enumerate every case row. `| resources: browser|server|build` is annotated on the file header line for survivors starting any of those (input for `verify-root-collapse` serial membership, wiring fork). Known at planning: no leaf test launches a browser (grep over both trees); several spawn child `bun` processes or run build-like render pipelines (`readable-outbound-links-e2e` renders through `renderSitePackage`, `verify-network` cases spawn pipeline stages); workers correct annotations as they audit.
- D6 — Catcher stability: a `DUP`/`CAUGHT` verdict may name as its catcher only (a) a case inside the same file, (b) a case inside a file in the same audit unit, (c) a protected file (`batch-sentinel-instruction`, `direction-instructions`), or (d) a kept spine (`satellite-review-spine.test.ts`, `homepage-chain-spine.test.ts` — owned by merged spine leaves, never deletable by any test-cuts leaf). One leaf-specific extension: cases inside `verify-network.test.ts` may be cited from any unit, because the file is itself inside the leaf and its deletions execute only after every objection lands — the citation is re-verified by the executor before any delete. Catchers must never be other cross-unit unprotected files. A citation must terminate: the cited case must itself be KEEP or protected, not a case being deleted as caught by yet another test — chains of redundancy prove nothing. A case whose only catcher is an unprotected file outside its unit stays KEEP with the note recorded — deletion unproven is worse than a kept garbage candidate. Executors re-verify each catcher still exists at execution time; a broken citation returns a mismatch instead of deleting.
- D7 — Plant procedure (A2), required exactly for: every `DUP`/`CAUGHT` delete, and every delete of a case the auditor marks `| risk:` (login and access, money and spend, data loss, or an outside service — for this leaf concretely: ledger overwrite and evidence deletion paths are the data-loss surface; no test touches real money or a real outside service — all replay committed fixtures). Not required for `TEXT`/`GONE`/`NOFAIL` deletes. Plant shape: a real defect in the product source or harness input the case exercises, applied in a scratch copy, never committed. Scratch: `rsync -a --exclude=node_modules --exclude=.git <leaf worktree>/ <scratch>/` plus a `node_modules` symlink, `git init` + one base commit, `AKROGON_BASE=HEAD` where the test reads it. Scratch root per unit: `/home/ivan/.akrogon/scratch-sat-content-audit-<unit>`. Evidence per plant: (a) the deleted-candidate test red under the plant by exact invocation `bun test --isolate ./<path>` (`-t <exact title>` for single-case isolation where the case is expensive), (b) the named catcher red under the same plant, (c) a control green of the deleted candidate on the pristine base after `git checkout -- .`. Batch planting: several deletes sharing one defect share one plant only when the same defect genuinely exercises each case. Cost control: `verify-network` cases spawn pipeline stages and cost tens of seconds each; prefer one defect per file that its cases genuinely share. All runs through `akrogon run-check --name plant-<file>-<n> -- ...`.
- D8 — Objection pass (A3): six objection units mirroring audit units: O1 = VN1 + VN2, O2 = UA + UB, O3 = UC + UD, O4 = UE + UF, O5 = UG + UI, O6 = UH. The objection worker is a different agent than the batch's auditor. Per delete verdict in its covered tables it records either a substantive challenge with evidence or a concurrence line stating what it verified; per all-keep file it challenges the weakest keep (`batch-objection`/`batch-answer` lines). Rubber-stamping is a reviewable defect: each objection names what it read (file, lines, git log, or a re-run command). The answer cites evidence — history row, plant output, or a fresh re-run — or reverses the verdict to KEEP with the objection as the recorded reason. Reversed verdicts need no plant. Objection units write the objection/answer fields into the same `<unit>.md` verdict tables; no copies are made.
- D9 — R-file handling and cause fixes (A5): `chrome-gate.test.ts` (R1) and `phase-close.test.ts` (R1) are read, diagnosed and verdicted FIRST inside UH (both sit there). Neither is protected; delete outcomes are allowed under the normal rules, and any case not deleted gets its rescue cause diagnosed and fixed. Cause diagnosis inputs consulted at planning: `akrogon flaky` rows — `chrome-copy-complete gate` cases rescued 1-2x on 2026-11-22/24 (`nav contract refusal line names the resolved renderer` 2x, `affected site missing its chrome.json` 1x, `first cycle` 1x, `pinned site named in a renderer-upgrade intent` 1x), `phase-close` cases rescued 1-2x on 2026-11-21/23 (`halted dispatch superseded` 2x, `content-verify closes through repairs_with` 1x). All rows predate 2026-11-25. The spine-trim R2 silent-skip loudening (`9856b47e43`) targeted the chain harness, not these files; the worker verifies whether the mechanism reaches them. A rescue whose cause is already fixed by a merged commit is recorded as such with the commits named — no new fix. Otherwise the cause is fixed in the owning test, helper or product source, with the failure shown under the forced cause and gone after, run-check citations recorded. Fix edits outside owned test files are confined to test helpers under `test/` and the product lines the verdict row names.
- D10 — Protected list inside this leaf (A4): `batch-sentinel-instruction.test.ts` (C), `direction-instructions.test.ts` (C). Byte-unchanged on the leaf diff except recorded A5 cause fixes (neither is R-flagged, so no cause fix is expected). No walk-control replay, step-bench or renderer-sweep files exist in this leaf's areas (verified at planning: the owned list holds no `.claude/workflow/scripts/` path and no renderer sweep input).
- D11 — Deletion executors X1/X2: re-verify at execution time that each verdict table's case enumeration matches the live file (stale rows return a mismatch instead of blind deletion). Delete whole files whose every case is a delete verdict; edit surviving files removing individual delete-verdict cases, running each edited file green after with expect counts dropping exactly by the removed cases. X1 order: (1) T0 files (`chrome-gate`, `phase-close` — only their delete-verdicted cases/files), (2) T1 files, (3) the A7 yield report written into `implementation/report.md` and committed. X2 then executes all T2 deletes. Never touch protected files, `package.json`, or fixture folders outside F1's sweep (D14).
- D12 — `package.json` runner verdicts (A6), recorded in the final table by F1 with evidence from the audit tables. Owned surface decided at planning by the ownership rule (lines running only leaf files, or custom runners whose script path lies in the leaf folder): `test:drip-cadence` (composite: custom runner scripts `write-satellite-publish-cadence/test/run-fixture.ts` and `run-real-inputs.ts` — both inside the leaf folder — plus the `bun test --isolate` directory scan; runs in `framework:verify:rest-c`), `test:satellite-content` (the directory scan over the content test folder — it also scans the three `_shared/libraries` test files outside the leaf, so like the chain sibling's `test:satellite-network` the verdict is recorded but the line is expected to survive as written per wiring 2a). Excluded as not owned: no other script line references either test tree (verified at planning: full `package.json` scan). Before any script line goes, grep tracked tests for its name — at planning zero matches for either line in any tracked test or in `verify-aliases.test.ts`; a reader in another leaf's list means the line stays for `verify-root-collapse` (design verbatim). A cut line's lane token goes with it. Survivors stay exactly as written (wiring 2a, forecloses converting to bun test). Runner-file fate: a `run-*` runner whose script line is cut AND which no surviving test imports AND no kept recording stamp names as capture command is deleted with it (leaf architecture); F1 greps recording stamps (`meta.json`, `evidence.json`, `PROVENANCE.md`) for `run-fixture.ts`/`run-real-inputs.ts` before any runner deletion.
- D13 — Fixture rule: the brief assigns no shared folder to this leaf. The leaf folders `write-satellite-content/test/fixtures/` (154 tracked files, 1.3 MB total) and `write-satellite-publish-cadence/test/fixtures/` (105 tracked files, 424 KB total) are read by leaf tests; the subfolder `writer-handoff-no-layout-key` is additionally read by `arch-plan-satellite-network/test/artifact-contracts.test.ts` (outside this leaf) and by product script `admin-satellite-network-decommission/scripts/link-resolution.ts` (grep at planning) — files under it are never deleted here regardless of this leaf's deletions. What this leaf does: fixture files orphaned BY THIS LEAF'S OWN DELETIONS are deleted in F1's final sweep, proven by a fresh whole-repo `git grep` showing no surviving reader and a deletion run over every tracked test that reads the folder (green before/after). Trims of files survivors still read follow the brief exactly: reading cases' output and `expect` counts unchanged before and after, recorded. A file over 512 KB that cannot be trimmed is reported to `verify-root-collapse` for its exception list with the reader named — none expected (D14).
- D14 — 512 KB scan (A6): the scan counts tracked test-DATA files — tracked files under the leaf's test trees that are not source code (`.ts/.tsx/.js/.mjs/.cjs` excluded per the fork's "not test source code" scope) — over 524,288 bytes. At planning green (probe below): zero such files. `verify-network.test.ts` itself at 556 KB is test source, out of scope per the same fork correction. F1 reruns the scan at implement end. Largest fixture aggregate: content fixtures 1.3 MB across 154 files, cadence 424 KB across 105 files — no single file near the limit.
- D15 — Trailer generation by script (A8): F1 generates `Test-Change` trailer lines with one python invocation reading the verdict tables: for each deleted or edited test-classified path (akrogon `test-files.ts` semantics: segment in `test/tests/fixtures` or `*.test.*`/`*.spec.*` basename — includes fixture files deleted under `test/` trees), emit `Test-Change: <exact repo path> <code> — <short reason citation>`. Deletion commits are per-executor (X1 commit, X2 commit(s)); each carries the trailers for exactly the paths it touches. F1 verifies coverage with `git log --format=%(trailers:key=Test-Change,valueonly,unfold)` set-compared against executor-touched paths. Batch trailer commits as empty commits are acceptable for mass fixture deletions (satellite-spine-trim precedent).
- D16 — No new permanent test is written anywhere in this leaf. Every done-criterion is proven by records of direct command invocations (the verdict-table completeness parser run as `python3` over a `$TMPDIR` copy, `git diff` path-scoped reads, `git log` trailer extraction, `bun test` file invocations, the size scan), exactly as the chain and emdash siblings established for this leaf family. The completeness parser validates record keys and reference resolution only; it asserts nothing about verdict correctness (model choice, read by B). R-file cause fixes prove by fail-before/pass-after records on existing tests, never new files.
- D17 — Orphaned non-test helpers: `direction-fixture.ts`, `live-plan-run.ts`, `page-brief-baseline-fixture.ts`, `run-in-process.ts` (content) and `run-fixture.ts`, `run-real-inputs.ts` (cadence) are not test files but live in the leaf folders. If audit deletions orphan any of them entirely, the executor records the orphaning in the report; the two cadence runners' deletion belongs to the runner verdict (D12). Helpers imported by surviving tests stay regardless of their script-line fate.
- D18 — Docs: affected docs are limited to any README/doc inside the two fixture trees that inventories files the executor deletes, corrected in the same commit, plus one grep pass by F1 over `.claude/skills/write-satellite-content/` docs (SKILL.md, kit/) and `.claude/skills/write-satellite-publish-cadence/` for any deleted fixture or test path they name. SKILL.md files describe product behavior, not test inventory; no owned test is a doc-linked proof. No other agent or human doc is affected.
- D19 — `verify-network.test.ts` split: the 10,370-line file is audited as two units by case range — VN1 owns cases in source order starting before line 5,426 (the `network copy review` describe boundary; 115 static `test(` titles at planning), VN2 owns cases from line 5,426 onward (93 static titles). The split point is a describe boundary; workers enumerate live cases and correct the inventory. The two units sit in different audit waves (shared owned path). The design's case count (210) and the static count (208) already drift; inventory-at-audit-time governs, exactly the chain sibling's N1 pattern.

## Read-first paths

1. This leaf's `design.md` — the 38-file list with flags, ownership rules, exclusions.
2. `issues/chart/lean-tests/forks/cut-rule.md`, `flaky.md`, `fixtures.md`, `wiring.md` verbatim sections inside `design.md` — the verdict rule, the plant rule, the fixture rules.
3. `.claude/hooks/tests/satellite-review-spine.test.ts` and `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` — the trimmed spines' kept outcomes; what "kept end-to-end test" means here, needed for every CAUGHT verdict.
4. `.claude/skills/write-satellite-content/test/run-in-process.ts`, `live-plan-run.ts`, `direction-fixture.ts`, `page-brief-baseline-fixture.ts` — the shared harnesses; which files share which harness, needed for unit cohesion and plant invocation shape.
5. `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` and `run-real-inputs.ts` — the custom cadence runners whose verdicts A6 requires.
6. `issues/open/lean-tests/kept-spines/satellite-spine-trim/plan.md` — the kept-outcome decisions so audit verdicts never re-litigate what the spine leaf already cut or kept; its line 171 reader list (13 `write-satellite-content/test/*` readers of `fixture-network`).
7. `package.json` verify lanes (`framework:verify`, `framework:verify:core`, `framework:verify:rest-b`, `framework:verify:rest-c`, `framework:verify:cheap`) and the owned script lines of D12.
8. `.claude/hooks/tests/verify-on-demand.txt` and `.claude/hooks/tests/verify-aliases.test.ts` — the on-demand mechanism; neither names this leaf's lines at planning.
9. `/home/ivan/Work/infra/akrogon/src/test-files.ts` — the trailer classification for fixture paths.
10. `learnings/LESSONS.md` — read at planning; relevant to workers: 2026-12-01 NODE_ENV leak into spawned builds (plant runs that build must strip/override NODE_ENV), 2026-09-13 `bun test` needs `./` prefix, 2026-10-16 no `git stash` in worker worktrees, 2026-11-01 plants must target a state a checker can verify from declared inputs, 2026-11-21 no `.rejects`/`.resolves` wrappers on browser-heavy async, 2026-12-04 capture harness must patch the mandated surface, not a token.
11. `docs/reference-index.md` — grounding index (read at planning); the satellite fixture spine entry (`fixture-network/README.md`) is the one index-listed doc this leaf's areas touch.
12. `issues/open/lean-tests/test-cuts/satellite-chain-test-audit/plan.md` and `issues/open/lean-tests/test-cuts/emdash-test-audit/plan.md` — sibling precedents for table format, plant discipline, parser shape, executor ordering.

## Needed interfaces

- `akrogon run-check --name <label> -- <cmd>` for every recorded run inside workers and seats.
- `akrogon flaky` (no flags) — retry history rows per test title; already consulted at planning.
- `bun test --isolate ./<path>` per-file invocation; `-t <exact title>` for single cases inside expensive files.
- `git worktree`-free scratch copies per D7.
- No credentials needed: `akrogon status` prints no `Missing:` lines; the declared GOOGLE_OAUTH names are consumed only by live runners this leaf never executes. No paid launches anywhere in the leaf.

## File/criterion checklist — waves

Batch partition (computed at planning, cohesive by family, D1; flags R = rescued, C = protected, T1 = often-changed candidate; line and case counts from the design list):

- VN1 (wave 1) — `verify-network.test.ts` T1, cases before line 5,426 (~5,000 lines, ~115 cases): the `verify-network` through `heading floor` describes. Shares the file path with VN2; different wave.
- UH (wave 1) — chrome/display gates + both R files, 6 files, 1,872 lines, 52 cases: `chrome-gate.test.ts` (R1 T0), `phase-close.test.ts` (R1 T0), `contact-no-reply.test.ts`, `home-display.test.ts` T1, `display-copy-rule-context.test.ts` T1, `chrome-label-context.test.ts` T1. Cause-fix owner for both R files (D9).
- UA (wave 1) — brief preparation core, 2 files, 3,967 lines, 69 cases: `prepare-briefs.test.ts` T1, `prepare-briefs-live-plan.test.ts`. Shares the `live-plan-run.ts` harness inside the unit.
- VN2 (wave 2) — `verify-network.test.ts` cases from line 5,426 onward (~5,370 lines, ~93 cases): `network copy review` through `script-outcome-sidecar` describes.
- UB (wave 2) — assemble family, 3 files, 3,527 lines, 139 cases: `assemble-page.test.ts` T1, `update-units.test.ts`, `no-test-respawn.test.ts`.
- UC (wave 2) — finalize + assemble-verify-render chain, 2 files, 2,455 lines, 32 cases: `finalize-network.test.ts` T1, `readable-outbound-links-e2e.test.ts` T1.
- UD (wave 3) — content-weaver contract family, 3 files, 2,062 lines, 106 cases: `content-weaver-contract.test.ts` T1, `writer-handoff-no-layout-key.test.ts`, `dedupe-chrome.test.ts`.
- UE (wave 3) — dilutor swap/rebalance family, 2 files, 3,914 lines, 76 cases: `predeploy-dilutor-swap.test.ts` T1, `rebalance-dilutors.test.ts` T1.
- UF (wave 3) — dilutor-fit and pool-scale rules, 4 files, 1,370 lines, 42 cases: `dilutor-opener-select.test.ts`, `recorded-fit-pages.test.ts` T1, `cross-site-copy-rule.test.ts` T1, `category-total-credit.test.ts`.
- UG (wave 4) — writer inputs and direction family, 8 files, 3,035 lines, 85 cases: `direction-gate.test.ts`, `direction-instructions.test.ts` (C protected), `writer-contract-context.test.ts` T1, `review-page-contracts.test.ts`, `ranking-label-contract.test.ts`, `finding-records.test.ts` T1, `page-kind-brief-fields.test.ts`, `expected-work.test.ts`.
- UI (wave 4) — batch and cadence contract tail, 7 files, 2,498 lines, 75 cases: `content-batch-schemas.test.ts`, `content-batch-negative.test.ts`, `content-batch-contract.test.ts`, `batch-sentinel-instruction.test.ts` (C protected), `batch-admission.test.ts`, `write-satellite-publish-cadence/test/proposal-boundary.test.ts`, `write-satellite-publish-cadence/test/recorded-cadence-chain.test.ts`. The cadence pair joins the batch-contract files because both are boundary-contract families and every content-family neighbor is at budget; sub-floor file count accepted per D1.

File count check: VN1+VN2 = one file (verify-network) + UH 6 + UA 2 + UB 3 + UC 2 + UD 3 + UE 2 + UF 4 + UG 8 + UI 7 = 38. Verified against the design list at writing (python recount, zero missing, zero extra). Line sum: 10,370 + 1,872 + 3,967 + 3,527 + 2,455 + 2,062 + 3,914 + 1,370 + 3,035 + 2,498 = 35,070, matching the design total exactly.

Wave schedule:

| Wave | Units | Content |
|------|-------|---------|
| W1 | VN1, UH, UA | audits + verdicts + plants; UH does both R files first incl. cause fixes |
| W2 | VN2, UB, UC | audits + verdicts + plants |
| W3 | UD, UE, UF | audits + verdicts + plants |
| W4 | UG, UI, O2 | audit finish + objections on UA+UB (O2; needs UA W1, UB W2) |
| W5 | O1, O3, O4 | objections on VN1+VN2 (O1), UC+UD (O3), UE+UF (O4) |
| W6 | O5, O6 | objections on UG+UI (O5), UH (O6) |
| W7 | X1 | T0 then T1 deletions, A7 yield report written and committed |
| W8 | X2 | T2 deletions |
| W9 | F1 | runner verdicts and package.json edits, orphan-fixture sweep, 512 KB rescan, trailer verification, final yield totals, fold of report.md |

Dependencies: O1 needs VN1 (W1) + VN2 (W2); O2 needs UA (W1) + UB (W2); O3 needs UC (W2) + UD (W3); O4 needs UE+UF (W3); O5 needs UG+UI (W4); O6 needs UH (W1). X1 needs O1-O6 complete (any T0/T1 verdict in any unit is challengeable until its mirror lands); X2 needs X1 (the yield report ordering, A7) plus all objections; F1 needs X2. Units inside one wave have disjoint owned paths (verified in the partition — VN1/VN2 are deliberately separated across waves because they share one file; objection units own only table fields, disjoint by mirror), no shared test resource (plants run in per-unit scratch roots; content tests run in `mkdtemp` scratch roots with no fixed ports — no leaf test binds a browser or fixed server port, verified by grep at planning), and no unit consumes another same-wave unit's output.

### Audit unit content (each U, VN)

Owns: its listed files' (or case range's) verdict tables and plant evidence; writes nothing in the worktree except UH's R-file cause fixes (D9). Steps: read files in tier order (R first, then T1, then T2); read every owned case and the product source it exercises; enumerate live cases; check `git log` history rows and `akrogon flaky` rows per file; write the verdict table per D5 with resources annotations; run plants per D7; record everything through `akrogon run-check`. No deletion, no test edits beyond cause fixes, no `package.json`.

### Objection unit content (O1-O6)

Owns: objection/answer fields of its mirror verdict tables. Steps per D8. No worktree edits.

### Executor content (X1, X2)

Owns: deletion/edit execution of all delete verdicts in its tier sets. Steps per D11: re-verify live cases match the verdict inventory; X1 does T0 files first, then T1, commits with script-generated trailers, writes the A7 yield report into `implementation/report.md` and commits it; X2 does all T2 deletes after X1 lands. `git rm` whole-delete files; edit surviving files removing delete-verdict cases; run each edited surviving file green after edit with expect-count comparison.

### Finalization unit F1

Owns: `package.json` owned script lines (D12), orphan-fixture sweep (D13), 512 KB rescan (D14), trailer generation verification (D15), helper orphan record (D17), doc grep (D18), final yield totals and fold of all verdict summaries into `implementation/report.md`.

Restart boundaries (slow-run leaf): verdict tables are durable outside git — a re-run of the pass re-delegates only units without a complete table; objection answers likewise; executor commits are idempotent by re-verification; scratch roots are disposable.

## Done-criterion proofs

All proofs are records of direct command invocations run on the committed leaf head at implement end, each through `akrogon run-check` (sizes: seconds unless noted). Rerun trigger for every proof: any new commit on the leaf touching the leaf areas — rerun on the new head.

### A1 — every case verdicted with reason code and one-line reason

- Model-choice reading recorded per the standing-design line: verdict correctness is the auditing model's choice, proven by nothing mechanical; the reviewing seat reads the tables. The record (the verdict tables) gets function checks only.
- Function proof command: the appendix parser (A1-parser below), recreated under `$TMPDIR` and run as `python3 <parser> <leaf>/implementation/verdicts`. Green condition at implement end: every listed file has a verdict-table section, verdict rows >= inventory cases, no case without a verdict, no verdict row naming a non-inventory case, no duplicate rows, codes in the fixed set, reasons non-blank, catcher/plant/objection/answer fields present where required, protected files carry only KEEP verdicts, all-keep files carry batch-objection/batch-answer. Product failure it catches: silent gaps in audit coverage or forged coverage; a delete verdict smuggled onto a protected file.
- Red-at-planning evidence, all three required shapes recorded against the canonical parser in one run: `check plan-probes-canonical: 0 implementation/check-plan-probes-canonical-1796433310580-790594.log` —
  - absence red: exit 1, `no verdict table section:` for all 38 files today.
  - deliberate-break red: exit 1, a forged table set with one of `chrome-gate.test.ts`'s two inventory cases silently unverdicted fails naming the exact gap (`1 verdict rows < 2 inventory cases`, `inventory cases without verdict: synthetic case 2`).
  - positive control: exit 0, `A1 COMPLETE: all 38 files verdicted`; a complete forged set passes, so the check is not unconditionally red. (Probe directories under `/tmp/sat-content-plan-probe` are deleted after capture; only the logs remain.)
- Condition trace: the criterion's conditions are completeness (every case), valid codes, non-blank reasons — all enumerable states of the record, checked over the real artifact. No retained code path can violate them after the fact (the tables are static artifacts); a count over passing cases is never claimed. The forge probe is the temporary-edit red case for the completeness condition; it was discarded after capture and never committed. Size: seconds.

### A2 — plant records for DUP/CAUGHT and risk-area deletes

- Proof command: the parser validates `| plant:` fields exist on every DUP/CAUGHT delete row and every `| risk:`-marked delete row; the plant logs themselves are read by B (run-check paths cited in the tables). Product failure it catches: a redundancy delete with no demonstrated catcher — the exact failure mode the operator's rule exists against.
- Condition trace: "the planted defect makes the deleted test red and the named catcher red" is proven per plant by the run pair itself; the control-green after revert proves the plant, not drift, caused the red. These are recorded runs, not permanent tests — a violation cannot exist after the evidence is recorded. Size: minutes per plant batch (verify-network pipeline cases are the expensive ones — recorded as wall time in the report). Rerun trigger: none after recording (records), unless a verdict changes in objection.

### A3 — objection + answer per delete and per all-keep batch

- Proof command: parser check that every delete-verdict row carries `objection:`/`answer:` non-blank and every all-keep file section carries `batch-objection:`/`batch-answer:` lines. Function check on the record; the adversarial quality is B's read. Size: seconds.

### A4 — protected files byte-unchanged except recorded A5 cause fixes

- Proof command: `git diff $AKROGON_BASE...HEAD --stat --` over the two protected paths (`batch-sentinel-instruction.test.ts`, `direction-instructions.test.ts`) — output empty or exactly the recorded cause-fix hunks, matched against the report's A5 table; plus `git diff --name-status` over the whole leaf showing no deletion lines for these paths; plus the parser's protected-file KEEP-only check (A1). Green at planning trivially; the implement-end record is the proof. Size: seconds.

### A5 — R files handled first, causes fixed with fail-forced/gone-after

- Proof: records in the report per R file (`chrome-gate`, `phase-close`): the diagnosis (including the already-fixed reading where it applies, D9), the forced-failure run (red) and the post-fix run (green), run-check citations. Mechanical check: parser-style validation that the A5 table has one row per R file with non-blank cause and both run citations (or the merged-fix citation). Whether the fix is the true cause is the model's choice, read by B. The order condition ("handled first") is proven by commit ordering: `git log --format='%ct %h %s' --reverse AKROGON_BASE..HEAD` showing T0 cause-fix/deletion commits preceding T1/T2 deletion commits, plus the wave schedule itself. Size: minutes for the forced runs; recorded as wall time.

### A6 — runner verdicts recorded; orphan fixtures gone; trims output-stable; nothing over 512 KB

- Proof commands: (a) the size scan — at planning green inside `check plan-probes-canonical` (`scan-real exit 0`, `SIZE SCAN CLEAN`), and the deliberate-break scan over a scratch root holding a 600,000-byte blob fails as designed (`scan-break exit 1`), so the scan is not vacuously green. F1 reruns the same scan at implement end; (b) the F1 fixture deletion-run records where deletions happen: `bun test` invocations of every surviving reader file green before and after, plus the `git grep` showing no remaining reader; (c) runner verdict coverage: parser-style check that both D12 lines (`test:satellite-content`, `test:drip-cadence`) have verdict rows in the final table with codes and reasons; (d) trim stability where any trim happens: the reading cases' output and expect counts before/after, recorded as paste pairs. Product failure caught: deleting a fixture a survivor reads (red test surfaces immediately in the deletion run) and silent fixture bloat regrowth (size scan). Size: seconds for the scan, minutes for the deletion runs. Exception path (a file that cannot go under 512 KB): reported to `verify-root-collapse` with its reader named — none expected (D14).

### A7 — yield report after the first batch

- Proof: the yield section exists in `implementation/report.md` with files/cases deleted, kept, fixed for the T0+T1 batch, written after X1's deletion commit and before X2 starts — proven by report content plus commit ordering (`git log` sequence: X1 deletion commit → yield-report commit → X2 deletion commits). Mechanical: report-existence check by read, not script. Size: seconds.

### A8 — one Test-Change line per deleted or modified test file, script-written

- Proof command: `git log --format=%(trailers:key=Test-Change,valueonly,unfold) $AKROGON_BASE..HEAD` output set-compared (one python invocation) against the executor-touched and F1-touched test-classified paths from `git diff --name-status AKROGON_BASE...HEAD`, using akrogon `test-files.ts` semantics. Green condition: exact set equality. This is the identical extraction akrogon's merge gate enforces, so a pass here cannot fail there. The generation-by-script evidence is the python invocation recorded in the report. Size: seconds.

## Model-choice readings recorded under the standing-design line

- Verdict correctness per case (A1 substance): model's choice of the auditing worker; the record is the verdict table; function checks only; what stays unproven: whether each verdict is right — B reads tables, history rows and plant outputs.
- Objection quality (A3 substance): model's choice of the objecting worker; function checks only for presence and non-blankness.
- Cause-fix correctness (A5 substance): the diagnosis is a model judgment; the fail-before/pass-after runs (or the merged-fix citation) are the mechanical evidence.
- Runner verdicts (A6 substance): same reading as case verdicts.
None of these buy any paid call; the leaf has no paid or live run.

## Appendix: A1 parser (canonical text, write to `$TMPDIR` at implement end)

```python
import re, glob, sys, os
leaf = '/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit'
verdict_dir = sys.argv[1] if len(sys.argv) > 1 else leaf + '/implementation/verdicts'
design = open(leaf + '/design.md').read()
listed = []
for line in design.splitlines():
    m = re.match(r'^- `(\.claude/[^`]+)` \((\d+) lines, (\d+) cases\)', line)
    if m: listed.append(m.group(1))
valid_codes = {'DUP','CAUGHT','TEXT','GONE','NOFAIL','KEEP'}
covered = {}
errors = []
for path in sorted(glob.glob(os.path.join(verdict_dir, '*.md'))):
    cur = None
    for ln in open(path):
        m = re.match(r'^## file: (\S+) inventory: (\d+)', ln)
        if m:
            cur = m.group(1)
            covered[cur] = {'inv': int(m.group(2)), 'cases': [], 'rows': [], 'file': path, 'batch_obj': False, 'batch_ans': False}
            continue
        if cur and re.match(r'^- batch-objection: \S', ln): covered[cur]['batch_obj'] = True; continue
        if cur and re.match(r'^- batch-answer: \S', ln): covered[cur]['batch_ans'] = True; continue
        m = re.match(r'^- case: (.+)$', ln)
        if m and cur: covered[cur]['cases'].append(m.group(1).strip()); continue
        m = re.match(r'^- verdict: (.+?) \| code: (\w+) \| reason: (.+?)(\||$)', ln)
        if m and cur:
            row = {'case': m.group(1).strip(), 'code': m.group(2), 'reason': m.group(3).strip(), 'raw': ln}
            covered[cur]['rows'].append(row)
            if row['code'] not in valid_codes: errors.append(cur + ': invalid code ' + row['code'])
            if not row['reason']: errors.append(cur + ': blank reason on ' + row['case'])
            if row['code'] in ('DUP','CAUGHT') and '| catcher:' not in ln: errors.append(cur + ': ' + row['code'] + ' row without catcher: ' + row['case'])
            if row['code'] in ('DUP','CAUGHT') and '| plant:' not in ln: errors.append(cur + ': ' + row['code'] + ' row without plant: ' + row['case'])
            if row['code'] != 'KEEP' and '| risk:' in ln and '| plant:' not in ln: errors.append(cur + ': risk-area delete row without plant: ' + row['case'])
            if row['code'] != 'KEEP' and '| objection:' not in ln: errors.append(cur + ': delete row without objection: ' + row['case'])
            if row['code'] != 'KEEP' and '| answer:' not in ln: errors.append(cur + ': delete row without answer: ' + row['case'])
protected = {f for f in listed if 'batch-sentinel-instruction' in f or 'direction-instructions' in f}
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
    if f in protected:
        bad = [r['case'] for r in c['rows'] if r['code'] != 'KEEP']
        if bad: errors.append(f + ': protected file carries non-KEEP verdict: ' + '; '.join(bad[:3]))
    if len(c['rows']) and all(r['code'] == 'KEEP' for r in c['rows']):
        if not c['batch_obj'] or not c['batch_ans']:
            errors.append(f + ': all-keep batch without batch-objection/batch-answer')
if errors:
    print('A1 INCOMPLETE')
    for e in errors[:25]: print(' ', e)
    sys.exit(1)
print('A1 COMPLETE: all', len(listed), 'files verdicted')
```

## Appendix: size scan (canonical text, write to `$TMPDIR` at implement end)

```python
import os, sys, subprocess
# Usage: size-scan.py <mode> ; mode 'real' scans tracked leaf test-data files,
# mode 'scratch' scans every file under sys.argv[2].
SOURCE_EXTS = ('.ts', '.tsx', '.js', '.mjs', '.cjs')
LIMIT = 524288
oversize = []
if sys.argv[1] == 'real':
    root = os.getcwd()
    dirs = ['.claude/skills/write-satellite-content/test/', '.claude/skills/write-satellite-publish-cadence/test/']
    files = subprocess.run(['git', 'ls-files', '-z'] + dirs, capture_output=True).stdout.decode().split('\0')
    for f in files:
        if not f or f.endswith(SOURCE_EXTS): continue
        p = os.path.join(root, f)
        if os.path.isfile(p) and os.path.getsize(p) > LIMIT:
            oversize.append((f, os.path.getsize(p)))
else:
    for base, _, names in os.walk(sys.argv[2]):
        for n in names:
            p = os.path.join(base, n)
            if os.path.getsize(p) > LIMIT:
                oversize.append((p, os.path.getsize(p)))
if oversize:
    print('OVERSIZE test-data files:')
    for f, s in oversize[:10]: print(' ', f, s)
    sys.exit(1)
print('SIZE SCAN CLEAN')
```

## Notes for review

- N1 — The design's per-file "cases" counts were statically parsed; `verify-network.test.ts` shows 210 in the design against 208 static `test(` titles at planning, and title counts elsewhere may drift because cases registered through loops or helpers hide from static counting. Workers enumerate live cases at audit time; inventory-at-audit-time governs (chain sibling N1 pattern).
- N2 — T1 carries 15 of 38 files including the three biggest: the leaf's first batch (T0+T1) is most of the leaf by lines. The A7 yield report therefore lands after the large majority of deletions, exactly as the brief's "rescued, then often-changed never-red" order intends.
- N3 — `test:satellite-content` also scans three `_shared/libraries` test files (outside this leaf). The runner verdict is still recorded (D12) but the expected outcome is keep-as-written, per wiring 2a and the chain sibling's N3.
- N4 — `verify-network.test.ts` (556 KB) exceeds 512 KB but is test SOURCE, not test data; the fork correction explicitly excludes test source. No exception-list report is owed for it. If the audit deletes enough of its cases, the file shrinks as a side effect; no trim is owed beyond that.
- N5 — The cadence pair shares a unit with batch-contract files (UI): cross-skill mixing inside one audit unit. Accepted because both cadence files are boundary-contract tests and every content-family neighbor is at budget; the alternative is a 2-file micro-unit.
- N6 — No conflict found between brief and design; design adds the ownership/exclusion architecture the brief implies. One recorded tension: the brief says fixtures "no surviving test reads are gone" while the shared-fixture rule assigns folders across leaves — resolved per D13: this leaf deletes only what its own deletions orphan, in its two leaf-local fixture trees, and never touches `writer-handoff-no-layout-key` (cross-read by a product script and another leaf's test).
- N7 — UA (3,967) and UE (3,914) sit at the top of the line budget; the two verify-network halves (~5,000/~5,370) exceed it. Every alternative split either strands an intra-family catcher surface or multiplies sub-floor units; the overage is accepted per unit with the reason recorded, and the objection pass is finer-grained (6 units) to compensate review depth.
- N8 — The design's open question is answered as D1/D2 (batch size and wave split). No other implementation choice required operator input; no credential is needed.
