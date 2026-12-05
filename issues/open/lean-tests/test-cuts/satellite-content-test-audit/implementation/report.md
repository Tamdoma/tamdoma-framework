# Implementation report: satellite-content-test-audit

## Refreshes

- 2026-12-05 (resumed pass after a lost A session): prior base ccd69959f17c25194411d31356cafd09923beb47, new base 4445b4bcc47df2290d6b272ee114ac7881db6fc8; prior head 3bf85fb017dcd472fa0cf81415d9f756791540e2, new head 900f89b48a3950f2c28d9615a5d6a5a4f547be9d. `git diff --stat` of the two leaf test trees between the bases is empty, so audit tables written on 3bf85fb017 stay valid.

## Resume state

- Found complete at resume: verdict tables vn1, vn2, ua, ub, uc, ue, uf, uh; UH A5 cause-fix commits (chrome-gate, phase-close timeouts).
- Found incomplete: ud.md (inventory and baselines only, no verdict rows). Missing: ug.md, ui.md, all objection fields, executors, F1.

## A5 — R files (UH, handled first)

| File | Cause | Forced-cause red | Fixed green (same forced deadline) | Normal green | Commit (after refresh) |
|---|---|---|---|---|---|
| chrome-gate.test.ts | Bun 5 s default deadline expires on subprocess-spawning cases under verify-lane load; no assertion ever failed (rows traced in uh.md) | implementation/check-uh-chrome-gate-cause-red-1796435433113-1085127.log | implementation/check-uh-chrome-gate-fixed-green-1796435456577-1094380.log (18 pass) | implementation/check-uh-rfiles-normal-green-1796435474370-1099192.log (23 pass, both files) | 8502e707b8 (was ffb17aff84 before refresh) |
| phase-close.test.ts | same mechanism (hook/advance spawns per close) | implementation/check-uh-phase-close-cause-red-1796435429648-1085129.log | implementation/check-uh-phase-close-fixed-green-1796435459515-1096689.log (5 pass) | same log | 900f89b48a (was e69f859a1e) |

## Out-of-scope product findings (not acted on; this leaf edits no product source outside A5)

- O3 (ud.md): `content-weaver-contract.ts` exports for cross_links halt, body-link refusal policy modes and per-axis drift have no caller outside the module and its test, while `write-satellite-content/SKILL.md` (lines 30-32, 128, Refusal Policy table) and `kit/quickref.md` (22-30, 51-53) describe them as live behavior. Their test cases were kept (reversed from GONE). The docs/code mismatch is a product question for a later chart.

## Objection pass (A3) and A rulings

- O1 (vn1+vn2): 8 delete rows challenged, 3 reversed. O2 (ua+ub): 45 challenged, 4 reversed. O3 (uc+ud): 39 challenged, 11 reversed. O4 (ue+uf): 29 challenged, 3 reversed. O5 (ug+ui): 51 challenged, 1 reversed. O6 (uh): 8 challenged, 0 reversed. Batch lines on every all-keep file.
- A ruling after O5 (2026-12-05): two TEXT concurrences reversed to KEEP. `content-batch-negative.test.ts` "lane scripts contain no network or API-key references" is an objective security bound. `page-kind-brief-fields.test.ts` "(a) every editorial_identity.<x> and supplied_facts.<x> named in subroutines is a schema property" is an objective reference check over parsed JSON. Both are the yes/no class that signposts 4a and the eleventh-message correction keep. The gate-binding TEXT rows (`chrome-gate` and `direction-gate` verification-gates.json pins) stay deleted as the auditors' model choice: they pin config values, not an exists/does-not-exist fact, and O6 recorded the lost coverage.
- A normalized O3's reversed rows from `code: KEEP (was X)` to `code: KEEP | reason: (was X) ...` so the parser reads them. No verdict content changed.
- Parser (plan appendix A1, run from $TMPDIR copy): `A1 COMPLETE: all 38 files verdicted`.
- Totals after objections: 995 verdict rows, 839 KEEP, 156 delete (54 DUP, 36 CAUGHT, 44 TEXT, 19 GONE, 3 NOFAIL). No whole-file delete.

