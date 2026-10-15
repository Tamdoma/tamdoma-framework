# Slot B review

Date: 2026-10-14. Initial blind check.review. Verdict: fix.
Base: `8e93f3da23dfc4a4ff75e731d17156049668ee03`.
Reviewed head: `d3edf92d7fd64bbc251bec555781a249ff9a3395`.

Read brief, locked design, plan, implementation report, live evidence README, rule file, affected crawl/ingest/triage documentation, reference index and integration documentation before judging the implementation. Debate is disabled, so no positions-B/rebuttal-B artifacts are expected. No AREA.md changes or lesson removals occur in this diff. No peer review was read. No code was edited or committed.

## Fixes

### F1. Shared nested subjects lose their values on later references

Location: `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts:176`.
Done-criterion 2 explicitly requires an object naming another subject on the same URL to become a nested entity. This criterion supplies the blocking outcome, independent of production incidence. An acyclic graph with `subject1.address -> subject2` and `subject1.location -> subject2`, where subject2 is a PostalAddress with streetAddress `1 Main St`, returns the full address but `location: "subject2"`. The traversal-wide visited set is never cleared after returning from a child. It confuses a previously expanded sibling reference with a cycle.

Consequence: schema-values.json loses the second property's nested types and values. Subsequent flag processing can likewise miss nested ratings or address evidence depending on predicate order. Fix traversal so shared acyclic subjects expand at every reference while genuine cycles remain bounded. Add a reproduction at the extractor boundary. The existing recorded rebuild test covers only distinct child subjects and does not catch this defect.

Observed CLI/function boundary result on the reviewed head:
```json
{"properties":{"address":{"types":["PostalAddress"],"properties":{"streetAddress":"1 Main St"}},"location":"subject2"}}
```

### F2. Main-entity selection discards incomplete businesses before checking them

Locations: `extract-schema-values.ts:281-297`, `:312`, `:425-430`.
Realistic source: the committed vendor recording contains an RDFa Organization on `http://localhost:18765/rdfa`, name `Proof Org`, telephone `555`, no usable identifier and no address. Running the extractor over those exact CSV bytes with that URL as manifest.site selects the LocalBusiness from other pages instead. The Organization is discarded before the start-page rule executes because identityKey returns null. A crawl can start at this page through the existing pull URL argument.

Consequence: the business on the crawl start page is ignored, its Organization property gaps are not reported, and the wrong main business is used for self-rating and incomplete-entity findings. This violates rule-file main_entity.start_page_first and done-criterion 5. A second boundary probe with a sole named LocalBusiness on the start page, without identifier/address, returns `flags: []`, even though address is explicitly required by the rule file. Identifier is not a required property in that file. Incomplete entities must remain eligible for main selection even when there is insufficient evidence to merge them across pages. Add a reproduction using the recorded RDFa entity and a missing-address business.

Observed recorded-data result:
```json
{"startPage":{"url":"http://localhost:18765/rdfa","entities":[{"types":["Organization"],"properties":{"name":"Proof Org","telephone":"555"},"format":"rdfa","identifier":null}]},"incompleteEntity":{"type":"LocalBusiness","pages":["http://localhost:18765/","http://localhost:18765/about?x=1&y=two"]}}
```

### F3. Required cheap check fails on the regenerated dependency map

Source: the required configured `cheap` command on the reviewed head. Exit 1. Kept log: `implementation/check-cheap-1791964187074-3094448.log`.
The failing stage is `test:changed-reads`, with these diagnostics:

- `.claude/skills/dev-build-astro/test/emdash-kit/.e2e-evidence/`: listed [] but covering leaves include integrations:verify, test:canonical-section-coherence, test:e2e:emdash-kit, test:local-business-coverage.
- `.claude/skills/dev-build-astro/test/emdash-kit/`: listed test:e2e:emdash-kit but inferred leaves omit it.
- `integrations/tests/fixtures/seo-spider/sd-controlled/replay/schema-values.json`: listed [] but covering leaves are [integrations:verify].
- `test:technical-page-inventory`: resolves repoAll and must be marked always in test-changed-ownership.json.

Consequence: the required check is red and the changed-file runner cannot rely on the committed map to select every relevant test. D12 explicitly requires registration/regeneration. The leaf edits test-changed-paths.json, removes test:technical-page-inventory from multiple relevant entries and introduces the replay file omitted by the generated map. This is a plausible direct cause, so the unrelated-red retry/base comparison exception does not apply. Repair the registration and regenerate after all fixture files exist, then run the printed cheap command successfully. Do not treat targeted green runs as a replacement.

