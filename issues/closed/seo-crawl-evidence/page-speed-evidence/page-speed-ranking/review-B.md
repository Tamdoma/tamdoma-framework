# Review B: page-speed-ranking

Date: 2026-10-14
Phase: check.review
Base: 38ef05f8d24f2aca0efaa7661d8ab31e266b1cba
Reviewed head: 648443e70179557a3ad7ea08c309883989e390fd
Verdict: fix

## Fixes

### F1. Measured non-CWV lab facts have no severity rule

Location: `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md:124`.

Real source: the committed `integrations/tests/fixtures/pagespeed/recorded-run/pagespeed.json`, passed through the ranking script and ingest. The saved `implementation/evidence/ingest-triage-recorded-run/findings.json` contains 54 measured lab-fact findings with no band. For the homepage mobile slot, the finding includes TBT 334.5 ms, FCP 3606.7124957232927 ms, Speed Index 3606.7124957232927 ms, score 0.59 and optimization opportunities. These are measured facts, not unmeasured coverage notes.

Trace: the script deliberately leaves those values unbanded. The three replacement severity rows match poor, needs_improvement, good, or a coverage note with no measured value. None matches the recorded measured lab-fact finding. The same document's Runtime Safety Rule requires an `unclassified-finding` defect marker for unmatched evidence rather than an implicit info downgrade. The saved remediation plan instead lists all 55 unbanded pagespeed findings as info, demonstrating a classification that the new table does not authorize.

Consequence today: ordinary collected Lighthouse results cannot be fully classified by following the triage contract. A conforming audit emits pipeline errors for legitimate lab facts, or an agent invents an undocumented info rule as the saved evidence did.

Contract hit: design Interfaces explicitly says TBT, FCP, Speed Index and score pass through as info facts. C5 requires triage to order pagespeed findings with the rest, and ingest/triage Output Coverage and Runtime Safety rules require classification coverage. Current doc tests only check the three band rows and category presence, so they do not catch this reachable gap.

Required correction: explicitly classify measured non-CWV lab facts without a band as info while keeping the three band mappings and unmeasured coverage behavior. Verify the existing recorded lab-fact finding against the corrected rule and refresh any affected ingest/triage evidence.

## Verification

- Read brief, plan, design, report and ponytail guidance before reviewing all nine changed files. Debate is no, so no positions-B or rebuttal-B exists or is expected. No AREA.md changed. Reviewed the full ingest/triage documents, crawl step, unchanged skill wiring, collector parser and recorded fixture.
- C1-C4 and C6 ranking logic: ran the exact planned `bun test ./.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` on reviewed head after the configured locked setup. Exit 0, 19 pass, 0 fail, 476 assertions. Boundary inclusivity, field/origin/lab labels, unmeasured status preservation and recorded fixture bands pass.
- C5 doc checks: ran the exact planned `bun test ./integrations/tests/seo-spider-subroutines.test.ts`. Exit 0, 18 pass, 0 fail, 108 assertions. This suite misses F1.
- Inspected saved ranked output and confirmed removing only added rules/band/source yields exactly the committed fixture. Saved findings have 108 banded pagespeed findings: 8 poor, 19 needs_improvement, 81 good, all lab. Saved remediation places poor in Errors and needs_improvement in Warnings and reports 81 good facts as info. No lab CWV pass/fail claim appears. There are also 54 measured lab-fact findings and one coverage summary without a band, exposing F1.
- Required printed checks have complete green implementation logs: test_changed `check-test_changed-1791965618679-187604.log`, selftest `check-selftest-1791966353393-1633715.log`, cheap `check-cheap-1791967558873-2853519.log`. The earlier cheap failure was map drift repaired in the reviewed final commit. The final commit changes test selection ownership/map only, does not modify tests/helpers/fixtures or skip planned units. It makes the technical-page-inventory suite always selected. No merge_checks run in this review.
- Documented behavior changes are the ranked artifact, crawl command and triage rules. All owned paths exist. The relevant unchanged SKILL.md wiring still invokes ingest and triage.
- Implementation report's intermediate commit IDs differ from current rebased history. Current code, latest cheap log head and directly rerun planned suites agree with reviewed head. This does not prevent verification.

