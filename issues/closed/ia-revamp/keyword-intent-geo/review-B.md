# Review B: keyword-intent-geo

Date: 2026-11-16. Phase: check.review, initial blind review.
Base: `69d408c76404306afa6c69e50b438fae562dfddd`.
Reviewed head: `8b4e93bed51e07618564b628e21486c0eb5b1a6e`.
Verdict: **fix**.

## Fixes

### F1: A previous head-terms file changes the meaning of the next targeted request

- Location: `.claude/skills/arch-research-keywords/subroutines/targeted/select-office.md:10-18`, flowing to `scripts/keyword-research.ts:837-860`.
- Real source: an operator first accepts a head term for Niagara Falls, then requests an ordinary targeted refresh of that same office without `head_terms`. This is the following-targeted-run scenario in brief criterion 7, using the persistent `<deliverable_dir>/targeted/<office>/` folder that the shipped subroutine prescribes.
- Trace: step 3 writes `head-terms.yaml` on the first request and does nothing on the second. Step 5 adds `--head-terms` whenever that file exists, so the second request still has the old `plan.head_terms`. `buildPhrases` marks that service pinned, and `mergeOffice` selects pinned mode at line 842. That mode keeps other services and geo rows from base instead of applying their refreshed entries. A stale pin file therefore silently suppresses an ordinary office refresh.
- Evidence: `akrogon run-check --name b-repeat-run -- bun <temporary-proof>/repeat-run.ts` printed `check b-repeat-run: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-intent-geo/implementation/check-b-repeat-run-1794847143157-3813126.log`. Read back with `akrogon log`. Both consecutive documented invocations produced `[{"slug":"bed-bugs","term":"bed bug treatment"}]`; explicitly omitting the optional CLI flag on the second produced `[]`. No network or model session ran.
- Gap: plan D15 makes the input optional for the current request, D17 requires replace mode when that request has no pins, and brief criterion 7 explicitly includes a following targeted merge. The c7 helper at `ia-spine.test.ts:780-789` creates a new temporary folder for every call and passes the flag from its argument, so it never exercises this shipped file-presence rule.
- Repair: select `--head-terms` from the current handoff input, rather than a persisted file's existence. Keep prior accepted pins through the existing base-pin merge behavior. This is an executable-command instruction defect, repairable by B without changing a locked decision.

### F2: Criterion 3's search-volume-only difference has no failing proof

- Location: `.claude/hooks/tests/ia-spine.test.ts:977-986`, `INTENT_TERMS` and `writeHandAnswers` at lines 680-735.
- Required scenario: brief criterion 3 requires a hand-written group with equal five-field records to count once, and a difference in **any** field to count both. `search_volume` is one of those five fields. This is an explicit done-criterion scenario, so it does not need an additional production source.
- Evidence: the case checks equal records and differences in monthly series, CPC, low bid and high bid, but no pair differs in `search_volume` alone. Other hand rows get a monthly series derived from their volume and a distinct high bid, so they cannot isolate that field. The implementation report acknowledges the gap. Read-back of `implementation/check-mut-c3-drop-search_volume-1794845391786-1870747.log` confirms that removing `search_volume` from the identity still gives `1 pass, 0 fail` for c3. The final green run therefore does not prove this part of criterion 3. Current product code includes the field correctly.
- Consequence today: the plan's proof accepts an implementation that drops different-volume rows when the other four metrics match, despite promising to catch that exact outcome. This is a missing required case, not a request for a mutation score or optional extra coverage.
- Repair: add one pair that differs only in `search_volume`, assert its sum through the existing real `build-phrases.ts` boundary, show that removing that field from the identity makes the case red, and run the current c3 and whole-file commands afterward. No new runner or fixture factory is needed. B should hand this to A under the check.repair exception for a criterion proof missing only a case supported by its existing runner/helpers.

## Verification and contract audit

- Read the brief, design, plan including implementation notes, report, readiness grants, check-issue references, `docs/reference-index.md`, the Skills and Hooks area entries, the live keyword SKILL.md/subroutines, fixture README stage 2, DataForSEO task reuse/duplicate guards and `src/test-files.ts` in the installed akrogon checkout. Reviewed the whole base-to-head diff. Did not read or contact the peer review seat.
- No `AREA.md` changes or deletions occur in the diff. The changed behavior's documentation is present and was opened, including targeted/select-office (F1). The local blueprint and generated dependency description reflect geo areas. No documented behavior change was left unaudited.
- c1: provider membership, no double city, tie and null rules have recorded and hand-written CLI cases. c2: grouped-volume service/office order and null/tie behavior have cases. c3: four differing-field cases and identical rows pass, but F2 leaves one required scenario unproved. c4: all 25 Buffalo rows, eligibility, null/floor/order and no town pages are covered. c5: capped files, printed commands, fingerprinted recorded answers and missing-file diagnostics are covered. c6: city home pages match the homepage query. c7: saved-answer reuse and pin/replace merge functions pass, but the persistent targeted dispatch is wrong under F1. c8: recorded national/ecommerce runs retain their old head rule and no provider/city/geo output. c9: new settings and removed names are covered. The use of the read cap belongs to competition-read-skill, as design explicitly excludes it here. c10: the recorded whole-file proof passes.
- Current proof read back: `implementation/check-kig-c10-final-1794846951508-3542500.log`, command `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`, **41 pass, 0 fail, 4532 assertions**, 4.72 s. It includes every tagged c1-c9 case. The report's per-criterion commands use the plan's `-t 'kig-cN]'` filters without skipping cases.
- Configured verification evidence: `implementation/check-setup-1794846918231-3530327.log` exit 0 and `implementation/check-cheap-1794846938523-3530327.log` exit 0 from `akrogon verify` on `3301e67644`. The timing ledger records cheap exit 0. `git diff --quiet 3301e67644 HEAD` exits 0: the final commit is trailer-only. No tests, helpers, recordings, config or lockfile changed after that green tree. No planned runner was disabled or filtered. No full-suite rerun was needed on this unchanged tree.
- The earlier configured red was caused by this leaf's stale generated skill-dependencies.yaml and was fixed in `3301e67644`, followed by green verify. No known-red waiver applies. No proof-command correction was made, so the proof-command equivalence exception is unused.
- B ran the configured install under the install lock before the ad-hoc dependency-using proof: `check b-review-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-intent-geo/implementation/check-b-review-setup-1794847106920-3809138.log` (read back). Install made no changes. The F1 proof's source is included below because its temporary script and generated folders were removed after review.
- Reported mutation gaps were judged separately: F2 is an explicit criterion scenario. The duplicate-code mutation has no duplicate in the Buffalo recording and the integration refuses duplicate tasks before spend. The pin-in-grouped-volume mutation does not change the merged c7 output, which already preserves the base grouped volume. Neither establishes another current product defect. The D11 stripped unresolved label still identifies the only unresolved Buffalo record, so it establishes no additional present consequence.