## Verification

- Current boundary tests: `bun test ./.claude/skills/test-audit-technical-seo/test/schema-values.test.ts ./integrations/tests/seo-spider-subroutines.test.ts ./integrations/tests/seo-spider-shared.test.ts`: 46 pass, 0 fail, 252 assertions.
- Both committed schema-values.json outputs compare structurally equal to freshly extracted outputs from their controlled/live CSV and manifest inputs. Controlled: 4 pages, self-rating/hours-conflict/incomplete-entity. Live: 27 pages, one incomplete-entity, zero unplaced.
- Rule-file digest is covered by the current passing test. Full/core/extended behavior and current ingest/triage/crawl wiring were inspected, not inferred from wording tests alone.
- Recorded replay adds three schema-review findings without changing old finding values. JSON Unicode escape changes preserve values. Live evidence records one pull, approved profile digest, fixture provenance and remote Test-Path False cleanup results. No further remote mutation or crawl was needed for review.
- F1/F2 probes ran against the exported extractor with temp manifests and CSVs. Temp folders were removed. F2's recorded-data probe copies the vendor CSV unchanged and changes only manifest.site.
- Required cheap command failed as described in F3. Required test_changed first run: completed exit 1, unrelated motion-probe reveal visibility failure. Exact whole-command retry: completed exit 1, motion-probe passed, deployment gate case 07-changed-js-file failed with a 30000ms networkidle timeout. One exact-command base run completed exit 0 with successful setup, but selected no tests. Both unit comparisons are therefore unverified, never known-red. Details and log paths are in comparison-test_changed-B.json. Required selftest first run: 3750 pass / 4 fail plus checkout-guard drift from overlapping fixture writes. Exact command retry after test_changed ended: 3754 pass / 0 fail, exit 0. Comparison-selftest-B.json records the inconsistent first run and green retry. No base run is warranted for a green retry.

## Test-Change trailers

The following are all Test-Change trailers in base..HEAD. The changed-file rule was read from akrogon src/test-files.ts (test/spec/fixture segments and test/spec filename patterns). Existing changes cite the brief outcomes that require them. Run-artifact assertion changes preserve the pagespeed row while adding schema-values. Replay files add schema-review evidence. The run() correction fixes actual ENOENT from tests that never invoked the unit. The live-fixture trailers say criterion 8, while the live outcome is criterion 9 in the current brief. Their source is nevertheless explicit and valid in substance. The regeneration trailer establishes the intended source but does not excuse F3's failing map.

```text
Test-Change: .claude/workflow/scripts/test-changed-paths.json regenerated by bun run test:changed-paths:write to register schema-values.test.ts and extract-schema-values.ts for brief criteria 2 and 3

Test-Change: .claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026-10-14T07-22-34Z-70bdcfe6/manifest.json new live fixture manifest filtered to shipped files for brief criterion 8
Test-Change: .claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026-10-14T07-22-34Z-70bdcfe6/provenance.json new live fixture provenance for brief criterion 8
Test-Change: .claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026-10-14T07-22-34Z-70bdcfe6/raw/contains_structured_data_detailed_report.csv new live bulk export capture for brief criterion 8
Test-Change: .claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026-10-14T07-22-34Z-70bdcfe6/raw/internal_all.csv new live fixture file for brief criterion 8
Test-Change: .claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026-10-14T07-22-34Z-70bdcfe6/raw/structured_data_all.csv new live fixture file for brief criterion 8
Test-Change: .claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026-10-14T07-22-34Z-70bdcfe6/raw/structured_data_error_report.csv new live fixture file for brief criterion 8
Test-Change: .claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026-10-14T07-22-34Z-70bdcfe6/schema-values.json extractor output on the live run for brief criterion 8
Test-Change: .claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/latest.json advances to the new run for brief criterion 8
Test-Change: .claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/PROVENANCE.md records the third run provenance for brief criterion 8

Test-Change: integrations/tests/fixtures/seo-spider/sd-controlled/replay/deliverable/findings.json regenerated by ingest replay with schema-review findings for brief criterion 7
Test-Change: integrations/tests/fixtures/seo-spider/sd-controlled/replay/deliverable/findings-triaged.json regenerated by triage replay for brief criterion 7
Test-Change: integrations/tests/fixtures/seo-spider/sd-controlled/replay/deliverable/remediation-plan.md regenerated listing schema-review warnings for brief criterion 7
Test-Change: integrations/tests/fixtures/seo-spider/sd-controlled/replay/assertions.md extended with schema-review replay assertions for brief criterion 7

Test-Change: integrations/tests/fixtures/seo-spider/sd-controlled/replay/manifest.json files[] gains the bulk-export entry the new fixture file requires for brief criterion 7 replay
Test-Change: integrations/tests/fixtures/seo-spider/sd-controlled/replay/raw/contains_structured_data_detailed_report.csv new fixture file, verbatim copy of the recorded controlled export
Test-Change: integrations/tests/fixtures/seo-spider/sd-controlled/replay/schema-values.json script output on the replay run, recorded for criterion 7 evidence

Test-Change: .claude/skills/test-audit-technical-seo/test/schema-values.test.ts adds the missing run() calls in two hand-written cases, citing real output ENOENT schema-values.json

Test-Change: integrations/tests/seo-spider-subroutines.test.ts added cases naming contains_structured_data_detailed_report, schema-review coverage and the extract step, and replaced the empty Run Artifacts assertion the brief's criterion 8 contradicts
Test-Change: integrations/tests/seo-spider-shared.test.ts added the full-tier Contains Structured Data bulk-export assertions citing brief criterion 1; no existing expectation changed
Test-Change: .claude/skills/test-audit-technical-seo/test/schema-values.test.ts new planned test file per plan T-S1..T-S9
```