## Test-Change trailers

Path matching checked against `/home/ivan/Work/infra/akrogon/src/test-files.ts`.

- `4a3c1c73d0bd3436107ec36b4b2d3fa7ba399aef`: `Test-Change: integrations/tests/seo-spider-subroutines.test.ts <leaf plan; pagespeed ranking doc contract>`. Adds planned cases without altering old assertions. Source is the planned ranking contract.
- `0fb40d0a1039ddc52c650511bd49fc27e3078e1d`: `Test-Change: integrations/tests/seo-spider-subroutines.test.ts <corrected expectations: ingest row now reads pagespeed-ranked.json per brief criterion 5 and plan D6; scoped the no-severity assertion to the pagespeed row, which already carried the word in governing text>`. The artifact-name correction is supported by C5. The no-severity assertion was new in this leaf and incorrectly scanned governing text that explicitly prohibits assigning severity. Scoping it to the handler row preserves the intended ingest boundary. Both corrections are justified.

## Nits

None.

## Operator actions

None.

## check.repair — 2026-10-14

Repair head: 4c4d02a4a810673a92f26916c0dc4e3d98113b43. Read both initial reviews: A has no Fixes, B has F1 only.

F1 repaired in its own docs commit `4c4d02a4a`: the existing info row now explicitly covers measured non-CWV lab facts without a band, including TBT, FCP, Speed Index, score, opportunities and run warnings.

Before: info matched only good bands or coverage notes with no measured value. The recorded homepage mobile finding (TBT 334.5 ms, FCP/Speed Index 3606.7124957232927 ms, score 0.59 and opportunities) matched none of those conditions.

After: the same recorded finding matches the explicit measured non-CWV lab-facts condition. All 54 recorded measured lab-fact findings match this condition. The existing poor/error, needs_improvement/warning, good/info and coverage/info rules are preserved. No test expectation or product code changed. This is a document-contract correction with before/after evidence, so no reproduction test was added.

Replayed triage judgment on the unchanged saved findings under the corrected contract and refreshed `implementation/evidence/ingest-triage-recorded-run/remediation-plan.md` to distinguish the 54 measured lab-fact info findings from the one coverage summary. The 108 banded findings retain 8 error, 19 warning and 81 info, all lab-labelled. Ingest and ranking inputs/outputs remain valid and unchanged. No live service run is involved.

Planned proof commands on repair head: `bun test ./.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` exits 0, 19 pass / 0 fail, covering C1-C4 and C6 fixture banding. `bun test ./integrations/tests/seo-spider-subroutines.test.ts` exits 0, 18 pass / 0 fail, covering C5 wiring and mapping. `git diff --check` passes.

Required checks launched through the printed commands. Final results pending.

Handed to A: none. Operator actions: none. Nits: none.

### Resumed check.repair verification — 2026-10-14

HEAD remains `4c4d02a4a810673a92f26916c0dc4e3d98113b43`; worktree is clean. Confirmed the existing F1 docs repair and refreshed evidence. Reran planned commands on this head: rank-pagespeed suite 19 pass / 0 fail, doc-contract suite 18 pass / 0 fail, and `git diff --check` passes. No further repair or test change.

Required configured `verify` command was run exactly, including the locked install and own-modules guard. First run `eac6745c-f7ca-4498-b465-394d4ddc622c` exited 1: browser-owner test “SIGTERM and a normal exit that skipped closeBrowser leave no browser and no runtime dir” received null for the browser user-data-dir at line 475. Hook self-tests were 3754 pass / 0 fail. Log: `implementation/check-verify-1791993262556-2960763.log`.