## Paid/live proof audit

B launched no covered operation. The three implementation captures have one completed `check-<name>` log and one `check_start`/`check_end` pair each in `issues/timings.jsonl`:

| Launch | Run | Log | Result |
|---|---|---|---|
| Buffalo | adc79098-daee-4918-adcd-63efc7715694 | check-u3-buffalo-1794845902442-1773991.log | 0 |
| National | 944943aa-a8b8-4f33-b65e-c2391fcc4f02 | check-u3-national-1794846609656-3485934.log | 0 |
| E-commerce | 3d88ce9c-64c5-481c-a6d3-df43dbb26367 | check-u3-ecommerce-1794846780275-3498347.log | 0 |

Read back all three capture logs with `akrogon log`. Each records fixture/evidence-root absence and zero trust entries after cleanup. The grants' `fixtures` and `retained` lists are empty. No abandoned capture pair requiring recovery was found among these launches.

Computed from newly added manifests, Buffalo spent $2.43 across 32 paid-endpoint attempts, including the five zero-cost rate-limit errors. National and e-commerce added $0 and zero endpoint attempts. With readiness HP1's $0.18 / 2, grants[0] totals $2.61 / 34, within $5 / 80. The copied historical manifests explain Buffalo meta.json's $2.79 / 36 and national's historical $0.09 / 1. There is no unexplained new paid activity. All three session IDs in meta.json differ and match report L1-L3. grants[1] has three model launches of six allowed, consistent with those logs and count lines. No warned or unwarned overrun or stop-line violation was observed.

## Test-Change trailer judgments

The installed `src/test-files.ts` treats any path with a `tests` or `fixtures` segment as a test path, including this README and recordings. Listed below are every `Test-Change:` trailer in `69d408c76404306afa6c69e50b438fae562dfddd..8b4e93bed51e07618564b628e21486c0eb5b1a6e`, grouped by commit. Each trailer in a group receives that group's judgment.

- `184f81cf39`: accepted against brief criteria 1-10 and plan D20. The old local head/null/bucket expectations conflict with the new local rule, the bucket rule remains tested on national, old towns are replaced by c4, and merge coverage is retained by the new c7 cases. This review's F2 concerns a missing case, not an unsupported expectation change.
- `2e716d20c6`: all 52 accepted against brief criteria 1, 2, 4-7, 10 and plan U3/D19. They record the actual Buffalo run on the new contract. The added answer/manifest paths are authorized recording additions, and the replaced session captures are the same run's provenance.
- `d5727b70be`: all 18 accepted against brief criteria 8/10 and plan U3/D19, from the actual national run.
- `ba0a9dd098`: all 18 accepted against brief criteria 8/10 and plan U3/D19, from the actual ecommerce run.
- `8b4e93bed5`: accepted against plan U2/D18 for the README changed by `393b9e61e7`. It is a trailer-only completion of the missing citation and changes no expectation. Every changed pre-existing test/fixture path has a cited source in the reviewed range.

```text
184f81cf39 test: spine stage 2 cases for keyword intent, grouped volume, geo areas and pinned head terms
Test-Change: .claude/hooks/tests/ia-spine.test.ts stage 2 rewritten for provider head terms, grouped volume order, geo areas, home read pages, pinned head terms and the new settings

393b9e61e7 docs: keyword research docs for provider marks, geo-area volumes and pinned head terms

089ad9dd8f docs: local blueprint keyword phase names geo areas instead of towns

54bffd8944 feat: keyword research provider head terms, grouped volume order, office home reads, geo-area volumes and pinned head terms

2e716d20c6 test: re-record buffalo keyword run for provider head terms and geo areas
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/meta.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/groups.yaml real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/log.md real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/plan.yaml real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/posttool-toolu_0119EnKhbjxWkt2RLorWCDEV.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/pretool-toolu_0119EnKhbjxWkt2RLorWCDEV.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/subagentstop-a4940542993cc877e.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/claude-result.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/draft-report.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/handoff.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/operator-values.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/session.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/transcript-child.jsonl real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261116T160954.676-78df845c.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261116T161004.072-a4759b23.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261116T161014.169-2bf08f24.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261116T161055.031-324c2868.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261116T161055.446-b74aff4c.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261116T161206.444-67a6150f.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261116T161415.424-7ea1d623.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261116T161557.707-cd35e9d6.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-188a8a35778a173c.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-1bec00baf9e219af.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-2833f88b9c7f1ed1.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-2f829322061ac926.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-3953a5fc1fb46b41.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-3d49950b8b78082e.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-457da5c717936436.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-4834b37ca0420b3e.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-52f1f5ff5bc30010.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-55187f18edec73bf.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-61e8e8d7ca663a80.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-63c7cc4139b91f85.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-67c3b403ae3a29ac.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-79b8486b8d41cdd2.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-7e34446cd8f06129.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-7ee3093af3e6998f.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-9f84228aa5e8680e.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-9fc9810eeb88181f.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-ac4733f70ba44c5a.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-ade3456583f7dd53.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-c8f8f42f4e3e4ad2.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-c9f4eeda32dd0098.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-ce8a34fd1c0194a1.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-da4c3b96701b5ce6.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-e58c212ab6d00119.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-e9b6af07e31361f7.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-f4dba07e268490d6.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/posttool-toolu_01TxX1gohfYYyqJZkv5tAUGv.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/pretool-toolu_01TxX1gohfYYyqJZkv5tAUGv.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/subagentstop-a5421051492f15621.json real buffalo arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused

d5727b70be test: re-record national keyword run for provider head terms and geo areas
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/meta.json real national arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/run/groups.yaml real national arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/run/log.md real national arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/run/phrases.yaml real national arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/run/plan.yaml real national arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/captures/posttool-toolu_01PzoNFBhdiGdPVgCR86nLHT.json real national arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/captures/pretool-toolu_01PzoNFBhdiGdPVgCR86nLHT.json real national arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/captures/subagentstop-a8ae4e8dc3ef8033e.json real national arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/claude-result.json real national arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/draft-report.json real national arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/handoff.json real national arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/operator-values.json real national arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/session.json real national arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/transcript-child.jsonl real national arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/answers/manifest-20261116T162824.556-01de0c8c.json real national arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/captures/posttool-toolu_01Q8Mor6HouuWSmVeFbSY9dQ.json real national arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/captures/pretool-toolu_01Q8Mor6HouuWSmVeFbSY9dQ.json real national arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/captures/subagentstop-a314f601237aeb1e2.json real national arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused

ba0a9dd098 test: re-record ecommerce keyword run for provider head terms and geo areas
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/meta.json real ecommerce arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/run/groups.yaml real ecommerce arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/run/log.md real ecommerce arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/run/phrases.yaml real ecommerce arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/run/plan.yaml real ecommerce arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/captures/posttool-toolu_01PEC2zrdbcfmMrM5dt5qNW7.json real ecommerce arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/captures/pretool-toolu_01PEC2zrdbcfmMrM5dt5qNW7.json real ecommerce arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/captures/subagentstop-a5ac21c245446db55.json real ecommerce arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/claude-result.json real ecommerce arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/draft-report.json real ecommerce arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/handoff.json real ecommerce arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/operator-values.json real ecommerce arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/session.json real ecommerce arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/transcript-child.jsonl real ecommerce arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/answers/manifest-20261116T163100.968-9903b5e7.json real ecommerce arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/captures/posttool-toolu_01RyT3pWLYrgr4tyHce7pscq.json real ecommerce arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/captures/pretool-toolu_01RyT3pWLYrgr4tyHce7pscq.json real ecommerce arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/captures/subagentstop-a0b4f5ea98bfe0d2e.json real ecommerce arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused

3301e67644 chore: regenerate skill dependencies for the keyword research produces line

8b4e93bed5 test: cite the ia-spine README stage 2 doc change
Test-Change: .claude/hooks/tests/fixtures/ia-spine/README.md stage 2 text updated in 393b9e61e7 for geo areas replacing towns and the new geo-area and city-phrase search-volume answers; plan U2, no test expectation changed
```

