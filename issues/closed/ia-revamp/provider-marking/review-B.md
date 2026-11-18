# Review B: provider-marking

Date: 2026-11-16. Phase: check.review, initial blind review.
Base: `d35f2003ad4eb663ebe787ae73ada591b268eaa6`.
Reviewed head: `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`.
Reviewed tree: `9fc8f102f7d120900855b79b3f19321860e1154b`.
Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and decisions

Read the leaf brief, design, full plan and implementation report, the inherited keyword-intent-geo architecture, reference index, live keyword skill and grouping instructions, fixture README, changed code and recording artifacts. No peer review was read or requested.

- D1 PM1 is implemented in grouping text and its plumbing example. T1–T4, business-record provider vocabulary, best-first lists, unmarked terms retaining membership, empty provider maps and script-added city/pinned terms match the locked design. No settings word list or membership-check word rule was added.
- D2 PM2/PM7 remove only the text comparator. Stable sorting preserves provider-list order after volume and, for local heads, the no-office-city preference. `unique` preserves input order. All-null fallback expressions, city-only handling, pins and national/e-commerce head selection are unchanged.
- D3 PM4 changes only the Buffalo recording. The fixture README documents the local-only exception. No AREA.md or index changes, lesson removals, runner/config changes, skipped tests, disabled assertions or unrelated edits occur in the diff.

The live SKILL.md already describes provider-seeking heads and names no text tie-break. Its description remains accurate. The changed grouping page and fixture README describe the changed behavior directly.

## Criterion 1: every recorded Buffalo head

Source: `phrases/buffalo/run/phrases.yaml`, independently listed from the reviewed tree by the plan's command:

`check review-b-heads: 0 implementation/check-review-b-heads-1794862480797-2351380.log`

All 36 office/service heads were read. Every row has `city_phrase: false` and `pinned: false`, so no exception substitutes for T1–T4. T1 "provider" means the term names an exterminator for the service. T1 "job + near me" means the service job carries the allowed hiring phrase. T2 "whole" means that row's whole offering, without a subtype or wider trade. T3 "clean" means no extra modifier or home/yard location. T4 "normal" means ordinary wording and order without repeated words. Each row below is a separate judged verdict, not an exact-list assertion.

| Office | Service | Head | Volume | T1 | T2 | T3 | T4 | Verdict |
|---|---|---|---:|---|---|---|---|---|
| buffalo-ny | bed-bugs | bed bug exterminator | 390 | provider | whole | clean | normal | pass |
| buffalo-ny | rodents | rodent exterminator | 260 | provider | whole | clean | normal | pass |
| buffalo-ny | ants | ant exterminator | 90 | provider | whole | clean | normal | pass |
| buffalo-ny | bees | bee removal near me | 70 | job + near me | whole | clean | normal | pass |
| buffalo-ny | cockroaches | cockroach exterminator | 260 | provider | whole | clean | normal | pass |
| buffalo-ny | wasps | wasp exterminator | 30 | provider | whole | clean | normal | pass |
| buffalo-ny | mice | mouse exterminator near me | 30 | provider | whole | clean | normal | pass |
| buffalo-ny | mosquitoes | mosquito control near me | 40 | job + near me | whole | clean | normal | pass |
| buffalo-ny | rats | rat exterminator | 20 | provider | whole | clean | normal | pass |
| buffalo-ny | fleas | flea exterminator | 30 | provider | whole | clean | normal | pass |
| buffalo-ny | flies | fly exterminator | 10 | provider | whole | clean | normal | pass |
| buffalo-ny | ticks | tick exterminator | 10 | provider | whole | clean | normal | pass |
| niagara-falls-ny | bed-bugs | bed bug exterminator | 40 | provider | whole | clean | normal | pass |
| niagara-falls-ny | bees | bee removal near me | 10 | job + near me | whole | clean | normal | pass |
| niagara-falls-ny | rodents | rodent control near me | 10 | job + near me | whole | clean | normal | pass |
| niagara-falls-ny | ants | ant exterminator near me | 10 | provider | whole | clean | normal | pass |
| niagara-falls-ny | wasps | wasp exterminator | 10 | provider | whole | clean | normal | pass |
| niagara-falls-ny | mice | mouse exterminator near me | 10 | provider | whole | clean | normal | pass |
| niagara-falls-ny | cockroaches | cockroach exterminator | 20 | provider | whole | clean | normal | pass |
| niagara-falls-ny | mosquitoes | mosquito control near me | 10 | job + near me | whole | clean | normal | pass |
| niagara-falls-ny | rats | rat exterminator | 10 | provider | whole | clean | normal | pass |
| niagara-falls-ny | fleas | flea exterminator | 10 | provider | whole | clean | normal | pass |
| niagara-falls-ny | flies | fly exterminator | 10 | provider | whole | clean | normal | pass |
| niagara-falls-ny | ticks | tick exterminator | 10 | provider | whole | clean | normal | pass |
| sanborn-ny | bed-bugs | bed bug exterminator | 10 | provider | whole | clean | normal | pass |
| sanborn-ny | bees | bee removal near me | 10 | job + near me | whole | clean | normal | pass |
| sanborn-ny | ants | ant exterminator near me | 10 | provider | whole | clean | normal | pass |
| sanborn-ny | mice | mouse exterminator near me | 10 | provider | whole | clean | normal | pass |
| sanborn-ny | rodents | rodent control near me | 10 | job + near me | whole | clean | normal | pass |
| sanborn-ny | wasps | wasp exterminator near me | 10 | provider | whole | clean | normal | pass |
| sanborn-ny | mosquitoes | mosquito control near me | 10 | job + near me | whole | clean | normal | pass |
| sanborn-ny | rats | rat exterminator | 10 | provider | whole | clean | normal | pass |
| sanborn-ny | cockroaches | cockroach exterminator | 10 | provider | whole | clean | normal | pass |
| sanborn-ny | fleas | flea exterminator | 10 | provider | whole | clean | normal | pass |
| sanborn-ny | flies | fly exterminator | 0 | provider | whole | clean | normal | pass |
| sanborn-ny | ticks | tick exterminator | 10 | provider | whole | clean | normal | pass |