The leaf diff changes ranking, SEO procedure docs and test-selection maps, with no touched browser-owner or size-fit code and no plausible cause for these failures. Recorded the first run in `compare-verify.json` before the one allowed retry of the same command, args and whole scope. Retry `6a5239a1-90a3-4409-8c6d-b6770251f9c9` exited 1: browser-owner passed, but “size-fit copies live under disjoint os.tmpdir roots removed by cleanup” timed out after 30000ms while running `git init -q` in `size-fit-copy.ts:28`. Hook self-tests were 3753 pass / 1 fail. Log: `implementation/check-verify-1791993720528-4076554.log`. Both leaf runs stopped before core because fast was red.

Required no-change comparison: `akrogon base-run --base 38ef05f8d24f2aca0efaa7661d8ab31e266b1cba -- <same verify command>` completed with exit 0. Run `170a5c1b-b27b-4764-a91e-c365a5926496`; log `implementation/base-170a5c1b-b27b-4764-a91e-c365a5926496.log`. Both named units pass on base. The first browser failure did not recur on retry and the retry timeout is incomplete unit evidence. Neither is known-red. `compare-verify.json` records per-unit outcomes, revisions, material conditions and all three logs. No third leaf run and no merge_checks run.

F1 is repaired, but required verification remains unresolved. Stop this pass as failed rather than claim merge readiness. No product defect beyond F1 is established, no unrelated repair is authorized, no operator-only action or handoff to A remains.

## Solo merge — 2026-10-14, attempt 7d5368a4-b009-4816-89d2-3a70230f28f3

Fetched origin and rebased onto `267fd2bda875c3f16b77ff214a2adf01f902141e`. Prior reviewed base `38ef05f8d24f2aca0efaa7661d8ab31e266b1cba`, prior reviewed head `4c4d02a4a810673a92f26916c0dc4e3d98113b43`, resolved head `579258472315a1c38911f65066ea3a1970020efa`. Refreshed AKROGON_BASE equals the rebase target.

Resolved ingest and its doc-contract test by retaining main's schema-values handler and two-row assertion, and applying this leaf's ranked pagespeed handler and artifact lookup. This preserves both current contracts. No test expectation was corrected beyond replaying the already cited pagespeed-ranked artifact change. Main commit `37aae4944` removed the test:changed selector and both generated selection files. Kept those deletions and dropped the obsolete selection-map-only commit; framework:verify still runs the technical-page-inventory suite. Retired-lessons re-removal printed `none`.

Computed the required `git range-diff 38ef05f8d24f2aca0efaa7661d8ab31e266b1cba..4c4d02a4a810673a92f26916c0dc4e3d98113b43 267fd2bda875c3f16b77ff214a2adf01f902141e..579258472315a1c38911f65066ea3a1970020efa` before checks. Complete output: `merge-range-diff-7d5368a4.txt`. Product, initial tests and F1 repair unchanged. Only the documented integration conflict resolution and obsolete map commit differ.

Configured checks filter: verify is covered by merge_covers, so run the merge_checks verify command once. Results pending.

Merge verification on resolved head `579258472315a1c38911f65066ea3a1970020efa`: exact configured command completed exit 0:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Run `55f91d24-a0ad-4467-bdb2-c4903e6e0a1b`; log `implementation/check-verify-1791997889437-3327831.log`. Full fast and core stages pass, including ranking and ingest doc-contract suites. No comparison exemption, retry or mechanical repair used. Direct conflict-resolution check also passes: `bun test ./integrations/tests/seo-spider-subroutines.test.ts`, 21 pass / 0 fail, and `git diff --check`.

Read all five briefs under seo-crawl-evidence before completion: bound crawl provenance and reuse, structured-data capture, schema-value review flags, resumable speed collection, and speed ranking. All four peer leaves are merged, so this is the epic's final leaf. `merged --check --attempt 7d5368a4-b009-4816-89d2-3a70230f28f3` returned `ok`.