## F1 local proof source

The scratch folder is supplied by `mktemp`/`tempfile` under `$TMPDIR`; run this source with bun from the worktree after the configured setup. It calls only the local planner and removes its generated deliverable in `finally`. The assertions establish the observed defect, so exit 0 means the defect was reproduced.

```typescript
import { strict as assert } from 'node:assert';
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import { readPlan } from '/home/ivan/.akrogon/worktrees/framework/keyword-intent-geo/.claude/skills/arch-research-keywords/scripts/keyword-research';

const root: string = process.cwd();
const fixture: string = path.join(root, '.claude/hooks/tests/fixtures/ia-spine');
const run: string = path.join(import.meta.dir, 'deliverable/targeted/niagara-falls-ny');
const headTerms: string = path.join(run, 'head-terms.yaml');
const args: string[] = [
  path.join(root, '.claude/skills/arch-research-keywords/scripts/plan-keywords.ts'),
  '--business', path.join(fixture, 'buffalo/business'), '--route', 'local',
  '--serp-list', path.join(root, 'integrations/tests/fixtures/dataforseo/locations-us.json'),
  '--ads-list', path.join(fixture, 'recordings/locations-ads-us.json'),
  '--out', run, '--office', 'niagara-falls-ny'
];
const planRun = (extra: string[]): ReturnType<typeof readPlan> => {
  const result: ReturnType<typeof spawnSync> = spawnSync('bun', [...args, ...extra], { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 0, String(result.stderr));
  return readPlan(path.join(run, 'plan.yaml'));
};

try {
  mkdirSync(run, { recursive: true });
  writeFileSync(headTerms, 'bed-bugs: bed bug treatment\n');
  const first: ReturnType<typeof readPlan> = planRun(existsSync(headTerms) ? ['--head-terms', headTerms] : []);
  console.log('First request with head_terms:', JSON.stringify(first.head_terms));
  // The following request omits head_terms. Step 3 does nothing, and step 5 uses file existence.
  const second: ReturnType<typeof readPlan> = planRun(existsSync(headTerms) ? ['--head-terms', headTerms] : []);
  console.log('Second request without head_terms, following select-office step 5:', JSON.stringify(second.head_terms));
  assert.equal(second.head_terms.length, 1);
  const currentInput: ReturnType<typeof readPlan> = planRun([]);
  assert.deepEqual(currentInput.head_terms, []);
  console.log('Second request using current input presence:', JSON.stringify(currentInput.head_terms));
  console.log('Reproduced: persisted head-terms.yaml forces pinned mode on the next ordinary targeted request.');
} finally {
  rmSync(path.join(import.meta.dir, 'deliverable'), { recursive: true, force: true });
}
```

## Operator actions

None.

## Disposition

Request check.repair for F1 and F2. No code or test was edited or committed during this blind review.


## 2026-11-16 check.repair

Start head: `8b4e93bed51e07618564b628e21486c0eb5b1a6e`. Repair head: `00b8ad7368229553e03ec80daf646744aaff9ab0`. Read both initial reviews and re-read the current brief, design, plan, report and check-issue references. The brief/design were amended after the reviewed implementation: data-format FS2/FS3/G2/G3 and read-scope F10a-F10e/J1-J6 now bind. The plan is still the old 225-line geo-volume/head_terms plan, and design J6 explicitly requires replanning. The prior green results do not prove those new outcomes.

### B-F1 repaired: current-request flag selection

Commit `00b8ad7368229553e03ec80daf646744aaff9ab0` changes only `subroutines/targeted/select-office.md:18`.

- Before: `Run, adding --head-terms <run>/head-terms.yaml when that file exists`.
- After: `Run, adding --head-terms <run>/head-terms.yaml when this request supplies inputs.head_terms`.

The command selection now follows the current optional input. An old file does not trigger pinned mode. The existing review proof `implementation/check-b-repeat-run-1794847143157-3813126.log` shows the exact before/after CLI behavior on the same persistent folder: the existence-based second call retains a pin, while omitting the flag gives `head_terms: []`. This is an executable-instruction fix, so the quoted before/after is its docs/command evidence. No prose-matching test was added.

Searched the keyword scripts and targeted subroutines for `head-terms.yaml`, `head_terms` and the merge pin trigger. This subroutine is the only file-existence trigger. `plan-keywords.ts` already derives the flag from its current arguments. The merge trigger will change under the amended pin contract in H3 below.

### Verification

- Before the dependency-using proof, ran configured setup under the installation lock: `check b-repair-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-intent-geo/implementation/check-b-repair-setup-1794847403614-3822579.log`. Read back with `akrogon log`. No package changes.
- Ran the planned whole-file command on the committed repair head, using A's existing tests unchanged: `akrogon run-check --name b-repair-spine -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`.
- Receipt: `check b-repair-spine: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-intent-geo/implementation/check-b-repair-spine-1794847425771-3822936.log`. Read back with `akrogon log`: 41 pass, 0 fail, 4532 assertions, 4.85 s. Both existing c7 targeted tests pass.
- This is regression evidence for the one-line repair. It is not acceptance of the amended contract: the current tests still assert geo volumes, the old service/term shape and transient plan.head_terms.
- No full configured verify was run because this pass moves to check.fix, not merge. No paid/live operation or new model capture launched. Prior paid counts remain 3 of 6 model runs and $2.61 / 34 requests under $5 / 80. Worktree clean after the single repair commit. No temporary scripts were created, and both check terminals were removed after exit.

