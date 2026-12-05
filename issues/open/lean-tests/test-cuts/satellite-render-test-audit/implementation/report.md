# satellite-render-test-audit — implement report

## Outcome

- 80 files audited in 15 audit units, 989 live cases inventoried verbatim against live runs (design counted 947; live counts drifted upward in several files because `test.each`/loop generation expands one literal into several live cases — handled per plan N1).
- **100 cases deleted** across 34 files, all partial edits (no whole-file deletions), **889 cases survive**. Codes: CAUGHT 43, TEXT 29, DUP 25, NOFAIL 3.
- **8 orphan fixture files deleted** by F1 (site-nav 5, chrome-copy-e2e 2, no-photos-page.html 1) — orphans pre-dated this leaf, no surviving tracked reader.
- **Zero product code edits. Zero package.json/script edits** (no whole-file deletions made any token removable). Runners `run-fixtures.ts`, `check-photo-relevance-rule.ts`, `record-expectations.ts` verdicted KEEP and are byte-identical at head.
- Leaf commits: `c75d07e6a8` (x1, 12 files), `bd9f54ac23` (x2, 10 files), `1d574bcd69` (x3, 12 files), `eb68892b27` (f1, 8 fixtures). Diff vs base e6e6ec18ec: 42 paths, +9/−1946 lines.

## Process verification