## A7 — yield after first batch (T0+T1)

Executor X1 on worktree satellite-content-test-audit-u7, base 900f89b48a. Commits: 57cf4918b3 (T0: chrome-gate, phase-close), then bf2b8f77a3 (T1: 14 files). No whole-file delete. `chrome-label-context.test.ts` has no delete verdict (3 KEEP) and is untouched.

Re-verification before deleting: every T0/T1 inventory matched the live junit enumeration case for case (730 live cases, 0 stale rows). All 64 DUP/CAUGHT catchers exist live and carry KEEP. Reversed rows (`code: KEEP | reason: (was X)`) stayed.

| File | Deleted | Kept | Tests before -> after | Expects before -> after | Removed cases' expects | Exact drop |
|---|---|---|---|---|---|---|
| chrome-gate | 1 | 17 | 18 -> 17 | 57 -> 47 | 10 | yes |
| phase-close | 1 | 4 | 5 -> 4 | 30 -> 27 | 3 | yes |
| verify-network | 5 | 207 | 212 -> 207 | 2013 -> 2003 | 10 | yes |
| prepare-briefs | 6 | 61 | 67 -> 61 | 2013 -> 1961 | 52 | yes |
| predeploy-dilutor-swap | 6 | 45 | 51 -> 45 | 492 -> 429 | 63 | yes |
| content-weaver-contract | 18 | 80 | 98 -> 80 | 0 -> 0 | 0 | yes |
| assemble-page | 25 | 110 | 135 -> 110 | 469 -> 397 | 72 | yes |
| finalize-network | 3 | 20 | 23 -> 20 | 212 -> 195 | 17 | yes |
| finding-records | 4 | 9 | 13 -> 9 | 157 -> 83 | 74 | yes |
| writer-contract-context | 6 | 19 | 25 -> 19 | 328 -> 156 | 172 | yes |
| readable-outbound-links-e2e | 6 | 5 | 11 -> 5 | 82 -> 57 | 25 | yes |
| cross-site-copy-rule | 12 | 2 | 14 -> 2 | 67 -> 13 | 54 | yes |
| rebalance-dilutors | 4 | 21 | 25 -> 21 | 194 -> 139 | 55 | yes |
| recorded-fit-pages | 1 | 8 | 9 -> 8 | 173 -> 171 | 2 | yes |
| home-display | 3 | 16 | 19 -> 16 | 42 -> 37 | 5 | yes |
| display-copy-rule-context | 1 | 4 | 5 -> 4 | 16 -> 13 | 3 | yes |
| chrome-label-context | 0 | 3 | untouched | untouched | 0 | n/a |
| **T0+T1 total** | **102** | **631** | 733 -> 631 | 6345 -> 5728 | 617 | yes |