## Operator actions

None.

Boundary reproduction inputs, expected outcomes and full actual outputs are saved in `implementation/evidence/review-B-probes.json`.

## V1. Required test_changed verification remains incomplete

No successful configured test_changed result exists for the reviewed head. The first run and single exact retry both completed red on different unrelated browser units. The single allowed base run selected no tests and cannot establish a known-red exemption. This remains a verification blocker under the required-check rule. Obtain a current successful configured test_changed result after the leaf repairs. Do not change unrelated browser code or expectations on the strength of these runs. All first/retry/base logs are kept under implementation/ and both comparison records accompany this verdict.


## 2026-10-14 check.repair — slot B

Prior reviewed head: `d3edf92d7fd64bbc251bec555781a249ff9a3395`.
Repaired head: `75a695edf2b8f6d62635f15c195939aaba4e322c`.

All Fixes in both initial reviews are repaired by B. No locked decision, test expectation, live grant or design change was needed. No items handed to A and no operator actions remain.

- **B-F1 (review-B F1): shared nested subjects.** Reproduction commit `fada5b672`, fix `7c3a2f830`. Each traversal receives its own ancestor set, so sibling references expand independently and genuine ancestor cycles stay bounded. The CLI reproduction covers both shared address/location and an address-to-parent cycle. Before: location is `"subject2"` instead of the PostalAddress object, 1 fail. After: 1 pass. Logs: `implementation/repair-B-shared-red.log`, `implementation/repair-B-shared-green.log`.
- **B-F2 (review-B F2): incomplete main businesses.** Reproduction commit `336e8169e`, fix `e63ab6961`. Businesses without sufficient identifier/name-address evidence get a page-and-entity-local key, remaining eligible without being merged across pages. Exact vendor CSV bytes with the recorded RDFa page as crawl start now select Organization and report its gaps. A named, missing-address LocalBusiness remains eligible and separate from the same incomplete name on another page. Before: wrong LocalBusiness pages for the recorded Organization and no incomplete flag for the missing-address business, 2 fail. After: 2 pass. Logs: `implementation/repair-B-main-red.log`, `implementation/repair-B-main-green.log`.
- **A-F1 (review-A F1): later-page rating values.** Reproduction commit `be8d7c4df`, fix `817f669f1`. Evidence samples a rated occurrence with a rating pair when present, preserving rated-page scope. Before: rating null for an unrated start page and rated about page, 1 fail. After: ratingValue 4.2 and reviewCount 17, 1 pass. Logs: `implementation/repair-B-rating-red.log`, `implementation/repair-B-rating-green.log`.
- **B-F3 (review-B F3): dependency-map check.** Command fix `75a695edf`. `test:technical-page-inventory` resolves repoAll and is now registered always. Regeneration after all fixture files exist corrects the inferred emdash root and removes redundant roots owned by the now-always technical SEO lane. The integration subtree remains owned by integrations:verify. Before: four test:changed-reads diagnostics, exit 1. After `bun run test:changed-paths:write`: `bun run test:changed-reads` prints ok, exit 0. Logs: `implementation/repair-B-map-red.log`, `implementation/repair-B-map-green.log`.