Result: criterion 1 passes. For example, rats now uses "rat exterminator" instead of "pest control for rats". The known zero for Sanborn flies remains zero.

## Verification audit

All paths below are relative to this leaf. Each cited log was read with `akrogon log` using its absolute path. The report's leaf-relative paths do not resolve from the worktree directly, so they were resolved against this leaf. No evidence was missing.

- E1 Criterion 2: `check pm-c2-red-head: 1 implementation/check-pm-c2-red-head-1794861910444-2300887.log` fails the new CLI-boundary test on the pre-fix head at the first list-order expectation. `check pm-c2-final: 0 implementation/check-pm-c2-final-1794862357221-2336284.log` passes all 7 selected tests after the implementation and recording. The case exercises both list orders, the city preference at Buffalo and its absence at the other offices, and both hub orders through real check-groups/build-phrases CLIs. Existing kig-c1 exercises the provider/city tie and all three all-null fallbacks. The three recorded deliberate breaks fail separately at the city preference, reversed list order and hub list order: `check-pm-c2-red-v1-no-city-key-1794861897977-2297162.log`, `check-pm-c2-red-v2-record-phrase-not-list-1794861899201-2298691.log`, and `check-pm-c2-red-v3-hub-text-order-1794861899834-2299381.log`. No unit under test is mocked.
- E2 Criterion 3: `check pm-c3: 0 implementation/check-pm-c3-1794862349036-2333204.log`, 6 passing tests including the unchanged Buffalo provider-or-city assertion. Replay rebuilds the model plan/candidates, checks membership and builds phrases from the new recorded groups.
- E3 Criterion 4: `check pm-c4-replay-final: 0 implementation/check-pm-c4-replay-final-1794862355460-2335934.log`, 3 passing national/e-commerce tests. `check pm-c4-bytes-final: 0 implementation/check-pm-c4-bytes-final-1794862355591-2336203.log` and the reviewed diff confirm both recording trees are byte-for-byte unchanged. README's added exception matches the brief.
- E4 Criterion 5: `check pm-c5-cost: 0 implementation/check-pm-c5-cost-1794862349160-2333801.log` returns true for the two newly added manifests having zero spend and zero attempts. `check pm-c5-no-paid-answer: 0 implementation/check-pm-c5-no-paid-answer-1794862349282-2333870.log` confirms no paid answer changed. `check pm-c5-groups: 0 implementation/check-pm-c5-groups-1794862349416-2333940.log` prints `ok`. The real run log separately records 3 keyword-ideas and 4 search-volume answers reused at $0. Seeded historical manifests explain meta.json's cumulative $0.63 and 7 requests, as plan D9 requires.
- E5 Criterion 6: `check pm-c6: 0 implementation/check-pm-c6-1794862354811-2334010.log`, 28 phrases-stage tests pass with 0 failures. This includes pins, ordering, membership, volumes, homepage, geo areas and national/e-commerce replay.
- E6 Configured checks: receipt `bdb87461-be6f-4d8b-b83e-62e0d64bc276` records completed exit 0 for verification on `62a315732400d335eb0d833e8550e2f8339ee138`, tree `9fc8f102f7d120900855b79b3f19321860e1154b`. Its `check cheap: 0 implementation/check-cheap-1794862384712-2337306.log` is retained. The reviewed head has the same tree, because d402d72d5a is an empty trailer-only commit. No known-red cover, inconsistent check or blocked check is needed.