- Deleted by code (T0+T1): 34 DUP, 30 CAUGHT, 31 TEXT, 5 GONE, 2 NOFAIL. That is 102 of the leaf's 156 delete verdicts; the other 54 are T2 rows left for X2. Per file: chrome-gate 1 TEXT; phase-close 1 DUP; verify-network 2 DUP + 3 TEXT; prepare-briefs 6 DUP; predeploy-dilutor-swap 5 DUP + 1 TEXT; content-weaver-contract 9 DUP + 4 TEXT + 4 GONE + 1 NOFAIL; assemble-page 4 DUP + 21 CAUGHT; finalize-network 2 CAUGHT + 1 TEXT; finding-records 2 TEXT + 1 GONE + 1 NOFAIL; writer-contract-context 6 TEXT; readable-outbound-links-e2e 6 CAUGHT; cross-site-copy-rule 12 TEXT; rebalance-dilutors 3 DUP + 1 CAUGHT; recorded-fit-pages 1 DUP; home-display 3 DUP; display-copy-rule-context 1 TEXT.
- Fixed: the two T0 R files' A5 cause fixes (per-case timeout 30000, commits 8502e707b8, 900f89b48a, see A5 above). X1 fixed nothing else.
- Lines: 1565 deleted, 9 inserted (finalize-network criterion 9 table, its dead ternary and two comments).
- content-weaver-contract uses node:assert, so its expect count is 0 before and after; its drop is proven by case count (98 -> 80) and per-case enumeration.
- Kept cases' per-case expect counts are unchanged in every file (junit before/after compare).
- Parametrized edits: assemble-page earned-rank table keeps "run excludes the client rank" only, windowed table keeps "window prints past ranking.order" only, F3.1 three-kind loop describe removed whole; finalize-network criterion 9 drops the `empty` mode; content-weaver-contract excerpt loop drops "Restylane, Juvederm".
- Now-dead local code removed in the same edit (tsc `--noUnusedLocals` set before vs after: no new entry): content-weaver-contract `fixtureBodyForKind` + 4 imports; cross-site-copy-rule `QUICKREF`, `VERIFY_PHASE`, `REPAIR_PARAGRAPHS`, `WRITER_RULE_BULLETS`, `PAGE_KINDS`, finding-records import, 2 emptied describes; display-copy-rule-context `DISPLAY_COPY`, `REPAIR_DISPLAY`, `homeDisplay` import; predeploy-dilutor-swap 2 imports; prepare-briefs `TOPIC_FACT`, `writeTopicFacts`, emptied `topic-facts prep` describe; verify-network `GATE_REPAIRS`; writer-contract-context `SHARED`, `KIT`, `TARGETED`, `TOPIC_HUB`, 2 fs imports, emptied retired-wording describe; chrome-gate `GATES_FILE`.
- Evidence logs: before `check-x1-before-<file>-*.log`; after `check-x1-after-chrome-gate-*`, `check-x1-after-phase-close-*`, `check-x1-final-<file>-*` for the 14 T1 files (all exit 0).
- Trailers (A8/D15): one `python3 x1-trailers.py` invocation (copy at implementation/x1-trailers.py) read the verdict tables and wrote both commits' `Test-Change` lines. `git log --format=%(trailers:key=Test-Change,valueonly,unfold) 900f89b48a..HEAD` path set equals `git diff --name-only 900f89b48a..HEAD` (16 = 16).

## X2 — T2 deletions

Executor X2 on worktree satellite-content-test-audit-u7, base 6af3267111. One commit: 0c9ed5a2da (14 files). No whole-file delete. The other 7 T2 files have no delete verdict and are untouched: batch-admission 11, batch-sentinel-instruction 2 (protected), dedupe-chrome 11, dilutor-opener-select 10, direction-instructions 36 (protected), expected-work 7, prepare-briefs-live-plan 2 (79 kept).

Re-verification before deleting: every inventory of the 14 edited files matched the live junit enumeration case for case (183 live cases, 0 stale rows). All 27 cited DUP/CAUGHT catchers exist live, carry KEEP, and none is among X1's or X2's deletions (verify-network catchers checked against vn1/vn2 KEEP rows and the live source).

| File | Deleted | Kept | Tests before -> after | Expects before -> after | Removed cases' expects | Exact drop |
|---|---|---|---|---|---|---|
| category-total-credit | 3 | 16 | 19 -> 16 | 64 -> 59 | 5 | yes |
| contact-no-reply | 2 | 2 | 4 -> 2 | 19 -> 17 | 2 | yes |
| content-batch-contract | 2 | 3 | 5 -> 3 | 7 -> 5 | 2 | yes |
| content-batch-negative | 2 | 3 | 5 -> 3 | 30 -> 19 | 11 | yes |
| content-batch-schemas | 3 | 21 | 24 -> 21 | 215 -> 209 | 6 | yes |
| direction-gate | 2 | 13 | 15 -> 13 | 81 -> 70 | 11 | yes |
| no-test-respawn | 6 | 1 | 7 -> 1 | 7 -> 1 | 6 | yes |
| page-kind-brief-fields | 2 | 2 | 4 -> 2 | 14 -> 10 | 4 | yes |
| proposal-boundary | 8 | 27 | 35 -> 27 | 196 -> 171 | 25 | yes |
| ranking-label-contract | 16 | 20 | 36 -> 20 | 54 -> 36 | 18 | yes |
| recorded-cadence-chain | 1 | 1 | 2 -> 1 | 18 -> 16 | 2 | yes |
| review-page-contracts | 2 | 9 | 11 -> 9 | 99 -> 86 | 13 | yes |
| update-units | 4 | 10 | 14 -> 10 | 26 -> 17 | 9 | yes |
| writer-handoff-no-layout-key | 1 | 1 | 2 -> 1 | 7 -> 5 | 2 | yes |
| **T2 edited total** | **54** | **129** | 183 -> 129 | 837 -> 721 | 116 | yes |
| T2 untouched (7 files) | 0 | 79 | untouched | untouched | 0 | n/a |