### Current planned proofs

`bun test ./.claude/skills/test-audit-technical-seo/test/schema-values.test.ts ./integrations/tests/seo-spider-subroutines.test.ts ./integrations/tests/seo-spider-shared.test.ts`: 50 pass, 0 fail, 267 assertions. This includes all 46 pre-existing planned tests, which B did not write. Current log: `implementation/repair-B-planned-tests.log`.

Fresh CLI extraction on temporary copies of both committed controlled/live manifest and CSV inputs is structurally equal to each complete committed schema-values.json, including flags. The previously recorded ingest/triage artifacts therefore consume identical inputs and remain valid for criteria 7 and 9. No additional remote crawl, fixture mutation or cleanup is required. Temporary copies were deleted. Log: `implementation/repair-B-recorded-outputs.log`.

The configured checks changed since the initial review: `akrogon config` now prints one `verify` command running framework:verify, including the cheap checks, hooks:selftest and full core stages. The former test_changed/cheap/selftest entries are no longer printed. V1 is addressed through the current required check, not by claiming the prior red test_changed runs passed. Current required verify run: `00e75131-c73d-4b9c-9936-e2457f624c83`, first result exit 1, exact retry exit 0 (details below). No merge_checks command was run.

A's N1–N3 remain deferred at their original evidence bar. B identified no additional reusable Nit in this repair. No lesson removals or documentation behavior changes occur. `git diff --check d3edf92d..HEAD` is clean. Changed old test-path files carry Test-Change trailers citing the review finding and criterion or failing command.

Required verify first run completed exit 1. Cheap, hooks:selftest, planned schema tests and integrations passed. Two unrelated EmDash units timed out: an unnamed hook while cache-response.test.ts was loading, and cold-install.test.ts `EmDash cache and worker responses pass with fixture dependencies initially absent`. Base..HEAD does not touch their code, inputs or helpers. The direct full verifier does not use dependency-map selection. First log and retry intent saved in comparison-verify-repair-B.json before the single exact retry.


### Final verification result

The exact configured verify retry `ad4c459f-b623-4a47-b29a-514ed32afbbc` completed exit 0 on `75a695edf2b8f6d62635f15c195939aaba4e322c`. Kept log: `implementation/check-verify-1791994788269-1267527.log`. The first run log remains `implementation/check-verify-1791993937965-3581006.log`. Both EmDash units pass on retry, so the first check is inconsistent, not known-red, and no base run is warranted. Comparison record: `comparison-verify-repair-B.json`.

All configured checks now have current passing evidence. The full command executes the original planned extractor/integration proofs on the repaired head, including technical-page-inventory (26 pass), shared tier and subroutine tests. Worktree is clean and `git diff --check d3edf92d..HEAD` is clean. No proof inputs changed after these runs. All four Fixes repaired, no Handed to A items, no operator actions. Ready for merge.


### Operator actions — phase transition blocker

**O1. Correct Akrogon's comparison admission for a complete green retry on check.repair → merge, then resume this leaf.** In `/home/ivan/Work/infra/akrogon/src/compare.ts:203`, an inconsistent record is accepted only when the merge-attempt argument is present. This phase transition has no merge-attempt argument, so a current complete green required check cannot advance with its honestly recorded inconsistent first run. The required skill says “A green retry marks the check inconsistent and no base run happens” and “The seat passes each record on its phase move with repeatable --compare <file>”. Relabelling the red-first/green-retry units known-red would be false evidence.

Attempted as local user `ivan`, slot B, worktree `/home/ivan/.akrogon/worktrees/framework/schema-value-flags`:
`akrogon phase schema-value-flags merge --slot B --compare /home/ivan/Work/infra/tamdoma/framework/issues/open/seo-crawl-evidence/structured-data-evidence/schema-value-flags/comparison-verify-repair-B.json`