### Handed to A

- H1 / A-F1: replace the geo lookup pipeline with the amended `{office, area}` rows in file order, remove geo tasks/settings/metadata/unresolved logs, and update the old c4/c5/c9 expectations and recordings. Exception: correction of existing test expectations and proof-command units. The old suggested 60-second geo retry is superseded by brief criteria 4/9 and design F10a/F10c/J5, so B did not add that obsolete workaround. Existing tools are `ia-spine.test.ts` and `capture-phrases.ts`; the missing proof is the amended no-lookup Buffalo case and mixed table/bullet order, with a recording on the new shape. No runner is absent.
- H2 / B-F2: add the criterion-3 pair differing only in search_volume, with all four other metrics equal, using the existing `writeHandAnswers`/`handRun` helpers and real build-phrases CLI. Exception: a criterion proof missing only a case supported by the existing runner. Show the deliberate field-removal break red, then the corrected c3 and whole-file runs green. This criterion is unchanged by the amendments.
- H3 / amended criteria 7/11/12 and recording proof: replan the current output contract and its proof mapping before changing the old expectations. Implement base-folder overrides.yaml and explicit current-request merge selection, service keys, per-term volumes, strict framework keys/open vendor data and named stale-pin errors. Correct c7's old plan.head_terms/transient-pin expectations and add full+targeted/multi-office/unchanged-on-error pin cases, strict-key/old-shape/vendor-key cases, and null-versus-zero term volumes. Exceptions: changed existing test expectations, needed proof-command correction, and cases/captures supported by the existing spine/capture helpers. Record the new contract's CLI and recording commands in plan.md, using the proof-command equivalence rule where applicable. The old plan's subroutine-change capture trigger and design J6 leave current recordings pending; B did not replay the obsolete geo-call pipeline. These are planned product/proof changes inside this leaf, not missing machinery or a need for another leaf's unmerged work.

### Operator actions

None. H1-H3 are implementer work. The approved current brief/design already settle the changes, so no new operator approval is requested. No locked brief/design file was edited.

### Disposition

B-F1's executable instruction is repaired in its own commit. H1-H3 remain for A under the check.repair exceptions above. Request `check.fix` with no claim that the amended leaf is complete or merge-ready.


## 2026-11-16 check.review after check.fix round 1

Verdict: **ready**. No new Fix or Nit in the repair diff.

Base: `69d408c76404306afa6c69e50b438fae562dfddd`. Prior initial reviewed head: `8b4e93bed51e07618564b628e21486c0eb5b1a6e`. Prior B repair head: `00b8ad7368229553e03ec80daf646744aaff9ab0`. Reviewed head: `6e21e72faf420305a49db80ef05ba8e9bd2b586f`.

### Scope and earlier findings

Read the current brief, design including the superseding data-format/read-scope decisions, plan including the Replan section, implementation report round 1, and the check-issue references. Reviewed the repair commits after 00b8ad7368229553e03ec80daf646744aaff9ab0, including the tests, all script/settings changes, executable subroutines, generated dependencies and re-recorded fixtures. The initial diff is not re-reviewed. The earlier B instruction fix stays present in the new targeted planning and merge instructions.

Computed the report's refresh comparison myself:

`akrogon run-check --name b-recheck-range -- git range-diff 69d408c764..00b8ad736 69d408c764..6e21e72faf`

`check b-recheck-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-intent-geo/implementation/check-b-recheck-range-1794849502673-3924803.log`, read back with `akrogon log`. All ten pre-repair commits are unchanged; ten commits are appended. No main commits or conflict resolutions were pulled into this review.

- H1 / A-F1 is resolved at the root: geo Ads matching, metadata, thresholds, task files, command printing and unresolved logging are removed. The plan and output copy each office's `{office, area}` rows in record order, including mixed bullets/tables. The c4 CLI cases cover all Buffalo rows, absence of geo tasks and missing city-volume diagnostics. Removing the old 24 geo answers and six manifests follows amended brief criterion 4 and plan E2. The old rate-limit workaround is no longer required.
- B-F1 and the pin part of H3 are resolved: current handoff input controls the optional flag in both targeted subroutines. The planner reads/writes base-folder overrides, validates before writing, preserves other service/office entries and filters planned pins only after validating against every GBP office. The build joins pins on service plus office. The merger uses an explicit current-request service list, and ordinary replacement takes freshly built persisted pins, so it cannot resurrect an override deleted by the operator. Existing c7 now uses one persistent deliverable folder and proves targeted/full survival, two offices, $0 reuse and unchanged files on a failed check.
- H2 / B-F2 is resolved: c3 now isolates differing search_volume with the other four fields equal. Read-back of `implementation/check-r-c3-break-1794848729529-3881656.log` shows the intended field-removal break failing with expected 1020, received 1000. The final c3 and whole-file runs pass.
- Remaining H3 outcomes are resolved: service keys replace slug keys, terms carry office-specific volumes preserving null and 0, framework shapes refuse extra keys with a keyword-research rerun hint, vendor answer/task/data/row/monthly shapes stay open, and old output shapes are refused. c11/c12 run at the real readers/build boundary. These changes match the amended brief rather than extending the leaf.

### Proof audit

Read the final whole-file proof through `akrogon log`:

`check kig-c10-r2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-intent-geo/implementation/check-kig-c10-r2-1794849370287-3909467.log`

It runs the plan's `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`: **43 pass, 0 fail, 5005 assertions**, 5.65 s. It includes all retained c1-c4, c6-c9 and new c11/c12 cases. Criterion 5 is intentionally removed by the amended brief, with its no-geo-file outcome in c4. The report's per-criterion filters select those same cases. The current test file last changed in 5cd4337392, before the product commits, recordings and final green runs. No test/helper/config/recording changed after the green tree.

The check-before-writes and persisted-pin deliberate breaks were read back from `check-plan-e4-checks-before-writes-1794848842403-3887703.log` and `check-plan-e4-pins-from-file-1794848842742-3887982.log`. They fail on changed override bytes and missing persisted pins respectively; the final c7 cases pass. The planner orders all usage/record/head-term/stale-pin checks before writing the override, plan or task files.