- Deleted by code (T2): 20 DUP, 6 CAUGHT, 13 TEXT, 14 GONE, 1 NOFAIL. With X1's 102 this executes all 156 delete verdicts of the leaf (54 DUP, 36 CAUGHT, 44 TEXT, 19 GONE, 3 NOFAIL). T2 kept: 208 of 262.
- Leaf totals after X1+X2: 156 deleted, 839 kept.
- Lines: 485 deleted, 3 inserted (writer-handoff-no-layout-key import collapsed to one line, no-test-respawn header comment).
- Kept cases' per-case expect counts are unchanged in every file (junit before/after compare).
- Parametrized edits: no-test-respawn criterion-3 CASES loop describe removed whole; ranking-label-contract methodology describe keeps only the byte-equal case.
- Now-dead local code removed in the same edit (tsc `--noUnusedLocals`: no new entry; the two pre-existing hits `content-batch-negative` sha256hex and `proposal-boundary` CONTROL_KEYS were unused before X2 and are left): writer-handoff-no-layout-key `REQUIRED_KEYS` + `resolveReceivingManifest` import; direction-gate `GATES_FILE`; page-kind-brief-fields `BATCH_SKILL`, `RETIRED_LITERALS`, `allFiles`; ranking-label-contract `storedLabel`, `labelLess`, `customDerived`; update-units `GROUPED_IDEA` and its comment; no-test-respawn header comment trimmed to the kept guard.
- Possible orphan fixtures for F1 (not touched): review-page-contracts deleted cases read `fixtures/bodies/review/{sourced-credential,two-geo-review,two-geo-topn,two-geo-comparison,unsourced-number,topn-missing-methodology,comparison-missing-methodology}.body.md`.
- Evidence logs: before `check-x2-before-<file>-*.log`, after `check-x2-after-<file>-*.log` (all exit 0).
- Trailers (A8/D15): one `python3 implementation/x2-trailers.py` invocation (x1-trailers.py with the T2 file set and the X2 label) wrote the commit's 14 `Test-Change` lines. `git log -1 --format=%(trailers:key=Test-Change,valueonly,unfold)` path set equals `git diff --name-only HEAD~1 HEAD` (14 = 14).

## F1 — finalization

Executor F1 on worktree satellite-content-test-audit-u7, base 971aa84d97. One commit: b8c5add0b7 (7 fixture deletions).

