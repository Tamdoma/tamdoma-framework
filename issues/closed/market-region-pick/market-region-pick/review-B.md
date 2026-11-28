# Slot B review — market-region-pick

2026-11-24 · Initial review
Base and target: `9948b97f875b17a3cd6a0375dd1ebb3abc973769`
Reviewed head: `6ab8f396e8cb91073e45bee5760cf97fafe1f321`
Verdict: `fix`

## Fixes

- **F1 — Pick a covering region before comparing volume.** The documented `facts/market.yaml` authoring path accepts a bare region alongside an explicit region covering some GBP offices. Using the recorded Buffalo business, lists, groups and N9 answers, the review set Buffalo Niagara to cover the Buffalo and Niagara Falls offices and listed it before bare Western New York. The real facts checker and planner accepted that file, and the rebuilt candidates matched the recording byte for byte. Both saved volumes were null. `keyword-research.ts:793–797` then kept both entries with Buffalo Niagara first, although Western New York covers all three offices. Stdout claimed that none covers every office while listing Western New York as covering every office. `plan-pages.ts` printed bare `pest control` and `ant exterminator` for `/` and `/ants`. The locked #697 decision ranks among covering regions first, and falls back to keeping the whole ranked list only when there are no covering regions. Plan D3's “when the winner covers every office” reverses that decision if its winner is taken from the unrestricted volume rank. Apply coverage first in the phrase builder and have stdout report that same pick. Keep the first-entry IA rule in D7. Add a red-first mixed-coverage proof at the existing CLI boundary, since C1's all-cover and no-cover cases miss this failure. Hits the seed decision, C1, C4 and the upstream data for C6. Evidence: `check review-b-mixed-coverage: 0 implementation/check-review-b-mixed-coverage-1795521751231-1459534.log`. The diagnostic exited 0 because the pipeline completed and its output exposes the defect.

- **F2 — Prove coverage and volume for each region in stdout.** The C4 test at `.claude/hooks/tests/ia-spine.test.ts:1708–1709` checks both region names but only looks for the words `volume` and `cover` anywhere on the line. The summary itself contains “covers every office,” so dropping a candidate's coverage, dropping a candidate's volume, or reporting the wrong value leaves the test green. Check each candidate's coverage and actual volume together on the single line, and check that the reported reason explains the winner. The existing `pickOf` CLI fixture can exercise this with differing coverage and volumes. The criterion is explicit in brief 4 and plan C4. Current test evidence: `check review-b-c4: 0 implementation/check-review-b-c4-1795521754331-1461054.log`.

- **F3 — Record a deliberate break of the picking rule.** Brief 1 and plan C1 require a deliberate break that turns a pick case red. The report points to TE1, but the cited `check-mr-c1-1795521018264-1305109.log` stops on the old plan shape and `homepage.region`. In the hand case the Western New York pick assertion already passed before the homepage assertion failed. The other kept red `check-mr-c1-1795521348606-1342899.log` reaches a failing stdout assertion and a stale plan comparison, neither of which proves the pick fails when the rank is deliberately broken. The last hand case removes saved answer rows and expects `ANSWER_MISSING`, which proves the missing-answer check. Keep a red run where a deliberate break of the pick fails the pick assertion, then the same case green on current code. The same proof can cover F1 if the deliberate break reinstates the old behavior.

- **F4 — Correct the stage 2 fixture update instructions.** A maintainer following the IA spine entry in `docs/reference-index.md` reaches `.claude/hooks/tests/fixtures/ia-spine/README.md:21`, which says the two files were regenerated, and line 41, which still says a `plan-keywords.ts` change requires re-recording a case. This leaf itself changes that script, regenerates `plan.yaml` and `phrases.yaml`, and retains the recorded groups, so following the existing trigger would start an unnecessary model recording. State the regeneration condition at the re-record rule, covering the cheap replay with unchanged model inputs, and identify `candidates.yaml` as the model input. C5 explicitly asks when to regenerate the plan instead of re-recording, and D8 stops the leaf if candidates change. The README input line should also describe the coverage-first rule from F1.

## Verification

- Kept implementation checks read back with `akrogon log`: cheap green for the committed head (`implementation/check-cheap-1795521593323-1397298.log`), full IA spine 184/184 (`implementation/check-ia-spine-full-1795521525501-1360130.log`), full business facts 33/33 (`implementation/check-bfc-full-1795521528600-1378738.log`). No runner, package script, lockfile or check configuration changed.
- Planned proof command: Bun 1.4.5 treats the original `.claude/hooks/tests/…` operand as a filter and misses the file (`implementation/check-mr-c1-1795521015774-1304984.log`). Use `bun test ./.claude/hooks/tests/<same file> -t '<same tag>'`. This restores path handling and preserves every selected test and case. The red and green logs above and below show the named tests were reached. F3 still needs the specific deliberate break.
- Re-ran the named filters on the reviewed head. Each log has exit 0.
  - C1, 2 cases — `implementation/check-review-b-c1-1795521752262-1459535.log`
  - C2, 1 planner case and 4 checker cases — `implementation/check-review-b-c2-1795521752617-1460322.log`, `implementation/check-review-b-c2-check-1795521755956-1462828.log`
  - C3, 1 case — `implementation/check-review-b-c3-1795521753631-1460499.log`
  - C4, 1 case — `implementation/check-review-b-c4-1795521754331-1461054.log`
  - C5, 1 case — `implementation/check-review-b-c5-1795521755329-1461441.log`
  - C6 and `omk-c4`, 2 cases each — `implementation/check-review-b-c6-1795521755781-1462634.log`, `implementation/check-review-b-omk-c4-1795521756398-1459533.log`