Observed exit 1: `ComparisonError: Unit (unnamed) beforeEach/afterEach hook timeout after 16059.56ms has verdict unverified; only known-red is admissible`, at compare.ts:204. No phase movement occurred. Owner: operator/Akrogon maintainers. Exact next action: repair comparison admission in the Akrogon repository for this transition, validate it against this complete red-first/green-retry record, then resume schema-value-flags. This gates lifecycle admission, not product correctness. B did not edit Akrogon or falsify the comparison. All doable leaf Fixes are already committed and all required checks have passing evidence. This pass stops failed rather than bypassing the rejected phase transition.

Actual final phase result: `akrogon phase schema-value-flags failed --reason "Correct Akrogon green-retry comparison admission for check.repair to merge, then resume; all leaf fixes and checks pass; see review-B.md O1" --slot B` returned `moved failed`, exit 0. The preceding failed-move attempt with --compare was rejected because --compare is not valid for failed moves. The comparison remains saved in the leaf. Final worktree is clean at `75a695edf2b8f6d62635f15c195939aaba4e322c`.


## 2026-10-14 merge — solo attempt 9e4bfd81-79f1-4405-924d-535d0d7e2fdb

Prior reviewed/repaired head: `75a695edf2b8f6d62635f15c195939aaba4e322c`, old base `8e93f3da23dfc4a4ff75e731d17156049668ee03`. Fetched origin and rebased onto `f3076a06b80f15b1b35376561d96da014ff8aa47`. Resolved head after citation commit: `043e936250d6b4fb03d7a0170eded858552a8be5`.

Conflicts: main's `37aae4944` deletes the entire changed-test selector, ownership/path maps and their cheap aliases because direct framework:verify is the live contract. Retained both map deletions instead of resurrecting retired infrastructure. The map-only repair commit became empty and was dropped. Package conflict retains every main script and adds only the planned extractor/test paths to skills:typecheck (verified by parsing and comparing script keys/values). All extractor behavior, fixtures, documentation, tests and regression fixes survive unchanged. No assertion or fixture expectation was corrected. A trailer-only commit cites the real upstream deletion for the planned map path that disappeared and the removed ownership file.

Full range-diff command: `git range-diff 8e93f3da23dfc4a4ff75e731d17156049668ee03..75a695edf2b8f6d62635f15c195939aaba4e322c f3076a06b80f15b1b35376561d96da014ff8aa47..043e936250d6b4fb03d7a0170eded858552a8be5`. Output saved in `implementation/merge-B-range-diff.txt`. Re-removal helper returned `none`. Refreshed AKROGON_BASE is `f3076a06b80f15b1b35376561d96da014ff8aa47`.

Current authorized merge prompt supersedes the earlier failed lifecycle ending. Prior comparison records are bound to the old head and are not reused. Checks named verify are covered by merge_covers, so only the printed merge_checks.verify runs once on this rebased head. No separate checks or remote live actions are needed.

Merge verification run admitted as `e71adc6b-e7bd-4a75-8818-526aa68214fe` on `043e93625` (full SHA recorded at final result). Completion context read: EPIC.md, structured-data-evidence/ISSUE.md and all five leaf briefs. page-speed-ranking is still in merge, so this leaf alone does not complete the epic. Ordinary diff --check reports only the verbatim controlled vendor CSV CRLF endings. `git -c core.whitespace=cr-at-eol diff --check origin/main..HEAD` is clean. Recorded CSV bytes are preserved as required by design.

Merge_checks.verify completed exit 0 on `043e936250d6b4fb03d7a0170eded858552a8be5` (run `e71adc6b-e7bd-4a75-8818-526aa68214fe`). Exact command argv: `["akrogon", "run-check", "--name", "verify", "--", "sh", "-c", "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c 'bun run framework:verify'"]`. Kept log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/seo-crawl-evidence/structured-data-evidence/schema-value-flags/implementation/check-verify-1791996068115-4099846.log`. Terminal log: `implementation/merge-B-verify-terminal.log`. All fast, hooks, core, integration and schema tests pass. No retry, comparison exemption, advisory failure or mechanical repair was needed. Worktree clean.

`akrogon phase schema-value-flags merged --slot B --check --attempt 9e4bfd81-79f1-4405-924d-535d0d7e2fdb` returned `ok`, exit 0. Completion owner context already read: epic and all five leaf briefs.

Final merge command returned exit 0 with `moved merged` and `deployed 6b835b104260..043e936250d6`. No reuse/rerun line occurred. No `issue complete` or `epic complete` line was printed, so no broadcast is due. Epic still has page-speed-ranking to land.