Configured verification is green on cb8e33fd8a: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-intent-geo/implementation/check-cheap-1794849396173-3911679.log`, read back and matched to the exit-0 timing row. cb8e33fd8a and 6e21e72faf420305a49db80ef05ba8e9bd2b586f both have tree `c4fc1fb0b12b47db3a32fd5b041911be2d15e4f3`; the last commit only adds trailers. No runner/config/lockfile was changed, skipped or disabled. No known-red waiver or runner-command substitution is used. The replan changes scenario expectations to the operator's newly approved outcomes and retains the same CLI test command, so it is not a silent proof-command shortcut.

Existing green evidence is current. B did not rerun the suite without a change, missing evidence or specific concern. No code/test edits or commits were made in this review.

### Docs and live surface

Opened the current SKILL.md and executable local/targeted/discovery/output/grouping docs and followed the reference index. Their flags, override path, merge modes, output rows and logs match the reviewed scripts. The README and local blueprint now describe geo areas without volume. No AREA.md, lesson file, package manifest, lockfile or test-runner configuration changes occur in this repair range. No documented behavior gap was found.

### Capture and count audit

Read all three round-2 capture logs with `akrogon log`:

| Capture | Run | Kept log | Exit |
|---|---|---|---|
| Buffalo | e390b8d0-24b8-4526-b648-342f4a05896e | check-u3-buffalo-r2-1794849047178-3890136.log | 0 |
| National | 2473a709-58c3-477f-8be1-53152db87f5e | check-u3-national-r2-1794849194507-3895907.log | 0 |
| E-commerce | 2ecdd6af-c772-49f3-8671-b5ee9b753950 | check-u3-ecommerce-r2-1794849347762-3899876.log | 0 |

Each has exactly one start/end pair in issues/timings.jsonl, matches report L4-L6, and records fixture/evidence-root absence plus zero trust entries after cleanup. There is no abandoned capture pair. Their source revisions include the final model-facing scripts/docs before each capture. New manifests: Buffalo two, national one, ecommerce one, each with spent 0 and zero endpoint attempts. Model session IDs match the report and meta.json: e65eaa1d-1891-4fc5-9f8d-cf611c239d98, 5bc0c5f5-179d-4b29-97e2-d006ae868d2b, 209a446a-4907-421d-a7dc-e8969040e157. Historical manifests explain the nonzero cumulative meta figures.

Grant totals are six model launches of six and $2.61 / 34 API requests of $5 / 80. No unexplained paid activity, overrun, retry beyond the bound or stop-line violation was found. B launched no covered operation. The removed historic geo recordings do not erase their counted spend, which remains in the report and ledger.

### Test-Change judgments for the repair range

The first review's 90 trailers remain judged above. Every additional trailer in 00b8ad7368229553e03ec80daf646744aaff9ab0..6e21e72faf420305a49db80ef05ba8e9bd2b586f is listed below, and each receives its commit group's judgment:

- 0d1e70d4e4: accepted against amended brief 4/5/7/9/11/12, H1-H3 and replan E1-E8. The required source changes explain the old geo/slug/head_terms/terms expectations. The new c3 case needs no earlier source beyond criterion 3.
- 5cd4337392: accepted against criterion 7's requirement that following runs keep the pin, and E7's whole-office replacement on a later ordinary targeted run. Comparing pin fields then is correct. The first targeted edit still asserts complete equality for all fields that must stay unchanged, so the change does not hide an initial pin merge regression.
- 90898eb477: all 30 accepted against amended criterion 4 and E2. Removed answers/manifests belong to the eliminated geo lookup mechanism, not a retained paid source. Current c4 and the new recording prove no geo call.
- e1b3e37fa4, 2eba49a6f9, cb8e33fd8a: all 49 accepted against criteria 1/2/4/6/7/8/10/12 as applicable and E10. They are actual fresh runs on the new model input/output shape, with reused API answers and kept session provenance.
- 6e21e72faf: all three accepted as the deleted old pretool captures corresponding to those re-records, which rename detection omitted. No tree change.
- The README is documentation inside a test path. Its current change is sourced by amended criterion 4 and E9, with no assertion or recorded expected behavior retained from the old geo-volume contract. The original README trailer and the current report's E9 mapping are consistent with that authorized documentation replacement.

```text
0d1e70d4e4 test: prove the amended keyword output contract for check.fix round 1
Test-Change: .claude/hooks/tests/ia-spine.test.ts brief.md lines 11-12, 18-20 and criteria 4, 5, 7, 9, 11, 12 (amended 17:38) contradict the old geo code/volume rows, geo task files, slug key, string terms and plan.head_terms; review-B H1 (geo rows), H2 (c3 adds a pair differing only in search_volume, no existing expectation changed) and H3 (overrides, stale pins, strict keys, null-vs-zero term volumes); c5 removed because criterion 5 now says geo task files no longer exist

5cd4337392 test: compare only pin fields across later keyword runs
Test-Change: .claude/hooks/tests/ia-spine.test.ts kig-c7 case added in 0d1e70d4e4; brief criterion 7 says a following run keeps the pinned term, so the later-run comparison covers head_term, volume, unsure, pinned and city_phrase, not terms or grouped_volume that the targeted build computes from its own candidates

59ed03ba4a fix: keyword scripts follow the amended output contract

960cc2d229 docs: state the amended keyword output contract in skill and fixture docs

90898eb477 test: drop the retired geo-area answers from the Buffalo keyword recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-188a8a35778a173c.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-1bec00baf9e219af.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-2833f88b9c7f1ed1.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-2f829322061ac926.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-3953a5fc1fb46b41.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-3d49950b8b78082e.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-457da5c717936436.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-4834b37ca0420b3e.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-52f1f5ff5bc30010.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-55187f18edec73bf.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-63c7cc4139b91f85.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-67c3b403ae3a29ac.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-7e34446cd8f06129.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-9f84228aa5e8680e.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-9fc9810eeb88181f.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-ac4733f70ba44c5a.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-ade3456583f7dd53.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-c8f8f42f4e3e4ad2.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-c9f4eeda32dd0098.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-ce8a34fd1c0194a1.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-da4c3b96701b5ce6.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-e58c212ab6d00119.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-e9b6af07e31361f7.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-f4dba07e268490d6.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261116T161014.169-2bf08f24.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261116T161055.031-324c2868.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261116T161055.446-b74aff4c.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261116T161206.444-67a6150f.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261116T161415.424-7ea1d623.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261116T161557.707-cd35e9d6.json brief.md criterion 4 (amended 17:38, read-scope F10a/F10c): the Buffalo run makes no geo-area search-volume call, so this old-contract geo answer is removed before the re-record seeds saved answers

a525ea2a13 chore: regenerate skill dependencies for the keyword research produces line

e1b3e37fa4 test: re-record buffalo keyword run for the amended output contract
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261116T170854.769-000c513e.json real buffalo arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261116T170858.974-19b20c6a.json real buffalo arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/meta.json real buffalo arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/groups.yaml real buffalo arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/log.md real buffalo arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml real buffalo arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/plan.yaml real buffalo arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/posttool-toolu_01EhkmUmi16Xe3UpJjrfFvDE.json real buffalo arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/posttool-toolu_01TxX1gohfYYyqJZkv5tAUGv.json real buffalo arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/pretool-toolu_01EhkmUmi16Xe3UpJjrfFvDE.json real buffalo arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/subagentstop-a5421051492f15621.json real buffalo arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/subagentstop-a8c64c06ff750b618.json real buffalo arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/claude-result.json real buffalo arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/draft-report.json real buffalo arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/handoff.json real buffalo arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/session.json real buffalo arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/transcript-child.jsonl real buffalo arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0