The commands and filters match the plan. Final proof runs follow the latest changes to the test, its unchanged helpers and fixtures, product code and Buffalo recording. The only later commit changes the commit message history, with no file changes. No proof-command correction was made. Required evidence already covers the current tree, so B did not rerun suites.

B's dependency-using head-listing command first ran the configured locked setup:
`check review-b-setup: 0 implementation/check-review-b-setup-1794862473926-2351114.log`.
Setup checked existing installs without changing dependencies. These two B operations are free local setup/read operations, outside the live grants.

## Grant and recording audit

No covered operation launched during this review.

The implementation report has one launch count line, L1, under grants[1] (3 recorded Buffalo runs) and grants[0] ($1.00 total DataForSEO). Exactly one corresponding `check-pm-buffalo-r1-*.log` and matching `check_start`/`check_end` pair exist in issues/timings.jsonl. Run `1efc113a-04d6-4fad-93bb-f217f73e1678` completed exit 0 after 198638 ms. Its log records 17 seeded answers and confirms the temporary case/evidence roots and trust entries were absent after cleanup.

Recording meta.json identifies source revision e340b1a03f, session `3616928b-f887-4f40-b87c-cf77ba5be052`, Opus child pin and $1.049863 model cost. The grant limits model launches, not model dollars. The recorded groups, phrases, log and session artifacts agree with that run. No additional or abandoned covered launch appears. Usage remains 1 of 3 model runs and $0 of $1.00 DataForSEO. Both grants have empty fixture cleanup lists and no retained external resources.

## Test-Change trailer audit

Read the installed command's `src/test-files.ts`: paths under tests/fixtures and ia-spine.test.ts qualify. There are 19 trailers in `d35f2003ad..HEAD`, listed verbatim below in commit order. Every changed/deleted old test file is covered, including the old pretool capture path cited by the final empty commit. Added manifest/capture paths also carry provenance.

The new pm-c2 case cites brief criterion 2 and preserves every old assertion. The README change cites criterion 4. Every recording replacement cites PM4 and the actual session id, which matches meta.json and the kept run. These are valid sources for replacing the local recording, including deleted superseded captures. No unsupported assertion, fixture or output replacement was found.