- Runner verdicts (A6, D12): `implementation/verdicts/runners.md`. `test:satellite-content` KEEP (sole runner of the content folder, also runs three `_shared/libraries` tests). `test:drip-cadence` KEEP (runners only partly overlap the kept cadence cases; `run-fixture.ts` alone proves crash-rerun recovery). Greps: no tracked test names either line, no `meta.json`/`evidence.json`/`PROVENANCE.md` names either runner. package.json unchanged.
- Helper orphans (D17): none. `direction-fixture.ts` (12 importers incl. 4 outside the leaf), `live-plan-run.ts` (assemble-page, contact-no-reply, prepare-briefs-live-plan), `page-brief-baseline-fixture.ts` (prepare-briefs), `run-in-process.ts` (17 importers) all keep surviving importers. `run-fixture.ts` and `run-real-inputs.ts` stay with their kept line.
- Orphan fixtures (D13): 7 deleted, all under `write-satellite-content/test/fixtures/bodies/review/`: `sourced-credential`, `two-geo-review`, `two-geo-topn`, `two-geo-comparison`, `unsourced-number` (read only by X2's deleted DUP case "raw Source: URL lines produce no raw-url finding") and `topn-missing-methodology`, `comparison-missing-methodology` (read only by X2's deleted GONE case "topn_list and comparison produce no methodology-note finding"). `unknown-proper-noun.body.md` stays (kept case reads it). Method: every fixture path or name in the removed lines of `git diff 4445b4bcc4 HEAD` checked against surviving readers. Other candidates (`page-kind-anatomies.example.json`, `id-bearing-manifests/`, top-level `bodies/*.body.md`, `readable-outbound-links/`, `category-total-credit/`, baselines, drip fixture) keep their readers. `writer-handoff-no-layout-key/` untouched. Fresh `git grep` at HEAD: no reader outside `issues/` history records. Deletion run over the folder readers (review-page-contracts, assemble-page): 119 pass / 483 expects before (`check-f1-fixture-1-before-1796455989657-758140.log`) and after (`check-f1-fixture-1-after-1796456004701-772953.log`).
- 512 KB scan (D14): `SIZE SCAN CLEAN` (`check-f1-size-scan-1796456026367-796208.log`, exit 0); break scan over a 600,000-byte blob exits 1 (`check-f1-size-scan-break-1796456026504-796336.log`). No trim done.
- Trailers (A8, D15): `python3 trailer-check.py` (one invocation, copy at implementation/trailer-check.py) compares `git log --format=%(trailers:key=Test-Change,valueonly,unfold) 4445b4bcc4..HEAD` with test-classified paths (akrogon `test-files.ts` rules) of `git diff --name-status 4445b4bcc4...HEAD`: 37 = 37, EQUAL (`check-f1-trailers-1796456035883-798099.log`). F1's 7 trailers were written by one `python3 f1-trailers.py` run reading ug.md (copy at implementation/f1-trailers.py).
- Docs (D18): grep of `write-satellite-content` (SKILL.md, kit/) and `write-satellite-publish-cadence` docs for any deleted path: no match. No doc commit.

### Final yield (whole leaf)

| Unit | Files | Rows | KEEP | Deleted | Codes |
|---|---|---|---|---|---|
| UA | 2 | 69 | 63 | 6 | DUP 6 |
| UB | 3 | 156 | 121 | 35 | DUP 4, CAUGHT 25, TEXT 6 |
| UC | 2 | 34 | 25 | 9 | CAUGHT 8, TEXT 1 |
| UD | 3 | 111 | 92 | 19 | DUP 9, TEXT 5, GONE 4, NOFAIL 1 |
| UE | 2 | 76 | 66 | 10 | DUP 8, CAUGHT 1, TEXT 1 |
| UF | 4 | 52 | 36 | 16 | DUP 4, TEXT 12 |
| UG | 8 | 147 | 115 | 32 | DUP 5, TEXT 11, GONE 15, NOFAIL 1 |
| UH | 6 | 54 | 46 | 8 | DUP 4, TEXT 4 |
| UI | 7 | 84 | 68 | 16 | DUP 12, CAUGHT 2, TEXT 1, NOFAIL 1 |
| VN1 | 1 | 117 | 114 | 3 | DUP 1, TEXT 2 |
| VN2 | 1 | 95 | 93 | 2 | DUP 1, TEXT 1 |
| **Total** | **39 (38 distinct)** | **995** | **839** | **156** | DUP 54, CAUGHT 36, TEXT 44, GONE 19, NOFAIL 3 |

verify-network.test.ts is split across VN1 and VN2, so the 39 file sections cover 38 distinct test files.

- Cases: 156 deleted, 839 kept. Test files: 0 deleted, 30 edited (X1 16, X2 14), 7 untouched with no delete verdict plus `chrome-label-context`. Fixture files: 7 deleted (F1). Fixed: 2 (A5 cause fixes, chrome-gate and phase-close per-case timeouts).
- Runners: 2 KEEP, 0 cut. Helpers orphaned: 0.

## Refresh before verify