2eba49a6f9 test: re-record national keyword run for the amended output contract
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/answers/manifest-20261116T171144.838-6ad45965.json real national arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/meta.json real national arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/run/groups.yaml real national arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/run/log.md real national arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/run/phrases.yaml real national arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/run/plan.yaml real national arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/captures/posttool-toolu_019mJ5brmFsCMZyEQ1b4gKbR.json real national arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/captures/posttool-toolu_01Q8Mor6HouuWSmVeFbSY9dQ.json real national arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/captures/pretool-toolu_019mJ5brmFsCMZyEQ1b4gKbR.json real national arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/captures/subagentstop-a314f601237aeb1e2.json real national arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/captures/subagentstop-acef05561f6eced35.json real national arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/claude-result.json real national arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/draft-report.json real national arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/handoff.json real national arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/session.json real national arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/transcript-child.jsonl real national arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0

cb8e33fd8a test: re-record ecommerce keyword run for the amended output contract
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/answers/manifest-20261116T171416.270-063d3433.json real ecommerce arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/meta.json real ecommerce arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/run/groups.yaml real ecommerce arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/run/log.md real ecommerce arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/run/phrases.yaml real ecommerce arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/run/plan.yaml real ecommerce arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/captures/posttool-toolu_01JitU2grpGJKN3LnVrkMjX5.json real ecommerce arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/captures/posttool-toolu_01RyT3pWLYrgr4tyHce7pscq.json real ecommerce arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/captures/pretool-toolu_01JitU2grpGJKN3LnVrkMjX5.json real ecommerce arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/captures/subagentstop-a0b4f5ea98bfe0d2e.json real ecommerce arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/captures/subagentstop-a8d551bb087be8cb4.json real ecommerce arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/claude-result.json real ecommerce arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/draft-report.json real ecommerce arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/handoff.json real ecommerce arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/session.json real ecommerce arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/transcript-child.jsonl real ecommerce arch-research-keywords capture on the amended contract (geo rows without lookup, service key, overrides pins, per-term volumes, strict keys); required by brief criteria 4, 10, 12 and plan E10, saved answers reused at $0