- Compared the N9 JSON with the chart file byte for byte. Compared `groups.yaml` and `candidates.yaml` with the base in all three cases, also byte for byte. The Buffalo base-to-head phrases diff leaves `homepage.term` and all pages untouched. The diagnostic and criterion reruns used recorded answers at $0.
- Followed the reference index and read the records, keyword-prep, output, IA cell and fixture contracts. No `AREA.md` changed. The stage 2 README has the inconsistency in F4.

## Test-Change trailers

All paths below are relative to the worktree. Reviewed `origin/main..HEAD` against akrogon's changed-file path rule.

| Commit | Trailer path | Source judgment |
| --- | --- | --- |
| `ca4bd4850c` | `.claude/hooks/tests/ia-spine.test.ts` | Brief 1–6 and D4/D10 justify the added CLI cases and writing saved rows per planned region. Brief 6 supersedes the old `homepage.region` cell expectations. F1 records the mixed-coverage gap. |
| `ca4bd4850c` | `.claude/hooks/tests/business-facts-check.test.ts` | Brief 2 supports the new accept/refuse cases. Existing expectations stayed in place. |
| `6ab8f396e8` | `.claude/hooks/tests/ia-spine.test.ts` | Compared to the planning commit. Parameter typing changed and expectations stayed in place. |
| `6ab8f396e8` | `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/plan.yaml` | The real planner and replay establish the new coverage fields and both candidates under D2/D8. |
| `6ab8f396e8` | `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml` | Brief 3–5 and the real replay support the new serialization and Western New York winner on the original Buffalo record. |
| `6ab8f396e8` | `.claude/hooks/tests/fixtures/ia-spine/phrases/national/run/plan.yaml` | D2/D8 and real replay support dropping the obsolete `refused_regions` field. |
| `6ab8f396e8` | `.claude/hooks/tests/fixtures/ia-spine/phrases/national/run/phrases.yaml` | D5/D8 and real replay support `homepage: {term}` and empty `market_regions`. |
| `6ab8f396e8` | `.claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/run/plan.yaml` | D2/D8 and real replay support dropping the obsolete `refused_regions` field. |
| `6ab8f396e8` | `.claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/run/phrases.yaml` | D5/D8 and real replay support `homepage: {term}` and empty `market_regions`. |
| `6ab8f396e8` | `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-7c3e1b1b3f188988.json` | Brief 5 names the charted N9 recording. The file is byte-identical and the emitted task fingerprint matches. |
| `6ab8f396e8` | `.claude/hooks/tests/fixtures/ia-spine/ia-hand/titles/phrases.yaml` | D5/D8 explicitly name the migrated hand fixture shape and the stage 4 suite reads it. |
| `6ab8f396e8` | `.claude/hooks/tests/fixtures/ia-spine/README.md` | Brief 5 supports documenting regeneration. F4 covers the conflicting instruction left on the same page. |

## 2026-11-24 check.repair

Reviewed head `6ab8f396e8`. Slot B handoff head `564e47644f5ed0b963f7ec108e678df22a244d36`.

- **B F2 (C4 stdout proof), repaired in `023feeae7`.** The existing `[mr-c1][mr-c4]` test through `pickOf` used to check loose tokens anywhere in the line. It now checks the winner, each candidate's coverage and reported volume, and the reason for the result on one line for the null tie, volume winner, and all-partial cases. Brief 4 and D6 require per-candidate data. With Buffalo Niagara's coverage deliberately omitted from the stdout detail, the old test passed (`check repair-b-c4-old-test: 0 implementation/check-repair-b-c4-old-test-1795521919303-1479316.log`) and the revised test failed on that omission (`check repair-b-c4-coverage-break: 1 implementation/check-repair-b-c4-coverage-break-1795521962582-1482259.log`). Restoring the formatter turned the same test green (`check repair-b-c4: 0 implementation/check-repair-b-c4-1795522000388-1488458.log`). The production files stayed at the reviewed revision.
- **B F3 (C1 deliberate break), repaired in the evidence.** In the existing Bun/CLI C1 proof, temporarily substituted alphabetical `byVolume` for stable `byValueDesc` in the phrase writer's region rank. Both C1 tests failed at `market_regions`, receiving Buffalo Niagara in place of Western New York (`check repair-b-c1-final-break: 1 implementation/check-repair-b-c1-final-break-1795521997254-1487239.log`). Restoring stable ranking passed both tests (`check repair-b-c1: 0 implementation/check-repair-b-c1-1795521998562-1487495.log`). This tests the written pick on the hand fixture and Buffalo replay at $0. The old Bun file operand missed the file. The corrected `./.claude/hooks/tests/ia-spine.test.ts` operand keeps the same file and tag and runs the same named cases in both the failing and passing proof. No branch commit was needed for this evidence.
- **B F4 (C5 fixture instructions), repaired in `564e47644`.** The old README said “Re-record a case when any of these change” and listed `plan-keywords.ts`. The updated rule says to regenerate the plan and phrases with the keyword scripts when saved answers cover the tasks and the regenerated candidates match the model input, keeping recorded groups. It also describes the coverage-first pick in the fixture inputs. Sources are brief 5, D8 and the locked #697 decision.