```text
Test-Change: .claude/hooks/tests/ia-spine.test.ts adds the pm-c2 hand-written tie-order case (provider-marking criterion 2); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/README.md re-record rule gains the local-only Buffalo exception (provider-marking brief criterion 4, PM4); no expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261116T204917.257-8b9500c0.json re-recorded by capture-phrases.ts --case buffalo, session 3616928b-f887-4f40-b87c-cf77ba5be052 (provider-marking brief PM4: group-terms.md provider rule changed)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261116T204921.878-64bbe61e.json re-recorded by capture-phrases.ts --case buffalo, session 3616928b-f887-4f40-b87c-cf77ba5be052 (provider-marking brief PM4: group-terms.md provider rule changed)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/meta.json re-recorded by capture-phrases.ts --case buffalo, session 3616928b-f887-4f40-b87c-cf77ba5be052 (provider-marking brief PM4: group-terms.md provider rule changed)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/groups.yaml re-recorded by capture-phrases.ts --case buffalo, session 3616928b-f887-4f40-b87c-cf77ba5be052 (provider-marking brief PM4: group-terms.md provider rule changed)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/log.md re-recorded by capture-phrases.ts --case buffalo, session 3616928b-f887-4f40-b87c-cf77ba5be052 (provider-marking brief PM4: group-terms.md provider rule changed)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml re-recorded by capture-phrases.ts --case buffalo, session 3616928b-f887-4f40-b87c-cf77ba5be052 (provider-marking brief PM4: group-terms.md provider rule changed)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/posttool-toolu_01CCwintkLHT5yd7u5SeofUf.json re-recorded by capture-phrases.ts --case buffalo, session 3616928b-f887-4f40-b87c-cf77ba5be052 (provider-marking brief PM4: group-terms.md provider rule changed)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/posttool-toolu_01EhkmUmi16Xe3UpJjrfFvDE.json re-recorded by capture-phrases.ts --case buffalo, session 3616928b-f887-4f40-b87c-cf77ba5be052 (provider-marking brief PM4: group-terms.md provider rule changed)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/pretool-toolu_01CCwintkLHT5yd7u5SeofUf.json re-recorded by capture-phrases.ts --case buffalo, session 3616928b-f887-4f40-b87c-cf77ba5be052 (provider-marking brief PM4: group-terms.md provider rule changed)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/subagentstop-a463b57a533b9b2a0.json re-recorded by capture-phrases.ts --case buffalo, session 3616928b-f887-4f40-b87c-cf77ba5be052 (provider-marking brief PM4: group-terms.md provider rule changed)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/subagentstop-a8c64c06ff750b618.json re-recorded by capture-phrases.ts --case buffalo, session 3616928b-f887-4f40-b87c-cf77ba5be052 (provider-marking brief PM4: group-terms.md provider rule changed)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/claude-result.json re-recorded by capture-phrases.ts --case buffalo, session 3616928b-f887-4f40-b87c-cf77ba5be052 (provider-marking brief PM4: group-terms.md provider rule changed)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/draft-report.json re-recorded by capture-phrases.ts --case buffalo, session 3616928b-f887-4f40-b87c-cf77ba5be052 (provider-marking brief PM4: group-terms.md provider rule changed)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/handoff.json re-recorded by capture-phrases.ts --case buffalo, session 3616928b-f887-4f40-b87c-cf77ba5be052 (provider-marking brief PM4: group-terms.md provider rule changed)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/session.json re-recorded by capture-phrases.ts --case buffalo, session 3616928b-f887-4f40-b87c-cf77ba5be052 (provider-marking brief PM4: group-terms.md provider rule changed)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/transcript-child.jsonl re-recorded by capture-phrases.ts --case buffalo, session 3616928b-f887-4f40-b87c-cf77ba5be052 (provider-marking brief PM4: group-terms.md provider rule changed)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/pretool-toolu_01EhkmUmi16Xe3UpJjrfFvDE.json replaced by the re-record capture, session 3616928b-f887-4f40-b87c-cf77ba5be052 (provider-marking brief PM4: group-terms.md provider rule changed)
```

## Findings and operator actions

None. The design's limits on model variation and mixed search-result pages remain accepted limits, not new review findings. No reusable Nit is held, so no lesson write is required.


## Merge B: 2026-11-16, attempt c858d0ac-8476-4182-8d0b-8a16a2d13754

Rebase target: `d35f2003ad4eb663ebe787ae73ada591b268eaa6`.
Prior reviewed head, recorded applied top and rejected head: `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`.
No rebase change or conflict. Worktree clean.

The automatic land run handed off red verify `82c651c3-d030-4398-996b-286be236a174`. Its recorded merge command is `bun run framework:verify`, invoked by `akrogon verify --attempt c858d0ac-8476-4182-8d0b-8a16a2d13754`.

`check verify: 1 implementation/check-verify-1794863207671-2355678.log` (588452 ms). Log read through `akrogon log`.

Only failing test:
`skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`
in `.claude/hooks/tests/skills-typecheck-switch.test.ts:63`.