6e21e72faf test: cite the replaced pretool captures of the keyword re-records
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/pretool-toolu_01TxX1gohfYYyqJZkv5tAUGv.json old buffalo capture replaced by the real re-record e1b3e37fa4 on the amended contract; required by brief criterion 10 and plan E10
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/captures/pretool-toolu_01RyT3pWLYrgr4tyHce7pscq.json old ecommerce capture replaced by the real re-record cb8e33fd8a on the amended contract; required by brief criterion 10 and plan E10
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/captures/pretool-toolu_01Q8Mor6HouuWSmVeFbSY9dQ.json old national capture replaced by the real re-record 2eba49a6f9 on the amended contract; required by brief criterion 10 and plan E10
```

### Disposition

All earlier Fixes and handoffs are resolved. No new repair defect, operator action or reusable Nit is held. Request merge with verdict ready.


## 2026-11-16 merge wake=red

Attempt: `af839ab1-c653-46a7-bed9-c9ea851657de`. Rebase target/base: `69d408c76404306afa6c69e50b438fae562dfddd`. Rejected/tested head: `6e21e72faf420305a49db80ef05ba8e9bd2b586f`, tree `c4fc1fb0b12b47db3a32fd5b041911be2d15e4f3`. The command already applied the top, with no rebase movement. Worktree HEAD still matches that top and is clean. No fetch, rebase, commit, push or live/paid operation was run by B.

### Failed merge command

Land-run verify: `akrogon verify --attempt af839ab1-c653-46a7-bed9-c9ea851657de`, run `86c23309-07f7-408b-b866-5126521652e6`.

The run record `/home/ivan/.akrogon/verify-passes/86c23309-07f7-408b-b866-5126521652e6/record.yaml` records the actual configured command and arguments: **`bun run framework:verify`**. Its status is 1. Kept output: `implementation/check-verify-1794850262397-3927206.log`, read through `akrogon log`. It completed with the runner's own summary and final exit, rather than being killed or timed out. The hook runner reported 5289 pass, 9 skip, 2 fail across 348 files. The wrapper ended with `error: script "framework:verify:core" exited with code 1` and `error: script "framework:verify" exited with code 1`.

### M1: Leaf-caused manifest-vocabulary failure

Real source: this leaf adds `inputs.optional.head_terms` with `type: object` in `.claude/skills/arch-research-keywords/SKILL.md:32`. `validate-handoff-schema.test.ts:1990-2002` scans the live manifests and compares object inputs to its catalog. The added `arch-research-keywords:head_terms` entry is not listed. That surface is absent at base, and the leaf changes it directly.

Failing output (kept log lines 9358-9376):

```text
error: New type: object manifest inputs (retype to path or catalogue the debt):
arch-research-keywords:head_terms
Expected: []
Received: ["arch-research-keywords:head_terms"]
(fail) input-manifest-vocabulary > live manifests carry no unlisted type: object inputs
```

This configured red blocks merge even though the leaf's spine and cheap checks pass. The current brief/design explicitly require the mapping input, so B does not silently change the locked interface or alter a test expectation at merge. A must reconcile the interface with the framework's vocabulary policy, citing the approved input contract if correcting its test catalog. This is outside B's allowed mechanical merge repairs.

Suggested narrow reproducer for A (not run by B at merge):

`akrogon run-check --name merge-object-input -- bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts -t 'live manifests carry no unlisted type: object inputs'`

A must retain red evidence on the rejected head, then green evidence after its scoped repair, with the rejected/run base and head and exact commands in implementation/report.md. Do not reproduce the whole merge suite through run-check.

### M2: Separate lesson-retirement failure, likely inherited

Failing output (kept log lines 4787-4800):

```text
error: LESSONS.md must no longer name the fixed-list history file
Expected: false
Received: true
(fail) skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied
```

The test is `.claude/hooks/tests/skills-typecheck-switch.test.ts:58-63`. It reads the checked-out `learnings/LESSONS.md` and finds `learnings/history/2026-11-13-skills-typecheck-fixed-list.md`. The exact line is present at base `69d408c764` (line 291), and neither the test nor that lesson/history path changes in this leaf. This supplies no plausible leaf cause for this individual failure. No completed base run was performed in this pass, so it is not waived or claimed as an independently proven known-red.

Suggested narrow diagnostic for A:

`akrogon run-check --name merge-lesson-retirement -- bun test --isolate ./.claude/hooks/tests/skills-typecheck-switch.test.ts -t 'the fixed-list lesson is retired and its history records Applied'`

Follow the lifecycle's retry/base-judgment rule for an unrelated red rather than deleting an expectation or claiming it passed. The merge command as a whole is not eligible for the no-leaf-cause retry/known-red path while M1 is present: its diff has a concrete cause for one of the two failures. B therefore does not rerun the full suite on the unchanged known-leaf-red head.

### Disposition

The earlier ready verdict covered the reviewed implementation and its current planned/cheap proofs. The full merge suite exposes M1, so the leaf is not merge-ready. Under merge-issue Shared endings and its rule that B corrects no test expectation at merge, route to `check.fix` for A with this attempt. Both red outputs and the rejected base/head are recorded above. No operator action is required and no push occurred.


## 2026-11-16 check.review after red-merge repair (round 2)

Verdict: **ready** for another merge attempt. M1 is resolved. M2 is an independently reproduced base red, not a passing merge check.

Prior reviewed/rejected head: `6e21e72faf420305a49db80ef05ba8e9bd2b586f`, rejected run `86c23309-07f7-408b-b866-5126521652e6`, old attempt `af839ab1-c653-46a7-bed9-c9ea851657de`. Prior and handed-off base: `69d408c76404306afa6c69e50b438fae562dfddd`. Reviewed head: `d35f2003ad4eb663ebe787ae73ada591b268eaa6`.

Read the current brief, design's locked optional mapping contract, plan including the new round-2 note, implementation/report.md round 2 and prior merge findings. Only one commit changed after the rejected top: d35f2003ad adds the exact `arch-research-keywords:head_terms` entry and its source comment to the existing KNOWN_OBJECT_INPUT_DEFECTS set. It changes no product code or other expectation. The existing catalog supports design-approved inline inputs, as its analytics-requirements entry already demonstrates. The current skill's `head_terms` input and the design agree. No documented runtime behavior changed.

Computed the refresh comparison with `akrogon run-check --name b-review-m1-range -- git range-diff 69d408c764..6e21e72faf 69d408c764..d35f2003ad`: `check b-review-m1-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-intent-geo/implementation/check-b-review-m1-range-1794850607283-66054.log`, read back with akrogon log. All 20 prior commits are unchanged and d35f2003ad is the sole added commit. No main commits or conflict resolutions enter the repair review. Worktree remains clean.

### Red-merge evidence and M1 judgment

The report names the rejected command `bun run framework:verify`, its two failing tests and output reference, rejected base/head, exact narrow reproducing/rerun command and repaired base/head. This satisfies the red-merge handoff record requirement without rerunning the whole merge suite through run-check.

Narrow command and arguments on both heads:

`bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts -t 'live manifests carry no unlisted type: object inputs'`

Read back the saved logs with akrogon log:

- `check merge-object-input: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-intent-geo/implementation/check-merge-object-input-1794850408591-50167.log` on rejected head 6e21e72faf: one failing test, reporting the exact new uncatalogued input.
- `check merge-object-input-rerun: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-intent-geo/implementation/check-merge-object-input-rerun-1794850501499-53222.log` on d35f2003ad4eb663ebe787ae73ada591b268eaa6: 1 pass, 0 fail, 297 filtered, 2 assertions. It is the same command and scope after the final edit.
- `check merge-handoff-schema-file: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-intent-geo/implementation/check-merge-handoff-schema-file-1794850449943-51030.log`: 298 pass, 0 fail, 1418 assertions for the entire changed test file. The final narrow run is later than this and confirms the committed catalog change.
- Configured `akrogon verify` on d35f2003ad4eb663ebe787ae73ada591b268eaa6: cheap exit 0 in `implementation/check-cheap-1794850522611-53369.log`, read back and corroborated by the timing ledger. This is the leaf's configured verification, not a green full merge suite.

The expectation change has a real cited source: the brief Pins input and design.md:371 explicitly require an optional service-to-term mapping. Its preexisting absence from the catalog contradicts that approved outcome. The scope remains the one named catalog entry, so neither a broad allow-list nor a disabled assertion is introduced. The stale-catalog assertion still runs. No proof command changed and no equivalence exception is needed.

### M2 head/base completeness and causal-fit judgment

Read these three narrow logs whole through akrogon log:

- head `implementation/check-merge-lesson-retirement-1794850408719-50249.log`, exit 1;
- unchanged-command retry `implementation/check-merge-lesson-retirement-retry-1794850456220-51536.log`, exit 1;
- base 69d408c764 `implementation/check-merge-lesson-retirement-base-1794850465917-52185.log`, exit 1.

All end by Bun's own summary, with one real test title failing: `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`. All show the same first assertion, expected false/received true for the same history filename, with 0 pass, 3 filtered, 1 fail and no timeout/crash. The repaired head changes only the other test's object-input catalog, and the entire leaf changes neither this test nor learnings. I agree with the outside-checks base-red judgment: the failure is inherited and unrelated to the leaf. No incomplete run or automatic name-only match is being accepted.

A's report records the existing covering report https://github.com/Tamdoma/tamdoma-framework/issues/640 found through seed-issue. The finding was not silently discarded. This review does not claim M2 passed or clear the full merge receipt. At merge, the full configured command must still receive the lifecycle's retry/known-red disposition under its new attempt if it stays red.

### Retained proofs and trailer judgment

The earlier 43-test spine proof remains current: the repair changes no input, helper, fixture, script, config or lockfile exercised by it. No new capture is needed or launched. Six of six model runs and $2.61 / 34 requests remain counted, unchanged. B launched no covered operation and made no code/test edits or commits.

No AREA.md, docs, fixture, config, lockfile or lesson change occurs in this repair range. No new Fix, operator action or reusable Nit was found. Earlier product findings remain resolved. This review does not extend the earlier diff review.

The sole new Test-Change trailer is accepted against the locked optional mapping source and actual M1 merge failure, with the verified narrow red-before/green-after evidence above:

```text
d35f2003ad test: catalogue the keyword head_terms mapping input as approved object debt
Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts adds arch-research-keywords:head_terms to KNOWN_OBJECT_INPUT_DEFECTS; design.md:371 locks the SKILL.md input head_terms as an optional inline mapping of service to term (brief line 19), so the merge run af839ab1 red "New type: object manifest inputs" is catalogued debt, not a retype; no other expectation changed
```

### Disposition

Return to merge with verdict ready. M1 is corrected and the leaf's configured checks pass. M2 remains explicitly recorded as a base-red condition for the merge seat's configured-suite judgment, not a new leaf Fix.


## 2026-11-16 merge attempt fb2aa74e, inherited-red path

Attempt `fb2aa74e-0082-49f6-96e8-dccfca8bc321`, applied top/HEAD `d35f2003ad4eb663ebe787ae73ada591b268eaa6`, tree `ab9510c5b729eee559259d5e63a60bfc17de8dd6`, built on `69d408c76404306afa6c69e50b438fae562dfddd`. Worktree clean. Re-read merge-issue/lifecycle rules, current brief/design input and geo contracts, plan notes, implementation report round 2 and review dispositions. No product change, fetch or rebase is needed.

Land-run verify `6803ad2d-f204-45b1-8a47-b0116a681f37` ran `bun run framework:verify` and exited 1. Read its kept `implementation/check-verify-1794851289971-67384.log` with akrogon log. The hook summary is 5290 pass, 9 skip, 1 fail across 348 files, and the command completes with framework:verify:core/framework:verify exit 1 after 600.89 s. The only failure is `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`, expected false/received true for the still-listed history filename. M1's object-input failure is gone.

The leaf changes neither this test nor learnings, and the reviewed narrow head/retry/base logs already show this failure inherited from base. The configured whole-command result still needs its own receipt/judgment. Launching the lifecycle's one unchanged-head retry: `akrogon verify --attempt fb2aa74e-0082-49f6-96e8-dccfca8bc321`. No covered API/model operation is launched by this seat.

Completion-owner preparation: read all six epic leaf briefs (business-facts-records, dataforseo-keyword-commands, keyword-research-skill, keyword-intent-geo, competition-read-skill and ia-skill-revamp). The keyword changes are the prerequisite for the remaining competition and IA leaves. No completion broadcast is warranted unless the final phase command prints its completion-owner line.

Inherited-red intake preparation: inspected skills-typecheck-switch.test.ts, its LESSONS.md input and the linked Applied history. Neither these paths nor package.json is changed by this leaf. Root akrogon.yaml routes intake to Tamdoma/tamdoma-framework. Both required read-only lookups succeeded (own reports created since 2026-11-14, all states, limit 20; `fixed-list lesson`, all states, limit 5). Open #640 covers the same resurrected active lesson and exact failing test, confirmed from its body. Final filing disposition awaits the configured head/base judgment.

The unchanged-head retry completed red: verify pass `3910c3e0-ab27-4ef5-8d98-69894d3eeaf4`, command run `2842d694-4f60-454c-9838-f5f90f571a07`, exit 1, kept log `implementation/check-verify-1794851956535-382069.log` read back with akrogon log. `bun run framework:verify` again has only M2 (`skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`), expected false/received true at line 63. Hooks: 5290 pass, 9 skip, 1 fail, 5300 tests/348 files, normal runner summary in 135.56 s; rest-b completed in 591.54 s and framework:verify exited 1 by its own verdict. HEAD remains d35f2003ad4eb663ebe787ae73ada591b268eaa6, base 69d408c76404306afa6c69e50b438fae562dfddd. No timeout, kill or crash is shown.

Launching required configured whole-command comparison on that unchanged head: `akrogon verify --attempt fb2aa74e-0082-49f6-96e8-dccfca8bc321 --known-red`. Acceptance remains pending personal head/base log review.

Additional retry read-back confirms all 27 `stage 2: phrases` tests passed, including the leaf's named kig criteria; hook assertions total 46628. The prior dedicated IA spine proof remains 43 pass, 0 fail, 5005 assertions on the same product/recording inputs. The full-suite failure therefore does not substitute for or block a leaf done-criterion proof. No configured command is reported blocked or omitted in this merge receipt.

### Configured known-red judgment: accepted

`akrogon verify --attempt fb2aa74e-0082-49f6-96e8-dccfca8bc321 --known-red` exited 0 and printed `verify known-red d35f2003ad4eb663ebe787ae73ada591b268eaa6: pass`. It compared completed head pass `3910c3e0-ab27-4ef5-8d98-69894d3eeaf4` with base pass `26095d82-7d20-4fe7-9e81-2766f74be709`, whose record names `compares: 3910c3e0-ab27-4ef5-8d98-69894d3eeaf4`. Both run records are completed (`pending: false`) and invoke exactly `bun run framework:verify`, merge scope. Base SHA is `69d408c76404306afa6c69e50b438fae562dfddd`, tree `0846741c29ac26a8dda8a6b22bcacffccb49dcb5`. Head and tree are unchanged.

Read back base `implementation/check-verify-1794852608414-687424.log` with akrogon log. Base command exit 1, hooks 5276 pass / 9 skip / 1 fail, 45041 assertions, 5286 tests across 348 files, normal hook summary in 133.54 s; rest-b completed in 598.73 s, then framework:verify:core/framework:verify exited 1. The base's only distinct failed test is the same real title: `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`, expected false/received true at test line 63. The completed head log shows that same sole failure. No command was killed, timed out or crashed.

I agree with this named-test comparison in substance: the assertion reads the same active lesson entry on head and base, and both the test blob (`adffdf01f3b934f0fd0725f217b42a5b1deac25f`) and LESSONS.md blob (`3b0c378a82cef14cbf8324f7e7ce588bf685637c`) are identical between them. The leaf changes neither file, the linked Applied history nor package.json. No plausible leaf cause remains. The leaf's own completed proofs pass independently as recorded above. No blocked command is claimed passing. This accepts the configured known-red receipt, not the failing test as green.

Lifecycle filing reused the successful duplicate lookups and inspected open #640, which covers the same resurrected retired lesson and exact assertion. No post or extra proof run was needed.

Last operation: found report https://github.com/Tamdoma/tamdoma-framework/issues/640
Next: none existing report found

Proceeding to `akrogon phase keyword-intent-geo merged --slot B --check --attempt fb2aa74e-0082-49f6-96e8-dccfca8bc321`, with all six completion-owner briefs already read. No merge-seat product changes, paid operations, new resources or scoped commits were needed.

`merged --check` for attempt fb2aa74e-0082-49f6-96e8-dccfca8bc321 returned exit 0, `ok`, on d35f2003ad4eb663ebe787ae73ada591b268eaa6. The tested-head and Test-Change gates are accepted. Running the command-owned final merge/push for that tested head.

### Final merge outcome

`akrogon phase keyword-intent-geo merged --slot B --attempt fb2aa74e-0082-49f6-96e8-dccfca8bc321` exited 0 and printed:

```text
moved merged
deployed 69d408c76404..d35f2003ad4e
```

The tested head was pushed by the lifecycle command and the leaf moved to merged. This call printed no `issue complete` or `epic complete` line, so no completion-owner broadcast applies. No manual push, fetch, rebase or merge repair was performed. The two check terminals started in this pass were removed after their completed results were read.