The reruns used the listed plan tags and the corrected Bun file operand. The C1 and C4 logs are above. Other passing logs on the handoff head:

| Proof | Kept log |
| --- | --- |
| C2 planner | `implementation/check-repair-b-c2-1795521998878-1488005.log` |
| C3 shape and Buffalo queries | `implementation/check-repair-b-c3-1795521999755-1488142.log` |
| C5 Buffalo replay and N9 fingerprint | `implementation/check-repair-b-c5-1795522001259-1488765.log` |
| C6 IA cells | `implementation/check-repair-b-c6-1795522001657-1489068.log` |
| `omk-c4` | `implementation/check-repair-b-omk-c4-1795522002051-1489264.log` |

The C2 business-facts checker test and its inputs did not change. Its prior green log is `implementation/check-review-b-c2-check-1795521755956-1462828.log`. No paid calls or operator actions. The worktree was clean before dispatch.

### Handed to A

- **B F1 and A F1/F2 (one product defect and its missing proof).** In `buildPhrases`, pick the highest-ranked full-coverage candidate if one exists. Keep every candidate in rank order only when none covers all offices. Report that same pick in stdout. Commit a red-first mixed-coverage CLI test with the existing `pickOf`/`handRun` code, for example a higher-volume partial candidate and a lower-volume or null full-coverage candidate. The realistic source and existing red behavior are in the mixed-coverage Buffalo diagnostic above. The test and the product change go together because no unchanged test catches this failure. Keep D7's IA first-entry rule and its isolated consumer proof. The hand-input IA case with a partial first entry tests D7 independently from what the corrected writer emits.

## 2026-11-24 check.review after repair

Base: `9948b97f875b17a3cd6a0375dd1ebb3abc973769`. Prior reviewed head: `6ab8f396e8cb91073e45bee5760cf97fafe1f321`. Reviewed repair head: `5351fc6f3f095b03762fc1a6a092e3b45156797e`. Verdict: `ready`.

The base stayed fixed. The range-diff shows the two original commits unchanged and the two B and two A repair commits added.

- **F1, including A F1/F2.** `5351fc6f3f` selects the first covering region from the stable volume rank and keeps the whole rank only when there is no covering region. Stdout gets the winner from the same written pick. The new CLI case in `2bc9c18b88` failed at the mixed-coverage assertion before the product fix (`implementation/check-fix-a-mixed-red-1795522080775-1497084.log`) and passed on the reviewed head (`implementation/check-mr-c1-1795522188429-1508531.log`). Replayed the original B diagnostic at $0. It now writes only Western New York, prints both regions' coverage and null volumes, and prints `pest control western new york` and `ant exterminator western new york` for `/` and `/ants`. The rebuilt candidates matched the recording byte for byte (`check recheck-b-mixed-coverage: 0 implementation/check-recheck-b-mixed-coverage-1795522292346-1535201.log`).
- **F2–F4.** The stdout assertions and the README correction survived the A repair. The C4 run on the reviewed head passed (`implementation/check-mr-c4-1795522194697-1509410.log`). B's deliberate alphabetical break failed the pick assertions, and A's mixed case separately fails when the covering search is absent. The README now describes the coverage rule the code runs and the saved-input conditions for regenerating.
- **Verification.** Read the completed head logs for C1, both C2 paths, C4, C5, C6 and `omk-c4`. C3 runs the same Buffalo test as C1/C5 and also passed under its own tag (`check recheck-b-c3: 0 implementation/check-recheck-b-c3-1795522292879-1535202.log`). Completed leaf receipt `174316c5-5c11-4bd4-857d-c4e832fdaae3` matches the reviewed commit and tree and records `cheap` exit 0 (`implementation/check-cheap-1795522221546-1510796.log`). No runner, fixture input, or configuration changed in the repair diff. No paid calls.
- **Test-Change trailers.** `023feeae7` names `.claude/hooks/tests/ia-spine.test.ts` and cites brief 4/D6 for the per-region stdout expectations. `564e47644` names `.claude/hooks/tests/fixtures/ia-spine/README.md` and cites brief 5/D8 and #697 for its updated instructions. `2bc9c18b88` names `.claude/hooks/tests/ia-spine.test.ts` and cites brief 1 and the mixed-coverage finding. The added case leaves prior expectations in place. All three citations match the changes.

No new findings.