- 2026-12-05: prior base 4445b4bcc47df2290d6b272ee114ac7881db6fc8, new base 3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4; prior head c1648c97e4891c7a0d9119e0a7cebb678b9b98a5, new head 48957c50479e6d216f9b6d66d455374e483e42f2. Main did not touch either leaf test tree or `package.json` between the bases (`git diff --stat` empty). Commit ids after this refresh differ from those cited in earlier sections; subjects are unchanged.

## Done-criterion proofs (committed head 48957c5047, base 3b481fb0de)

| Criterion | Command | Result | Log |
|---|---|---|---|
| A1 | `python3 $TMPDIR/sca/a1.py` (plan appendix parser, `errors[:25]` cap lifted) | `A1 COMPLETE: all 38 files verdicted` | implementation/check-final-a1-parser-1796456101602-808843.log (tables unchanged since; tables are not in git) |
| A2 | parser plant/catcher field checks (in A1) plus per-row plant logs `check-plant-*`, `check-obj-*` | complete; plant logs read by objection seats, several re-planted fresh (O1-O6) | rows in verdicts/*.md |
| A3 | parser objection/answer and batch-line checks (in A1) | complete; 180 delete rows challenged, 22 reversed by objection seats, 2 by A | see Objection pass section |
| A4 | `git diff --stat 3b481fb0de...HEAD -- <two protected paths>` | empty output | implementation/check-final2-a4-protected-1796456113636-810081.log |
| A5 | forced-cause red, fixed green, normal green per R file | see A5 table; O6 judged the fix matches the recorded cause | A5 section |
| A6 | runner verdicts (verdicts/runners.md, both KEEP); fixture reader runs before/after 119 pass 483 expects; `python3 size.py real` | `SIZE SCAN CLEAN` on head | implementation/check-final-a6-size-1796456101829-809018.log, check-f1-fixture-1-{before,after}-*.log, check-f1-size-scan-break-*.log (exit 1 on 600 KB blob) |
| A7 | X1 commits, then the A7 yield section in this report, then X2 commit | order holds: X1 commits (ct 1796455418) precede the A7 section and the X2 commit (ct 1796455734) | A7 section |
| A8 | `python3 $TMPDIR/sca/a8.py 3b481fb0de` (trailer set vs test-classified changed paths) | `trailers 37 test paths 37 missing [] extra []`; trailers written by x1-trailers.py, x2-trailers.py, f1-trailers.py | implementation/check-final2-a8-trailers-1796456113531-810006.log |
| edited files | `bun test --isolate` over the 30 edited test files | 757 pass, 0 fail, 6449 expects | implementation/check-final2-edited-tests-1796456151736-810161.log |
| checks | `akrogon verify` | setup 0, cheap 0, `verify leaf 48957c5047: green` (42 s wall) | implementation/check-cheap-1796456195167-819752.log |

## Changed files (leaf diff vs 3b481fb0de)

- 30 test files under `.claude/skills/write-satellite-content/test/` and `.claude/skills/write-satellite-publish-cadence/test/`: delete-verdict cases removed (156 cases), plus local code only those cases used. chrome-gate and phase-close also carry the A5 per-case 30 s timeouts.
- 7 fixture bodies deleted under `write-satellite-content/test/fixtures/bodies/review/`, orphaned by the review-page-contracts deletions.
- No product source, `package.json`, protected file or doc changed.

## Known limitations

- A5 fixed-green runs at a forced 400 ms deadline prove the per-case timeout overrides the runner default; that 30 s is enough under real load rests on measured headroom (cases run 0.4-1 s unloaded, rescues expired at 5.0-5.2 s).
- Several auditor plant logs hold only tail output without the planted diff; objection seats re-planted fresh where a verdict depended on it.
- O4's plant runs end in a grep, so their run-check exit is 0; the fail lines inside each log are the evidence.
- Lost coverage recorded by objection seats and accepted as model choice: the verification-gates.json prep-route bindings for the chrome and direction gates (TEXT deletes).
- `readable-outbound-links/geo.json` has no named reader at base or head; it predates this leaf and was left.
- Out-of-scope product finding (O3) recorded above: documented content-weaver behaviors with no caller.

## Unverified criteria

None.