Failure excerpt:
```text
error: LESSONS.md must no longer name the fixed-list history file
Expected: false
Received: true
5291 pass
9 skip
1 fail
Ran 5301 tests across 348 files.
error: script "framework:verify:core" exited with code 1
error: script "framework:verify" exited with code 1
```

Cause audit: the test reads the repository's learnings/LESSONS.md and finds `learnings/history/2026-11-13-skills-typecheck-fixed-list.md`. Neither that list, its history, the failing test nor its package/tsconfig inputs is changed by this leaf. The diff changes only provider-marking code, instructions, its new IA test and local recording. No plausible causal path from these edits to the lesson-retirement assertion exists. The full run ended with its own summaries, not a killed or incomplete run. This qualifies for the unchanged-head retry before a known-red judgment.

Required retry launched with the same `akrogon verify --attempt c858d0ac-8476-4182-8d0b-8a16a2d13754`, run `240d9741-9244-4e50-8074-643649ffa90d`. No code or test expectation changed. No paid model or DataForSEO operation launched.


Retry completed exit 1 on unchanged head: `verify verify: 1 implementation/check-verify-1794863881447-2668979.log`, verify run `240d9741-9244-4e50-8074-643649ffa90d`. The log was read with `akrogon log`: the same sole failing lesson-retirement title, 5291 pass, 9 skip, 1 fail, followed by the command's own exit-1 summaries. No inconsistent classification applies.

Launched `akrogon verify --attempt c858d0ac-8476-4182-8d0b-8a16a2d13754 --known-red`, run `5e103145-032c-4087-bd1d-e50eff696119`, to compare the completed red head against merge-base d35f2003ad. Judgment remains pending until the base result and logs are available.


### Lifecycle filing lookup

Read the failing test and its package/tsconfig contract plus the referenced Applied history. Consumer root `akrogon.yaml` routes to `Tamdoma/tamdoma-framework`. Both named failure paths exist in the consumer, so no akrogon ownership reroute applies.

Read-only lookups both succeeded: own reports `created:>=2026-11-14`, all states, limit 10, and keyword search `fixed-list lesson`, all states, limit 10. Open report https://github.com/Tamdoma/tamdoma-framework/issues/640 covers the same assertion and resurrected lesson line, judged from its full body. No issue was created or modified.

Last operation: found report https://github.com/Tamdoma/tamdoma-framework/issues/640
Next: none existing report found

Completion context gathered from the ia-revamp owner and all seven direct leaf briefs: business-facts-records, dataforseo-keyword-commands, keyword-research-skill, keyword-intent-geo, provider-marking, competition-read-skill and ia-skill-revamp.


### Known-red judgment and merge gate

The base run completed normally: `verify verify: 1 implementation/check-verify-1794864489481-2980448.log` on `d35f2003ad4eb663ebe787ae73ada591b268eaa6`, verify run `5e103145-032c-4087-bd1d-e50eff696119`. Its log was read with `akrogon log`. Base summary: 5290 pass, 9 skip, 1 fail across 5300 tests. The base's sole failing test is the same real title and assertion as both head runs: `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`, expected false, received true. The head has the one added passing pm-c2 test (5291 pass, 5301 total). Both commands finish with their own summaries and ordinary exit 1. Neither was killed, timed out or crashed, and there is no additional head failure.

B agrees with the causal fit: no leaf change touches the lesson list/history, retirement test or its package/tsconfig contract. The leaf's six own criteria remain independently proven, including the 36 judged heads and passing phrases stage. No covered operation or repair was needed.

`akrogon verify --attempt c858d0ac-8476-4182-8d0b-8a16a2d13754 --known-red` exited 0 and printed `verify known-red d402d72d5a3a340332ac8ca40f5bb4fa532170fe: pass`. This is an accepted existing failure, not a claim that the full suite is all green. Its lifecycle intake is the covering open report #640 recorded above. The head remains unchanged and clean.

Final gate: `akrogon phase provider-marking merged --slot B --check --attempt c858d0ac-8476-4182-8d0b-8a16a2d13754` exited 0 and printed `ok`, recording tested top d402d72d5a3a340332ac8ca40f5bb4fa532170fe. No trailer repair was needed. Completion-owner briefs were gathered before the final merged call.