- 15 verdict tables in `<leaf>/implementation/verdicts/`; A1 completeness parser green at implement end (`check impl-a1-completeness-final: 0`) — every inventory case verdicted verbatim, every delete row carries objection+answer, every all-keep file carries batch lines.
- Objection passes O1–O5 challenged every delete row; **one verdict reversed** (O3: favicon-marks shape/accent/letter case — the runner's redraw-compare is shape-invisible because every committed fixture favicon is roundel; reversed to KEEP). Zero other reversals.
- Every CAUGHT/DUP row carries plant evidence (candidate red + catcher red + control green); NOFAIL rows carry the no-failure-class record. A10 risk-scan green: no risk delete without a plant (`check impl-a10-risk-scan: 0`).
- A4 protected byte equality green over the whole leaf diff (all 10 protected files + `renderers/` untouched — `check impl-a4-protected-bytes: 0`).
- A2 sprawl negative proof: every diff path is either a verdict-carrying test file or a deleted orphan fixture (scripted scan: NONE outside inventory).
- A8 trailer verification: 42 test-classified touched paths set-equal 42 Test-Change trailers (F1's `check-f1-trailer-verify` log).
- Requirement 6 tests pass: `framework:verify:cheap` green, `test:audit-satellite-network:unit` green (rerun), `test:render-satellite` green, `test:homepage-design` green. One lane run showed `page-measure.test.ts` nav-chrome case red under parallel load; that file is protected/untouched, passes isolated (`check impl-navchrome-isolated: 0`) and the lane rerun is green — transient resource contention, not caused by this leaf.
- Requirement 7 typecheck green (`check impl-req7-typecheck: 0`).
- Zero new files added to the tree (diff-filter=A empty).

## Requirement failures (unmet proof contract)

- **Requirement 14 (unmet as written)**: audit briefs must carry the no-new-tests clause. The 15 generated audit briefs carried the write-scope clause (verdict-table-only artifact, no test/product edits) but not the explicit "no new permanent test files" sentence. Outcome is vacuously satisfied — zero new test files exist — but the brief-contract requirement is recorded unmet.
- Requirement 13: met in substance — no brief instructs `akrogon verify` except as a forbidden-action mention; no worker ran it.

## Chart-level findings recorded by workers (not fixed here, by design)

1. `run-fixture-network.ts --to-gate` fails on pristine base at GATE_ADVANCE_REFUSED (T2-U7) while the full run is green — pre-existing defect, intake-worthy.
2. Frozen-renderer masking: `pinnedRendererViolations` re-runs live rules from the frozen bundle, making live-library CAUGHT proofs structurally impossible for those rules (T1-U5, verified by O2).
3. Coverage gaps never consumable by any test: planFavicons same-run dedup (T2-U2), paragraph text-role-body class (T2-U4, sweep-only), write-fidelity corruption of review records (T2-U7/O4 judgment call).
4. `check-design-instructions.ts` has no production caller outside the validate-inputs step and its own tests (T1-U1).
5. Chain spines/runner assert zero rendered-output content — output-content coverage rests on the frozen sweep alone (T2-U5).

## Yield summary (from F1's yield-final.md)

| batch | files | inventory | deleted | kept | edited | whole-deleted |
|-------|-------|-----------|---------|------|--------|---------------|
| T1 | 18 | 522 | 45 | 477 | 11 | 0 |
| T2 | 62 | 467 | 55 | 412 | 23 | 0 |
| total | 80 | 989 | 100 | 889 | 34 | 0 |

A5/A9 vacuous (no R files in the design list). A3: no worker-reported mismatch items reached the executors; zero files skipped.


## Implement-end record (final)

- Shared context refresh: leaf rebased from base e6e6ec18ec onto origin/main 4445b4bcc4 cleanly (no conflicts). New base 4445b4bcc47df2290d6b272ee114ac7881db6fc8; committed head `9e0254b1b3caedadc4caca3427b0792da01144d6` (x1 46077f3dcf, x2 3309d4edad, x3 bf8973c526, f1 9e0254b1b3 after rebase).
- Rerun done-criterion proofs on the rebased head: A1 parser `check impl-final-a1: 0`; A4 protected bytes `check impl-final-a4: 0`; typecheck `check impl-final-typecheck: 0`; `test:audit-satellite-network:unit` `check impl-final-unit: 0`; `test:homepage-design` `check impl-final-homedesign: 0`; `framework:verify:cheap` `check impl-final-cheap: 0`; `test:render-satellite` `check impl-final-rendersat: 0`.
- Proof-command correction under the plan.synthesis rule: requirement 6 cites `test:render-satellite-unit` and `test:render-satellite-rest`, which do not exist in package.json at base or head (the only render lane is the directory scan `test:render-satellite`). The two red runs `check impl-final-renderunit: 1` / `impl-final-renderrest: 1` are script-not-found errors of the nonexistent names, not test failures; the existing lane `test:render-satellite` covers the same files and is green. Correction recorded here; plan.md requirement text unchanged (locked design wording), evidence is the green lane run.
- `akrogon verify` on committed head: green — `verify leaf 9e0254b1b3caedadc4caca3427b0792da01144d6: green`, setup `check-setup-1796443318934-3088060.log` exit 0, cheap `check-cheap-1796443354332-3088060.log` exit 0.
- Earlier transient: `page-measure.test.ts` nav-chrome case red once inside the parallel unit lane before the rebase; protected file untouched by the leaf, green isolated (`check impl-navchrome-isolated: 0`) and green in both subsequent full lane runs — resource contention flake, no action.
- All worker worktrees removed; x/f1 side branches remain as local refs (audit-x1/x2/x3/f1) — the leaf branch carries all their commits; deleting the side branches is safe but left for cleanup at merge time.


## check.repair B — 2026-12-05

F1 repaired in 06d736332ecb8b49971e396e0cd1c83347ca608e: restored the original favicon shape/accent/letter/colour case that O3 reversed to KEEP. Before repair the actual diff removed 101 cases and kept 888, so the outcome counts above described the verdicts rather than the executed result. After restoration, actual counts are 100 removed / 889 retained, matching the tables. The file now runs both KEEP cases. No product, runner, fixture or dependency changes.

Proof: the old file stayed green with drawFaviconSvg forced to draw roundel for every shape; the restored case went red under that same break and green without it. See review-B.md's F1 completion entry for all kept logs and scratch cleanup. The restored body equals the original base case, and its Test-Change trailer was generated from the existing KEEP row.

Current committed-head validation: test:render-satellite has 324 pass / 0 fail across 43 files (check repair-b-f1-renderlane: 0 implementation/check-repair-b-f1-renderlane-1796447411816-3341205.log). The unchanged A1 parser, size scan, trailer path-set equality and repair diff check pass (check repair-b-f1-record-proofs: 0 implementation/check-repair-b-f1-record-proofs-1796447397660-3364081.log). Earlier verification remains evidence only for unchanged inputs. No full verify receipt is claimed for this head.

F2–F6 are handed to A because they require redoing recorded audit choices with the cited historical regressions and the design's keep-regressions rule. They remain open, so this pass moves to check.fix rather than merge. A has no additional Fix findings.


## check.fix A — 2026-12-05

Refresh: fetched origin. origin/main is still 4445b4bcc47df2290d6b272ee114ac7881db6fc8, which is the merge-base, so no rebase was needed. Prior reviewed base/head: 4445b4bcc4 / 9e0254b1b3. Handed-off base/head: 4445b4bcc4 / 3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4.

Repair commits (before 06d736332e, after 3b481fb0de):
- 6912fecc82 — F2 (earlier pass of this seat): glyph-regression case restored, t2-u2 row reversed to KEEP. Plant red `check-checkfix-f2-plant-red2-1796450944110-3514499.log`, control green `check-checkfix-f2-control-green-1796450876888-3508860.log`.
- 3b481fb0de — F3–F6: four regression reproductions restored byte-identical to base. Verdict rows in t2-u4 (F3, F5), t1-u5 (F4) and t1-u3 (F6) were reversed to KEEP with a `check.fix reversal` note naming the source commit. Test-Change trailers were generated by script from the KEEP rows.

| Fix | case | source commit | red under its regression (existing plant, identical case text) | green restored |
|-----|------|---------------|------|------|
| F3 | render-page: tight list items emit no <p> | ce0e1b6550 / 7e34eae02f | check-plant-t2u4-p1-candidate-red-1796430426118-3999679.log | check-checkfix-f3-restored-green2-1796453158530-3622353.log (6 pass) |
| F4 | check-site-design: comment before sticky header | 4a4f459f88 (#552) | check-t1u5-p6-pinning-candidate-1796426377853-3482221.log | check-checkfix-f4-restored-green2-1796453180675-3622465.log (55 pass) |
| F5 | fixture-ctx: item text continues past provider name | 2d22abedff | check-plant-t2u4-b1-candidate-red-1796430587981-4020567.log | check-checkfix-f5-restored-green2-1796453180936-3629796.log (3 pass) |
| F6 | text-gate: read-only peer pre-rule CSS | ca640f7cae | check-plant-t1u3-css-candidate-red-1796423690873-3078233.log | check-checkfix-f6-restored-green2-1796453187927-3630144.log (13 pass) |

The first restored-green runs (`check-checkfix-f*-restored-green-*`, exit 1) were bun filter misses because the path had no `./` prefix. No test ran in them, so they are not evidence.

A3 for the newly all-keep check-site-design.test.ts: a second agent's batch objection (chrome-missing-nav case at 429 vs the 741 block) and A's answer (KEEP sustained, because the 741 block stays green through other violations when the nav rule is dropped) are recorded in t1-u5.md.

Corrected totals: 95 cases deleted, 894 kept (was 100/889). check-site-design.test.ts and fixture-ctx.test.ts now match base, so the leaf diff is 40 paths: 32 test files plus 8 fixtures.

Proofs on 3b481fb0de:
- A1 parser `check checkfix-a1-parser2: 0` (the first run, `checkfix-a1-parser: 1`, flagged the missing batch lines before they were added).
- `test:render-satellite` `check checkfix-rendersat: 0`, with 328 pass / 0 fail across 43 files (~47s).
- `test:homepage-design` `check checkfix-homedesign: 0`, with 284 pass / 0 fail across 17 files (~46s).
- Trailer path-set `check checkfix-trailer-paths: 2`. Every changed path has a trailer (comm output empty). The exit 2 comes from `git diff --check` flagging a trailing blank line at body-h1.test.ts:45, left by the x2 commit. It is cosmetic, outside these Fixes, and not touched.
- `akrogon verify`: `verify leaf 3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4: green` (setup check-setup-1796453344516-3711806.log, cheap check-cheap-1796453383639-3711806.log, 42s).
- Unchanged inputs: protected files, runners, fixtures and the unit lane are untouched by these repairs, so earlier green proofs stand.

No product change, no paid or live operation, no operator action.
