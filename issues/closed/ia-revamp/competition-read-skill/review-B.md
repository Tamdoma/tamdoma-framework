# Review B: competition-read-skill

- Phase: initial check.review, slot B, 2026-11-17 (Europe/Zagreb).
- Base: `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`.
- Reviewed head: `bb209d4fef2841c263b2bcff6f34fc9d0ad87238`. This has the same tree as `265b59f14a` (the last commit is trailer-only).
- Verdict: **fix**.
- Reviewed the whole initial diff against brief criteria 1–12, the binding design including PM8–PM10, plan decisions and amendments, implementation report, and the live source contracts. No product edits or commits. No peer review was read and no peer was contacted.

## Fixes

### F1 (P2): page-2 result positions collapse into the page-1 range

- Location: `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts:392` (`buildRead`), with the same incorrect expectation at `.claude/hooks/tests/ia-spine.test.ts:1801`.
- Actual source: the committed final Buffalo capture 18, recorded from Google on `10785ae747`, specifically `reads/buffalo/run/reads/buffalo-new-york-united-states--bed-bug-exterminator.yaml`. The browser extracted seven organic results on page 1 and then navigated to the planned `&start=10` URL for page 2. Its first page-2 result is saved as `{position: 8, page: 2, host: yelp.com, ...}`. This is representative recorded Google output, not a manufactured input. The same defect occurs in 39 of the 44 current saved reads across Buffalo, national and e-commerce.
- Trace: `save-page.ts` → `buildRead` concatenates both pages → `items.map(... index + 1 ...)` numbers page 2 after the number of extracted page-1 results. The page boundary does not contribute its ten-position offset.
- Consequence today: the committed evidence and every new read with fewer than ten extracted page-1 results assign page-1-range positions to page-2 results. The saved rank is wrong even though `page` still identifies its source page. The design explicitly defines page 2 as positions 11–20 (binding signposts S1), and the brief's saved-data contract requires ordered result positions 1–20. These positions are also the fixed read+position references supplied to IA marks. The current criterion-3 test asserts the compacted sequence, so the green replay preserves this error.
- Evidence: `check review-b-page-two-position: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/competition-read-skill/implementation/check-review-b-page-two-position-1794872940070-3881812.log`, read back with `akrogon log`. It asserts position 11 on that actual first page-2 result and fails `8 !== 11`. `check review-b-saved-contracts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/competition-read-skill/implementation/check-review-b-saved-contracts-1794872863253-3879826.log` lists every affected current read.
- Required outcome: number each page in its own range (page 1: 1–10, page 2: 11–20), keep titles aligned with results in result order, and correct the affected saved evidence and assertions using the recorded Google output as the source. Include a case with fewer than ten page-1 results. No read key needs renaming or deletion.
- Repair split: correcting the existing contiguous-position expectation and recorded fixture expectations is an exception assigned to A by check-issue's repair rules. B must not silently rewrite those expectations. The `titles[result.position - 1]` use in the criterion-7 test must also respect the contract that titles follow result-array order once positions have gaps.

## Verification and proof audit

- Retained implement evidence: `check spine-after-c3-fix: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/competition-read-skill/implementation/check-spine-after-c3-fix-1794872476800-3791906.log` (56 pass, zero fail), read back. This is after the latest changes to `ia-spine.test.ts` and all inputs it uses. It exercises criteria 2–12, including the actual final Buffalo recording. Its position assertion is the issue in F1.
- Retained configured check: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/competition-read-skill/implementation/check-cheap-1794872521865-3797062.log`, read back. The implementation records `akrogon verify` green at `265b59f14a`; reviewed HEAD has the identical tree. No configured checks, filters, skips, dependencies, or runner configuration were weakened by this leaf. The configured check is `framework:verify:cheap`; it does not include `hooks:selftest`, despite the older plan's parenthetical description.
- Missing current hook proof was recovered during review: the final implement attempt `check-hooks-after-buffalo-r4-1794872485056-3795751.log` says `Script not found "hooks:test"`. The earlier green hook run preceded replacement of the Buffalo hook fixture, so it did not prove that current fixture. I ran the exact planned four test files through the repo's direct Bun runner after the configured locked setup: `bun test --isolate ./.claude/hooks/tests/pretool-personal-browser.test.ts ./.claude/hooks/tests/default-browser-policy.test.ts ./.claude/hooks/tests/browser-hook-registration.test.ts ./.claude/hooks/tests/contracts-verify.test.ts`. Result: `check review-b-hooks: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/competition-read-skill/implementation/check-review-b-hooks-1794872792715-3876815.log`, read back, 69 pass and zero fail. This closes the proof gap, so it is not a separate Fix. It proves criterion 1 with the latest recorded browser input and the additional planned policy, registration and contract cases. This is an ad-hoc typo correction, not a change to a criterion's planned command or scope.
- Plan C11/C12 was added and its tests committed before PM8/PM9 product changes. The report records missing-behavior reds and deliberate breaks. Read back the final C11/C12 green log; the later full spine also passes them. The C12 library test is backed by the real final recording's repeated bounded waits and successful office gaps.
- Test corrections: `4b205db541` follows capture 17's actual bare-wait-line failure while preserving cap and repeat-command assertions. `265b59f14a` selects timestamped assistant tool calls rather than timestamp-less replay blobs; the report's real capture line and deliberate Niagara-gap break support it. Neither weakens the named wait or office-gap outcomes. Other removed checks are the expressly retired two-run stability and town-read scenarios (read-scope F9/F10).
- `review-b-page-references` compared shared read-page membership in the real pre-provider-marking and current Buffalo plans and found no mismatches among unchanged ids. No additional finding is made from that inquiry.
- F1's red is caused by this leaf's new `buildRead` behavior, so it is not a known-red/base issue. No killed or incomplete run is counted as proof. No full merge suite was run.

## Documentation and integration

Opened `docs/reference-index.md`, the affected area entry points, `.claude/docs/browser-default.md`, `.claude/agents/README.md`, the skill and every new subroutine, the fixture README/stage table, and all three changed blueprint phases and transitions. The hook exception and the `general-purpose` refusal match the live hook and recorded-input tests. Blueprint phase order, routes and handoff resolution are covered by the passing tests and real captures. The new report/parser keeps superseded files outside current evidence, rejects unknown framework-written keys with the owning-step hint, and still parses the old optional-titles read. No `AREA.md` was changed or deleted, so no changed-area path-list command is applicable.

## Grant and recording audit

- This review launched no paid model, Google load, or other covered operation.
- Audited count lines against capture receipts and `issues/timings.jsonl`: 19 capture launches are recorded, of which the immediate dirty-worktree preflight never reached a paid session. The remaining 18 sessions match grants[0]'s count 18/30. The reboot-interrupted attempt has its existing nonblank `cleared-9eaebaae-839f-4da3-a02a-4661dd6e536c.md`, which I read. It is incomplete evidence, not a successful proof.
- grants[1] totals 381/1200 loads in the implementation's running ledger, including diagnostic/door loads and incomplete attempts. The post-cut captures add 10 + 12 + 66 + 44 + 66 = 198 to the established 183. No unexplained paid activity or unwarned overrun was found. Retained fixtures and deletion fixtures are empty in readiness.
- Independently recounted unique browser tool ids in all final transcripts: Buffalo 66 loads/33 saved reads, national 10/5, e-commerce 12/6. They match each `meta.json`. Receipt: `check review-b-recording-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/competition-read-skill/implementation/check-review-b-recording-audit-1794872849831-3879449.log`, read back. Buffalo's source revision is the checksum/bounded-wait head, and the run has no resume or reused old Buffalo read. National/e-commerce retain their pre-checksum recordings under explicit plan D24.

## Operator actions

None.

## Nits

None held by B.

## Test-Change trailer audit

The complete `Test-Change:` list from `d402d72d5a3a340332ac8ca40f5bb4fa532170fe..bb209d4fef2841c263b2bcff6f34fc9d0ad87238` follows, grouped by commit. The path classification was checked against the installed akrogon repository's `src/test-files.ts` (test/fixture path segments and test basenames). Trailer-only commits are evidence references, not product or test changes. New tests need no pre-existing source. Every existing expectation or fixture change was judged against its cited brief outcome or real output, with the exception in F1 for the newly introduced incorrect rank expectation.

### `31b72793e2` test: add competition-read-skill criterion tests

Accepted: adds criterion tests without changing the existing stage-1/stage-2 expectations. The new contiguous-position assertion is independently rejected in F1.

```text
Test-Change: .claude/hooks/tests/pretool-personal-browser.test.ts competition-read-skill criterion 1: adds arch-competition-reader allow and other-caller deny cases; existing cases unchanged
Test-Change: .claude/hooks/tests/ia-spine.test.ts competition-read-skill criteria 2-7: adds the stage 3 reads describe block and dump import; existing stage 1 and 2 expectations unchanged
```

### `674a640561` test: give the crowded Buffalo office enough services to pass the read limit

Accepted: the cited committed Buffalo read count proves that eight extra services could not cross the then-configured cap. This makes the intended cap case reachable.

```text
Test-Change: .claude/hooks/tests/ia-spine.test.ts the committed Buffalo phrases give 13 reads at the Buffalo place (home plus 12 services, hubs share the city queries); 8 extras make 21, under floor(50/2)=25, so the service_limit case could not happen; 16 extras make 29
```

### `0594ed8fb1` feat: add reads capture driver

Accepted: adds the planned reads-stage documentation and stage row, leaving earlier stages unchanged.

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/stages.json competition-read-skill criterion 7 and plan U5: appends the stage 3 reads row; stages 1 and 2 unchanged
Test-Change: .claude/hooks/tests/fixtures/ia-spine/README.md competition-read-skill plan U5: adds the stage 3 reads section; stages 1 and 2 text unchanged
```

### `c6cefa411a` fix: allow the Haiku pin in capture consumers

Accepted: the actual first national capture was refused before skill launch because the generated available-model list omitted the required Haiku pin.

```text
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts real output: the national reads capture session 8627eeb7 was blocked by pretool-skill model-not-available because ALLOWED_MODELS (written as availableModels into every capture consumer) lacked claude-haiku-5-5, the arch-extract-competition-data pin; adds it, existing models unchanged
```

### `25db254b71` test: record national competition reads

Accepted: new national recordings sourced from the actual skill capture.

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/meta.json real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/log.md real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/reads-plan.yaml real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/reads/united-states--construction-payroll-services.yaml real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/reads/united-states--employee-onboarding.yaml real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/reads/united-states--payroll-processing-for-restaurants.yaml real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/reads/united-states--payroll-services-for-small-business.yaml real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/reads/united-states--payroll-tax-filing.yaml real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/report.yaml real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/captures/posttool-toolu_01UVfF1vFypp14mTJdVWurpA.json real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/captures/pretool-browser.json real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/captures/pretool-toolu_01UVfF1vFypp14mTJdVWurpA.json real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/captures/subagentstop-a9bb50c6411a8df7e.json real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/claude-result.json real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/draft-report.json real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/handoff.json real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/operator-values.json real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/session.json real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/transcript-child.jsonl real output of capture-reads.ts --case national (run 52e2f10f, session d3c6e942, 10 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
```

### `1af28f2070` test: record ecommerce competition reads

Accepted: new e-commerce recordings sourced from the actual skill capture.

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/meta.json real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/log.md real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads-plan.yaml real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads/united-states--assam.yaml real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads/united-states--black-tea.yaml real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads/united-states--earl-gray-black-tea.yaml real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads/united-states--green-tea.yaml real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads/united-states--matcha.yaml real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads/united-states--sencha-green-tea.yaml real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/report.yaml real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/captures/posttool-toolu_01CuSwFNJt6qStuFwLizqbCF.json real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/captures/pretool-browser.json real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/captures/pretool-toolu_01CuSwFNJt6qStuFwLizqbCF.json real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/captures/subagentstop-a4a70628e4f7a0de7.json real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/claude-result.json real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/draft-report.json real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/handoff.json real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/operator-values.json real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/session.json real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/transcript-child.jsonl real output of capture-reads.ts --case ecommerce (run 7a45a194, session 69c5206f, 12 Google page loads) for competition-read-skill criteria 5 and 7; new recording, no existing expectation changed
```

### `0f13716087` test: rewrite competition reads stage for the read-scope cut

Accepted: revised criteria 2–10 and read-scope F9/F10 authorize replacing the old stage-3 cases and removing stability/town cases. F1 separately rejects the rank assertion.

```text
Test-Change: .claude/hooks/tests/ia-spine.test.ts brief criteria 2-10 revised 2026-11-16 (read-scope F2-F11, data-format FS3/G7): old two-run stability and office-town footer case deleted per read-scope F9/F10, criterion numbers and raw page format updated, new cases added
```

### `7f7890c407` chore: cite the regenerated context-loading coverage row

Accepted: regenerated coverage row for the new skill, not a weakened expectation.

```text
Test-Change: .claude/hooks/tests/context-loading-coverage.md one row added for the new arch-extract-competition-data skill, regenerated by scan-context-loading.ts in ad17346ebf (first plan U3); no existing row changed
```

### `22b40f35b0` chore: cite the added competition reads test inputs

Accepted: citations for the new old-shape compatibility fixture and capture driver.

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/fbb9743a0c/united-states--payroll-tax-filing.yaml new old-shape input for criterion 10, copied byte for byte from fbb9743a0c (saved read without titles)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts recording driver added in 10a7480a94 (first plan U5, D15); no proof expectation in it
```

### `052b9e11ff` test: loop the criterion 2 page check with for-of for lint

Accepted: forEach-to-for-of fixes the actual lint failure without changing assertions.

```text
Test-Change: .claude/hooks/tests/ia-spine.test.ts criterion 2 page check rewritten from forEach to for-of after bun run lint (biome useIterableCallbackReturn) failed on it; no expectation changed
```

### `b1dec2eeb7` chore: reads capture driver resumes a stopped Buffalo run

Accepted: the explicit read-scope and D15 decisions replace the old second-run driver with CAPTCHA resume tooling and update provenance.

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts recording driver: buffalo-rerun removed, stopped runs kept, --resume added (read-scope F9/F10, plan D15); no test expectation
Test-Change: .claude/hooks/tests/fixtures/ia-spine/README.md stage 3 text for the read-scope cut (plan D15)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/stages.json stage 3 provenance for the read-scope cut (plan D15); mode and name unchanged
```

### `1aabdbeede` test: re-record national competition reads for the read-scope cut

Accepted: the real read-scope national capture replaces stale recordings under the new plan; obsolete recorded session identities are removed as part of that replacement.

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/meta.json real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/log.md real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/reads-plan.yaml real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/reads/united-states--construction-payroll-services.yaml real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/reads/united-states--employee-onboarding.yaml real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/reads/united-states--payroll-processing-for-restaurants.yaml real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/reads/united-states--payroll-services-for-small-business.yaml real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/reads/united-states--payroll-tax-filing.yaml real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/report.yaml real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/captures/posttool-toolu_01RHPQ9GqQSXqDM5Pw9hFySM.json real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/captures/posttool-toolu_01UVfF1vFypp14mTJdVWurpA.json real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/captures/pretool-browser.json real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/captures/pretool-toolu_01RHPQ9GqQSXqDM5Pw9hFySM.json real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/captures/pretool-toolu_01UVfF1vFypp14mTJdVWurpA.json real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/captures/subagentstop-a27f2124cf4e83d49.json real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/captures/subagentstop-a9bb50c6411a8df7e.json real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/claude-result.json real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/draft-report.json real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/handoff.json real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/operator-values.json real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/session.json real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/session/transcript-child.jsonl real output of capture-reads.ts --case national (run 4e4ba267, session afe60221, 10 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
```

### `bdcd8693c5` test: re-record e-commerce competition reads for the read-scope cut

Accepted: the real read-scope e-commerce capture replaces stale recordings under the new plan; obsolete recorded session identities are removed as part of that replacement.

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/meta.json real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/log.md real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads-plan.yaml real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads/united-states--assam.yaml real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads/united-states--black-tea.yaml real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads/united-states--earl-gray-black-tea.yaml real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads/united-states--green-tea.yaml real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads/united-states--matcha.yaml real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads/united-states--sencha-green-tea.yaml real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/report.yaml real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/captures/posttool-toolu_01CuSwFNJt6qStuFwLizqbCF.json real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/captures/posttool-toolu_01QFRdL4FTv5EUiGptvZrL6k.json real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/captures/pretool-browser.json real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/captures/pretool-toolu_01CuSwFNJt6qStuFwLizqbCF.json real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/captures/pretool-toolu_01QFRdL4FTv5EUiGptvZrL6k.json real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/captures/subagentstop-a4a70628e4f7a0de7.json real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/captures/subagentstop-ad2845c650a26493e.json real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/claude-result.json real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/draft-report.json real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/handoff.json real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/operator-values.json real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/session.json real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/session/transcript-child.jsonl real output of capture-reads.ts --case ecommerce (session abdd2338, 12 Google page loads) on the read-scope cut scripts (4 page scripts, titles, built); replaces the pre-cut recording for criteria 7 and 9
```

### `5dfc3c6129` fix: count each Google load once in the reads capture driver

Accepted: repeated identical tool-use ids in the real transcript explain the load overcount; deduplication counts actual navigations once.

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts googlePageLoads dedupes tool_use ids; real source: Buffalo session 91f6f1ac transcript has 66 browser_batch ids and 6 api-request-blob repeats (72 counted); recording tooling, no test expectation
```

### `767b8fd7f3` test: record the old-head Buffalo competition reads

Accepted: the actual old-head Buffalo capture is retained in git history as PM5/then-PM10 require. It is not used as final success evidence.

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/meta.json real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/log.md real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads-plan.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--bed-bug-control.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--bee-exterminator-near-me.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--carpenter-ant-control.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--cockroach-exterminator.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--exterminator-and-fleas.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--mosquito-mosquito-control.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--mouse-pest-control.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--pest-and-rodent-control-near-me.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--pest-control-for-rats.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--pest-control.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--wasp-nest-disposal.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--ant-control.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--bed-bug-control.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--bee-and-pest-control.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--bee-wasp-control.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--best-backyard-mosquito-control.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--best-exterminator-for-mice.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--cockroach-exterminator.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--exterminator-and-fleas.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--exterminators-near-me-for-rats.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--pest-and-rodent-control-near-me.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--pest-control.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--24-hour-bee-removal-near-me.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--ant-control.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--bald-faced-hornet-nest-removal.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--bed-bug-control.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--best-mosquito-control.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--best-rodent-control-near-me.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--cockroach-extermination-services.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--exterminator-and-fleas.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--exterminators-near-me-for-rats.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--mice-control.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--pest-control.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/report.yaml real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/captures/posttool-toolu_01CgLJNL64oPvWwtfZ6KQaf4.json real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/captures/pretool-browser.json real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/captures/pretool-toolu_01CgLJNL64oPvWwtfZ6KQaf4.json real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/captures/subagentstop-a60c189d91c472bbc.json real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/claude-result.json real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/draft-report.json real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/handoff.json real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/operator-values.json real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/session.json real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/transcript-child.jsonl real output of capture-reads.ts --case buffalo (session 91f6f1ac, 66 Google page loads) on the read-scope cut scripts; old-head Buffalo capture kept per brief criterion 3 and design PM5
```

### `254cdb2ac4` test: competition reads checksum refusal and bounded wait

Accepted: adds criteria 11/12 and updates the raw-page helper to provide the newly required checksum before product implementation.

```text
Test-Change: .claude/hooks/tests/ia-spine.test.ts adds criterion 11 (page output differing from its page script is refused by save-page with RAW_INVALID, nothing saved) and criterion 12 (one wait-next call under 120 s, wait plus the same command until the office pause has passed) with the runPageScript stub helper and waitStep in CompetitionReadsLib; rawPage now stamps each line with the page scripts' checksum, because brief line 11 makes the save step refuse a line whose checksum does not match; no other expectation changed
```

### `4b205db541` test: criterion 12 wait line carries the run-now instruction

Accepted: the actual capture-17 sleep-140 failure supports the instruction-bearing wait-line correction, while its bounds and repeat-command checks remain.

```text
Test-Change: .claude/hooks/tests/ia-spine.test.ts criterion 12 wait line: expects "wait <seconds> " followed by text instead of exactly "wait <seconds>"; real source: capture 17 reader transcript agent-aa53e83dc77e277e2 at 22:36:50Z prefixed the repeat command with "sleep 140" after the bare wait line; the same-command and sleep-cap expectations are unchanged
```

### `d8e4586169` test: record the Buffalo competition reads on the checksum and bounded-wait head

Accepted provenance: PM10 and D24 require this real full fresh Buffalo capture, which replaces old queries and sessions. Its derived rank values still need correction under F1.

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/meta.json re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/log.md re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads-plan.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--ant-exterminator.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--bed-bug-control.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--bed-bug-exterminator.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--bee-removal-near-me.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--carpenter-ant-control.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--cockroach-exterminator.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--flea-exterminator.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--mosquito-control-near-me.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--mosquito-mosquito-control.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--mouse-exterminator-near-me.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--pest-control-for-rats.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--pest-control.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--rat-exterminator.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--rodent-exterminator.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--wasp-exterminator.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--wasp-nest-disposal.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--ant-control.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--ant-exterminator-near-me.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--bed-bug-control.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--bed-bug-exterminator.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--bee-and-pest-control.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--bee-removal-near-me.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--bee-wasp-control.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--best-backyard-mosquito-control.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--best-exterminator-for-mice.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--cockroach-exterminator.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--exterminator-and-fleas.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--flea-exterminator.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--mosquito-control-near-me.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--mouse-exterminator-near-me.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--pest-control.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--rat-exterminator.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--rodent-control-near-me.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--wasp-exterminator.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--24-hour-bee-removal-near-me.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--ant-control.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--ant-exterminator-near-me.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--bald-faced-hornet-nest-removal.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--bed-bug-control.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--bed-bug-exterminator.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--bee-removal-near-me.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--best-mosquito-control.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--cockroach-exterminator.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--exterminator-and-fleas.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--flea-exterminator.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--mice-control.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--mosquito-control-near-me.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--mouse-exterminator-near-me.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--pest-control.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--rat-exterminator.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--rodent-control-near-me.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--wasp-exterminator-near-me.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/report.yaml re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/captures/posttool-toolu_01CgLJNL64oPvWwtfZ6KQaf4.json re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/captures/posttool-toolu_01NqMDac11ivZJGq1wbUJXEe.json re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/captures/pretool-browser.json re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/captures/pretool-toolu_01NqMDac11ivZJGq1wbUJXEe.json re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/captures/subagentstop-a153f486ba362b403.json re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/captures/subagentstop-a60c189d91c472bbc.json re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/claude-result.json re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/draft-report.json re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/handoff.json re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/session.json re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/transcript-child.jsonl re-recorded by capture 18 on 10785ae747 (provider-marking PM10 F3 option a, plan D24); real Google reads replace the old-head recording
```

### `265b59f14a` test: criterion 3 office gaps read loads from assistant lines only

Accepted: actual timestamp-less replay blobs justify using assistant lines; the office-gap deliberate break still fails.

```text
Test-Change: .claude/hooks/tests/ia-spine.test.ts criterion 3 load times taken from assistant lines; real output: capture 18 transcript line 368 is an api-request-blob replay of tool_use toolu_01QMqQ5nipC8F1NAyWrCKLtm with no timestamp; no bound changed
```

### `bb209d4fef` chore: cite the competition reads product paths changed since the implement record

Informational: cites product-path changes since planning; these paths are not old test files under src/test-files.ts. The commit has no tree change.

```text
Test-Change: .claude/skills/arch-extract-competition-data/SKILL.md read-scope cut description and table row (U7, plan D2, D6); no test expectation
Test-Change: .claude/skills/arch-extract-competition-data/scripts/competition-reads.ts read-scope cut planner, pause, report and strict keys (U6, plan D5-D20); checksum refusal and bounded wait (provider-marking PM8/PM9, plan D22, D23)
Test-Change: .claude/skills/arch-extract-competition-data/scripts/plan-reads.ts read-scope cut planner entry (U6, plan D6, D7)
Test-Change: .claude/skills/arch-extract-competition-data/scripts/report-reads.ts report built date (U6, plan D18)
Test-Change: .claude/skills/arch-extract-competition-data/scripts/save-page.ts 4 page outputs and checksum refusal before any write (U6 plan D9; provider-marking PM8, plan D22)
Test-Change: .claude/skills/arch-extract-competition-data/scripts/serp-js.ts 4 page scripts with titles (U6, plan D9); printed checksum and footer whitespace collapse (provider-marking PM8, plan D22)
Test-Change: .claude/skills/arch-extract-competition-data/scripts/wait-next.ts office pause (U6, plan D17); at most 100 s per call (provider-marking PM9, plan D23)
Test-Change: .claude/skills/arch-extract-competition-data/subroutines/prep/city-reads.md office place reads (U7, plan D6)
Test-Change: .claude/skills/arch-extract-competition-data/subroutines/search/read-google.md 4-script step format (U7, plan D9); checksum re-paste and bounded wait rules (provider-marking PM8/PM9, plan D22, D23)
Test-Change: .claude/skills/arch-extract-competition-data/subroutines/targeted/resume-reads.md operator solves the CAPTCHA, changed head term plans as new (U7, plan D20, N5)
Test-Change: .claude/skills/arch-research-keywords/data/settings.yaml office_pause_seconds and pause source (U6, plan D5)
Test-Change: .claude/skills/arch-research-keywords/scripts/keyword-research.ts SETTINGS_SHAPE gains office_pause_seconds (U6, plan D5)
```


## Phase result

`akrogon phase competition-read-skill check.repair --slot B --verdict fix` exited 0 and printed `moved check.repair`. Reviewed HEAD remained `bb209d4fef2841c263b2bcff6f34fc9d0ad87238`, with a clean code worktree.

## check.repair — 2026-11-17

- Input head remains `bb209d4fef2841c263b2bcff6f34fc9d0ad87238`, identical to the reviewed head. The code worktree is clean.
- Read both reviews for this head. A holds no Fix and three deferred Nits. B-F1 is the only Fix. No operator action is open.
- B repaired no Fix and made no commit. F1 needs a correction to the existing criterion-3 expectation, which explicitly asserts contiguous positions across both pages, plus corrections to derived positions in the recorded read fixtures. This is check-issue's explicit test-expectation exception. A partial product-only change would contradict the existing planned proof, so the complete Fix is handed to A.
- Existing fail-before evidence remains applicable on this unchanged head: `check review-b-page-two-position: 1 implementation/check-review-b-page-two-position-1794872940070-3881812.log` (`8 !== 11` on the actual final Buffalo bed-bug read). The observational audit in `implementation/check-review-b-saved-contracts-1794872863253-3879826.log` identifies the 39 affected current reads.
- Clarification to F1: criterion 7 indexes titles by position only after filtering to page 1. Page-1 positions remain contiguous, so that assertion does not need changing for this repair. Keep titles in result-array order and limit edits to the actual failure.
- No proofs rerun because no product, test, fixture, command or dependency changed. No live or paid operation launched. Grant counts remain 18/30 sessions and 381/1200 Google loads. No missing proof machinery or external dependency prevents the repair.

### Handed to A

- B-F1: correct page-2 positions to 11–20 in `buildRead`, correct the existing contiguous-position expectation and affected derived fixture positions against the recorded Google source, and prove the shorter-page-1 case red before and green after. Exception: correction of an existing test/fixture expectation, assigned to A by check-issue. The existing spine runner and recording inputs are available; the defect is in the product writer, not missing machinery.

### Operator actions

None.

## check.review re-check after A's repair — 2026-11-17

- Verdict: **ready**. B-F1 is resolved. No new Fix, Nit or operator action.
- Prior reviewed base/head: `d402d72d5a3a340332ac8ca40f5bb4fa532170fe` / `bb209d4fef2841c263b2bcff6f34fc9d0ad87238`.
- Handed-off base/head and newly reviewed base/head: `d402d72d5a3a340332ac8ca40f5bb4fa532170fe` / `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`.
- Scope: only `bb209d4fef2841c263b2bcff6f34fc9d0ad87238..48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`, the four repair commits `d4d4534b1e`, `0bbffa71b1`, `e5935cca41`, `48092ce59e`. The report records an unchanged base and no branch refresh, confirmed by the merge-base, so no rebase range-diff is required. This was a check.fix handoff, not a red-merge repair.

### B-F1 resolved

`buildRead` now derives each result's position inside its page before concatenation: page 1 starts at 1 and page 2 at 11. It retains the original result order, titles and failed-read behavior. The added real-CLI regression saves a short page 1 and requires page-2 positions 11–14. The corrected existing criterion-3 assertion checks both pages separately and retains every other recorded-run assertion.

I independently compared all 39 changed read fixtures with the previously reviewed versions, removing only each result's `position` for the comparison. All other parsed data is identical, including result order, host, path, titles, page, query, location and timestamps. All 44 current read files have the correct within-page positions and matching result/title counts. Receipt, read back: `check review-b-f1-fixture-integrity: 0 implementation/check-review-b-f1-fixture-integrity-1794873493036-3909511.log`. The apparent moved blocks in a few textual YAML diffs are diff alignment around the changed position numbers, not moved results.

### Proof and current-head evidence

Read back each cited log through `akrogon log`:

- `check f1-repro-red: 1 implementation/check-f1-repro-red-1794873271044-3889309.log`: the new short-page-1 CLI regression fails with positions 5–8 before the product fix.
- `check f1-positions-red: 1 implementation/check-f1-positions-red-1794873240766-3888540.log`: the corrected existing criterion-3 assertion fails on the real Buffalo bed-bug recording's compacted page-2 positions.
- `check f1-repro-green: 0 implementation/check-f1-repro-green-1794873303585-3890375.log`: the same regression and affected scripted cases pass after the product fix (13 tests).
- `check spine-after-f1: 0 implementation/check-spine-after-f1-1794873340712-3892450.log`: 57 pass, zero fail, including the new regression and criteria 2–12, after the last test/helper and fixture edits. The later fixture commit records that same tested tree, and no test input changed afterward.
- `check cheap: 0 implementation/check-cheap-1794873402062-3896842.log`: the configured check on repaired head `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`, with the report recording `akrogon verify` green for that exact head.

The unchanged hook, policy and registration proof remains `check review-b-hooks: 0 implementation/check-review-b-hooks-1794872792715-3876815.log` (69 pass). The repair touches none of those tests' inputs. No runner, filter, skip, helper guarantee or planned test was disabled. I did not repeat completed suites without a specific concern. The new fixture-integrity proof addresses the only additional concern: preservation of the captured data while correcting derived positions.

### Documentation and grants

The repair changes no documented contract and conforms to the existing design S1 page-2 range. Reopened the skill's read subroutine and the design/brief/plan/report contracts. No documentation or AREA file changed. No new model-facing search input, browser action or Google capture was needed to recalculate positions from the saved page/order data. No paid/live operation was launched by A's repair or B's re-check, and the count remains 18/30 sessions and 381/1200 loads. Raw browser transcripts and their provenance are unchanged. No reusable Nit is held by B.

### Repair Test-Change trailer audit

The complete additional trailers in the repair range follow. They are accepted against the established B-F1 source: capture 18's short page 1 and design S1's page-2 positions 11–20. The new regression adds coverage. The existing assertion and all 39 derived fixture changes correct the demonstrated error, and the independent parsed-data comparison above confirms that no captured result or other evidence was replaced. The product-path trailer is informational under `src/test-files.ts`.

#### `d4d4534b1e` test: page 2 results take positions 11-20 after a short page 1

```text
Test-Change: .claude/hooks/tests/ia-spine.test.ts adds one reproduction case for review B-F1 (real source: capture 18 bed-bug read, first page-2 result at position 8); no existing expectation changed
```

#### `0bbffa71b1` test: criterion 3 expects page 2 positions from 11

```text
Test-Change: .claude/hooks/tests/ia-spine.test.ts criterion 3 positions counted per page (page 2 from 11); source: design S1 (page 2 = positions 11-20), brief saved read positions 1-20, capture 18 bed-bug read saving page 2 from position 8 (review B-F1)
```

#### `e5935cca41` fix: number page 2 competition read results from position 11

```text
Test-Change: .claude/skills/arch-extract-competition-data/scripts/competition-reads.ts buildRead positions per page (review B-F1; design S1 page 2 = positions 11-20)
```

#### `48092ce59e` test: renumber recorded competition read positions per page

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--ant-exterminator.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--bed-bug-exterminator.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--bee-removal-near-me.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--cockroach-exterminator.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--flea-exterminator.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--mosquito-control-near-me.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--mouse-exterminator-near-me.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--rat-exterminator.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--rodent-exterminator.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/buffalo-new-york-united-states--wasp-exterminator.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--ant-exterminator-near-me.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--bed-bug-exterminator.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--bee-removal-near-me.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--cockroach-exterminator.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--flea-exterminator.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--mosquito-control-near-me.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--mouse-exterminator-near-me.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--rat-exterminator.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--rodent-control-near-me.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/niagara-falls-new-york-united-states--wasp-exterminator.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--ant-exterminator-near-me.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--bed-bug-exterminator.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--bee-removal-near-me.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--cockroach-exterminator.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--flea-exterminator.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--mosquito-control-near-me.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--mouse-exterminator-near-me.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--rat-exterminator.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--rodent-control-near-me.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/buffalo/run/reads/sanborn-new-york-united-states--wasp-exterminator-near-me.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads/united-states--assam.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads/united-states--black-tea.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads/united-states--earl-gray-black-tea.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads/united-states--matcha.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/ecommerce/run/reads/united-states--sencha-green-tea.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/reads/united-states--construction-payroll-services.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/reads/united-states--employee-onboarding.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/reads/united-states--payroll-processing-for-restaurants.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/reads/national/run/reads/united-states--payroll-tax-filing.yaml positions re-derived per page from the recorded results (review B-F1; design S1 page 2 = positions 11-20); no other key changed
```


## Merge wake=red — 2026-11-17

- Attempt: `d32e95f0-3a54-469c-811f-4b1135ea5714`; initial verify run `e7d0c5a6-576d-44b1-bec9-135d4a76889e`.
- Applied top and tested head: `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`. Rebase target and recorded built_on: `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`. No new rebase, fetch, code edit or commit by B.
- Failed configured merge command: `bun run framework:verify`, exit 1, `implementation/check-verify-1794874138353-3911160.log`, opened through `akrogon log`.
- Failing units: `hooks:selftest` → `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied` (`LESSONS.md must no longer name the fixed-list history file`, expected false, received true); and `test:satellite-update-discard` → `reject 0.4.0 branch (criteria 3-5) > a crafted intent plus first-site-discarded plus deleted-envelope state reruns without the evidence check and discards only the second site` (5000 ms timeout, returned code -1 instead of 0).
- Initial causal judgment: neither failing test, the fixed-list lesson files, satellite-discard code, their shared skill helpers, package.json, bunfig.toml nor the verification runner changed in this leaf. The lesson assertion reads unchanged static files; the discard test timed out under the full parallel suite. No plausible leaf cause was found. The command ended with its own runner summary. These failures have no cause in the leaf diff and take the mandatory unchanged-head retry before any known-red decision.
- Retry command: `akrogon verify --attempt d32e95f0-3a54-469c-811f-4b1135ea5714` on the same head, result pending.

### Merge retry result and known-red comparison

- Retry run `f44da573-29c6-4d7e-a76e-7b5aadf738f7` completed with its own runner verdict, exit 1, on unchanged head `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`. Command: `akrogon verify --attempt d32e95f0-3a54-469c-811f-4b1135ea5714`, configured command `bun run framework:verify`. Log: `implementation/check-verify-1794874848177-39880.log`, opened through `akrogon log`.
- The satellite-discard timeout did not repeat. The retired-lesson test failed again. A different named test failed: `c3: WebSockets are blocked and listed without contacting their server` in `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts:294`, with `requests: 2` instead of `requests: 0`, although the URL was listed in aborted_requests.
- Read the WebSocket test and its CLI's `context.routeWebSocket` setup. Neither file, any shared form-delivery helper nor its package/runtime configuration is changed by this leaf. No plausible leaf cause was found. This is not yet an agreed base red: a completed same-scope base comparison must cover all named head failures first.
- Started `akrogon verify --attempt d32e95f0-3a54-469c-811f-4b1135ea5714 --known-red`. Comparison result pending. No known-red pass or merge is claimed.

### Completed base comparison: known-red rejected

- Known-red command: `akrogon verify --attempt d32e95f0-3a54-469c-811f-4b1135ea5714 --known-red`, exit 1. Final output: `verify known-red 48092ce59ebf9fe81112fe6fe852aba1ac2d02d6: fail`.
- Completed compared-base run: `1e128a89-a831-43ac-a58b-5569d92d74b2`, SHA `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`, linked by `compares` to head retry `f44da573-29c6-4d7e-a76e-7b5aadf738f7`. Configured command on both: `bun run framework:verify`, merge scope, exit 1. Base log: `implementation/check-verify-1794875489608-348524.log`, read through `akrogon log`.
- Both runs ended with the runner's own summary. All recorded failure names are real test titles. The base failed only `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`. Its WebSocket case passed: `(pass) c3: WebSockets are blocked and listed without contacting their server [3099.10ms]`.
- Causal-fit judgment: **disagree with granting known-red coverage** for the head's configured command. The retired-lesson failure matches, but the head retry's WebSocket failure has no failing counterpart on this completed base run. No leaf cause was found, but that absence does not establish a passing merge check or permit bypassing an uncovered failure.
- The earlier discard timeout did not repeat on the head retry. The later WebSocket failure remains unresolved. The leaf's 57-test spine and its own criteria proof remain green from check.fix; this does not replace the failed merge check.

### Handed to A after red merge

- Rejected head: `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`; rebase target/base: `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`. No rebase conflict, source edit or repair commit occurred at merge.
- Failing command exactly invoked by verify: `bun run framework:verify`. Wrappers and scope: `akrogon verify --attempt d32e95f0-3a54-469c-811f-4b1135ea5714` (unchanged-head retry) and the same with `--known-red` (completed base comparison). Receipt and kept log paths for initial head, retry head and base are recorded above.
- Uncovered unit: package script `test:form-delivery` is `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/`. The failing test is `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts:294`, `c3: WebSockets are blocked and listed without contacting their server`.
- Failing output: expected `{ requests: 0, aborted: ["ws://127.0.0.1:37119/probe"] }`, received `{ requests: 2, aborted: ["ws://127.0.0.1:37119/probe"] }` on the rejected head retry.
- Narrow reproduction command for A on run-check: `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts -t 'c3: WebSockets are blocked and listed without contacting their server'`. Reproduce the rejected-head failure and determine its cause/disposition, recording any product repair's red/green proof or any proof-command correction under the plan.synthesis equivalence rule. The full configured merge suite is not a run-check reproduction command. This handoff does not assert that the narrow case is deterministic or authorize weakening the WebSocket guarantee.
- Existing context for the matched lesson failure: open report https://github.com/Tamdoma/tamdoma-framework/issues/640 covers the resurrected fixed-list lesson mechanism. Read-only searches of the routed repository found that report; no new report, comment, label or closure was made. No base-red coverage was accepted for the configured command, so no new lifecycle base-red filing was made for the unmatched WebSocket failure.
- No push, merged --check, merge-completion claim or broadcast. No new Google/model use. Grants remain 18/30 sessions and 381/1200 loads. No operator action is required for this diagnostic handoff.

## check.review after red-merge diagnostic handoff — 2026-11-17

- Verdict: **ready for a new merge attempt**. No new Fix, Nit or operator action. This is not a green merge verdict or accepted known-red coverage.
- Prior reviewed head, rejected merge head, A's handed-off head and current reviewed head are all `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`. Prior and handed-off base are `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`. The repair range is empty, the worktree is clean, and A records no refresh. There are no added/changed commits, conflict resolutions, new Test-Change trailers, altered runner settings or test expectations to review. No range-diff is required.
- B-F1 remains resolved on the same tree and retains its previously reviewed 57-test spine proof and fixture-integrity audit.

### Red-merge handoff evidence accepted

A's new `implementation/report.md` entry records the failed configured merge command (`bun run framework:verify`), rejected head/base, exact WebSocket failure output and kept head log. It records the narrow rerun command and arguments, rerun head/base and green results. No product repair or proof-command replacement was made, so a new fail-before result for an invented repair is not required. The narrow command is the diagnostic reproduction requested by B, not a replacement for the configured merge suite.

Read all three new kept logs through `akrogon log`:

- `check merge-repro-ws-c3: 0 implementation/check-merge-repro-ws-c3-1794875571973-659003.log`: `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts -t 'c3: WebSockets are blocked and listed without contacting their server'` on `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`, base `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`. One pass, zero fail, 1349 ms.
- `check merge-repro-ws-c3-r2: 0 implementation/check-merge-repro-ws-c3-r2-1794875659445-662995.log`: the identical command, arguments, head and base. One pass, zero fail, 1347 ms.
- `check merge-repro-form-delivery: 0 implementation/check-merge-repro-form-delivery-1794875657959-660088.log`: the complete configured unit `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/`, after configured setup. All 20 cases pass, including WebSockets, in 71.85 s.

The completed merge retry's WebSocket red, completed base run's green WebSocket case and these unchanged-head greens establish an inconsistent test result without a demonstrated leaf cause. No claim is made that the intermittent condition's mechanism was repaired. The prior full merge command remains recorded red and its known-red comparison remains rejected. Narrow greens do not convert that receipt to green or cover the failed command. A new merge attempt must obtain its own valid full merge receipt and any required known-red judgment before push.

### Retained proof and scope

The unchanged source tree retains leaf receipt `5beb0811-eabb-4acf-a24b-c2186fbbfc75` for configured `checks.cheap`, the 57-test spine proof and the 69-test hook/policy proof. The implementation correctly reports the leaf receipt as reused, not as a new green full merge run. No proof input changed, and B reruns no completed proof without a new concern.

No documented behavior changed. No AREA file, documentation, product file, test file, fixture or dependency changed in this pass. No paid model or Google operation occurred. Counts remain 18/30 sessions and 381/1200 loads. No base-red report is filed for the inconsistent WebSocket result. The existing lesson report #640 remains context for the separate lesson assertion. No reusable Nit is held by B.

## Merge attempt a3f00b49 wake=red — 2026-11-17

- Attempt: `a3f00b49-d28d-40aa-8bff-21bc6ba5acbe`; applied top and tested head remain `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`, based on `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`. Clean worktree, no code or integration change, no fetch/rebase by B.
- Land verify run `9f1a6977-c092-4ff9-b0ad-10f6106411cd`, configured command exactly `bun run framework:verify`, merge scope, exit 1; log `implementation/check-verify-1794876374586-667114.log`, read through `akrogon log`.
- The only failure is the real test title `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`. The runner completed with its own summary (hooks: 5309 pass, 9 skip, 1 fail). The previous WebSocket and satellite-discard failures are absent from this new full run.
- The failed lesson assertion reads files unchanged in the leaf, and no plausible leaf cause exists. The same assertion previously failed on the compared base. Follow the mandatory same-scope retry and known-red protocol for this attempt, without treating the earlier rejected coverage as passing.
- Retry command: `akrogon verify --attempt a3f00b49-d28d-40aa-8bff-21bc6ba5acbe`; result pending.

### Unchanged-head retry and base comparison

- Retry run `52edbddd-b581-4c1d-9921-ed9ed3ccd3f1` completed with exit 1 on unchanged head `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`, base `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`. Exact wrapper: `akrogon verify --attempt a3f00b49-d28d-40aa-8bff-21bc6ba5acbe`; configured command: `bun run framework:verify`. Kept log: `implementation/check-verify-1794877034746-979215.log`, read through `akrogon log`.
- The retired-lesson assertion failed again, expected false, received true. A second real test title failed: `dilutor liveness pre-pass > criterion 5: dev_source sends no liveness request; the same URL halts audited`, `.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts:494`. `expect(dilutorHits).toEqual([])` received `["/", "/"]`. Its runner completed with 331 pass, 1 fail across 40 files. Hooks completed with 5309 pass, 9 skip, 1 fail. The full command ended with its own verdict, not a killed process.
- No leaf changes affect dev-render-satellite, hooks scripts, package.json, bun.lock or bunfig.toml. The test's configured dilutor URL uses `/challenge`, whereas the unexpected requests hit `/`; the log does not identify their caller. No plausible leaf cause is established, and no cause or fix for those requests is claimed.
- Started required comparison `akrogon verify --attempt a3f00b49-d28d-40aa-8bff-21bc6ba5acbe --known-red`, base run `bb048465-e094-4859-90af-52dca9270c5e`. Result pending. No passing merge receipt, known-red agreement, push or merge is claimed.

### Completed comparison and check.fix handoff

- `akrogon verify --attempt a3f00b49-d28d-40aa-8bff-21bc6ba5acbe --known-red` exited 1 with `verify known-red 48092ce59ebf9fe81112fe6fe852aba1ac2d02d6: fail`. Completed base run `bb048465-e094-4859-90af-52dca9270c5e` compares head retry `52edbddd-b581-4c1d-9921-ed9ed3ccd3f1`; configured command on both is exactly `bun run framework:verify`, merge scope, exit 1. Base SHA is `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`; rejected head is `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`.
- Base log `implementation/check-verify-1794877678157-1282780.log` was read through `akrogon log`. It fails only `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`. The liveness case passes in 1452.97 ms; its whole unit completes with 332 pass, 0 fail. Hooks finish with 5291 pass, 9 skip, 1 fail. Both full runs end with their runners' own summaries and ordinary exit verdicts. All recorded failure names are real test titles. No blocked commands are recorded.
- Causal-fit judgment: **known-red coverage rejected**. The lesson failure matches on base, but the head retry's liveness failure does not. The absence of a plausible cause in this leaf does not cover that unmatched failure. Existing open lesson report https://github.com/Tamdoma/tamdoma-framework/issues/640 remains context. No new base-red filing is made for a disagreeing configured-command judgment or for the liveness case that passed on base.
- A's narrow reproduction command for run-check is `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts -t 'criterion 5: dev_source sends no liveness request; the same URL halts audited'`. The configured unit is `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/`. Preserve the failed guarantee: dev_source must send no liveness requests. The rejected head received `["/", "/"]` at the empty-hit assertion, despite its manifest citing `/challenge`. Determine the requests' cause/disposition and keep any diagnostic red/green output. A narrow green alone does not repair or replace the full merge receipt. Any product repair needs fail-before/green-after evidence, and any proof-command correction follows plan.synthesis equivalence rules.
- No source, test expectation, fixture, dependency, runner configuration or commit changed in this merge pass. Worktree remains clean at the rejected head. No fetch, rebase, push, merged --check, broadcast, Google operation or paid model operation occurred. Existing leaf proofs remain valid but do not clear the merge red. Grant counts remain 18/30 sessions and 381/1200 loads. No operator action is required for this diagnostic handoff.
- Phase command: `akrogon phase competition-read-skill check.fix --slot B --attempt a3f00b49-d28d-40aa-8bff-21bc6ba5acbe`; observed result: `moved check.fix`. The authoritative state confirms `phase: check.fix`. A owns the diagnostic/repair handoff. Merge did not complete.

## check.review after second red-merge diagnostic handoff — 2026-11-17

Verdict: **ready for a new merge attempt**. No new Fix, Nit or operator action. This verdict does not clear the rejected full merge receipt.

The prior reviewed head, rejected merge head, handed-off head and current head are all `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`; base remains `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`. A reports no refresh, origin/main still names that base, the repair diff and commit range are empty, and the worktree is clean. No range-diff is needed. No new Test-Change trailers exist in the repair range. Earlier trailer judgments and resolved B-F1 retain their reviewed evidence.

A's new implementation report records the failed configured command `bun run framework:verify`, the rejected head/base, the exact liveness assertion and received `["/", "/"]`, the head retry log, and the rerun commands, arguments, head/base and green results. There is no product repair or proof-command replacement, so no invented fail-before repair proof or equivalence correction is required. The report labels the ephemeral-port explanation as an inference, not an observed cause. That explanation is not accepted as a proven diagnosis.

Read both new kept logs through `akrogon log` and matched their completed exit-0 rows in `issues/timings.jsonl`:

- `check merge2-repro-liveness-c5: 0 implementation/check-merge2-repro-liveness-c5-1794877745255-1588883.log`: `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts -t 'criterion 5: dev_source sends no liveness request; the same URL halts audited'`. One pass, four filtered out, zero fail, 5 assertions. Run `74464447-c7f2-4b22-bbe4-eba12dd8c658` completed in 1452 ms. This is the requested narrow diagnostic, not a replacement for a configured merge check.
- `check merge2-repro-render-unit: 0 implementation/check-merge2-repro-render-unit-1794877780875-1589066.log`: full configured unit `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/`. All 332 cases across 40 files pass with 4657 assertions in 35.50 s, including the liveness case in 917.80 ms. Run `5763126d-f06b-4210-9fa6-1d2b839cb960` completed in 35522 ms. A records configured setup before these dependency-using runs.

The failed full head retry, passing full base case and these unchanged-head greens show an inconsistent liveness result with no demonstrated leaf cause. Its mechanism remains unresolved. The previous full merge command and known-red comparison remain failed. A new merge attempt must obtain its own valid full merge receipt and any required head/base judgment before push. No test guarantee, expectation, runner configuration or planned proof changed.

No documented behavior or AREA pointer changed. The unchanged tree retains configured leaf receipt `5beb0811-eabb-4acf-a24b-c2186fbbfc75`, the 57-test spine proof, the 69-test hook proof and B's fixture-integrity audit. No new concern requires repeating those completed proofs. No covered operation occurred, and grant counts remain 18/30 sessions and 381/1200 loads. No reusable Nit is held by B. No base-red filing is made for the inconsistent liveness result.

Phase command `akrogon phase competition-read-skill merge --slot B --verdict ready` returned `moved merge`. This is a new merge handoff, with no push or merge-completion claim from this review.

## Merge attempt 618841aa wake=red — 2026-11-17

- Attempt `618841aa-fb77-4f3f-9c5b-0d3c593128dc` holds applied top/head `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`, base `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`. Worktree clean; no fetch, rebase or code edit by B.
- Land verify run `b2af67ef-3023-428a-bbe5-23fd89972838` ran exactly `bun run framework:verify`, merge scope, exit 1. Log `implementation/check-verify-1794878503964-1608376.log`, read through `akrogon log`. Both named failures repeat from the previous attempt: `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied` (expected false, received true) and `dilutor liveness pre-pass > criterion 5: dev_source sends no liveness request; the same URL halts audited` (`expect(dilutorHits).toEqual([])` received `["/", "/"]` at `dilutor-liveness-prepass.test.ts:494`).
- The satellite runner completed with 331 pass, 1 fail across 40 files; hooks completed with 5309 pass, 9 skip, 1 fail across 348 files. The configured command ended with its own verdict. The leaf diff touches none of the liveness unit, lesson assertion, learnings, package scripts, lockfile or Bun config, and no plausible leaf cause is established. Earlier diagnostic greens and the rejected previous merge receipt do not cover this attempt.
- Required unchanged-head retry started: `akrogon verify --attempt 618841aa-fb77-4f3f-9c5b-0d3c593128dc`. Result pending. No accepted known-red coverage or push.

### Completed retry and base comparison started

- Retry run `2df21640-fa40-42fd-b797-fc3b42250e69` completed, exit 1, with wrapper `akrogon verify --attempt 618841aa-fb77-4f3f-9c5b-0d3c593128dc` and exact configured command `bun run framework:verify`, on unchanged head `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`, base `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`. Log `implementation/check-verify-1794879145142-1918946.log`, opened through `akrogon log`.
- The liveness case passed this time. The lesson assertion failed again. `c3: WebSockets are blocked and listed without contacting their server` failed at `verify-form-delivery.test.ts:294`: expected requests 0, received 2, while both expected and actual aborted URLs were `["ws://127.0.0.1:43405/probe"]`.
- A third real test title failed late in the retry: `about identity titles > criterion 1: 10 sites on a summed-size about pool draw 10 distinct identity titles and distinct slugs, and the preview agrees`, `arch-plan-satellite-network/test/network-plan.test.ts:3012`. Its runner reported a 5000 ms test timeout (5449.31 ms), then an unhandled `ENOENT` while `runPlan` wrote `site-1/01-persona/persona.json.plan-tmp` at `scripts/network-plan.ts:729` from test line 3065. The unit finished with 285 pass, 1 fail, 1 error across 13 files. This error is retained as failure evidence, not ignored because the named-failure parser lists only test titles.
- The full retry ended by its runner's own verdict, not by killing the command. No form-delivery or arch-plan-satellite-network file is changed in the leaf. No plausible leaf cause is established for either additional failure. The timeout is not asserted to prove a product bug, and the unexpected HTTP requests have no proven caller.
- Started `akrogon verify --attempt 618841aa-fb77-4f3f-9c5b-0d3c593128dc --known-red`, base run `d8869beb-66ae-46ac-99b6-04a9321e2f59`. Comparison pending. This attempt must cover its complete retry failure set before any passing judgment.

### Completed comparison: rejected, handed to A

- Command `akrogon verify --attempt 618841aa-fb77-4f3f-9c5b-0d3c593128dc --known-red` exited 1, final verdict `verify known-red 48092ce59ebf9fe81112fe6fe852aba1ac2d02d6: fail`. Completed base run `d8869beb-66ae-46ac-99b6-04a9321e2f59` compares retry `2df21640-fa40-42fd-b797-fc3b42250e69`. Both ran exactly `bun run framework:verify`, merge scope, exit 1. Rebase target/base is `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`; rejected head/top is `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`.
- Read base log `implementation/check-verify-1794879723856-2225204.log` through `akrogon log`. Its only failure is the retired-lesson assertion. The WebSocket case passes in 1714.56 ms and its unit completes with 20 pass, 0 fail. The ten-site about-title case passes in 1292.71 ms and its unit completes with 286 pass, 0 fail, no unhandled error. Hooks complete with 5291 pass, 9 skip, 1 fail. Both full commands finish with their own verdicts. No blocked command is recorded.
- Causal-fit judgment: **known-red coverage rejected**. The head's real WebSocket and about-title test failures have no failing counterpart on base, and the head's later `ENOENT` has no counterpart there either. The matching lesson assertion alone cannot cover the configured command. No plausible leaf cause was found, but no passing merge check is established. Existing lesson report https://github.com/Tamdoma/tamdoma-framework/issues/640 remains context. Disagreeing coverage and green base cases get no new lifecycle base-red filing.
- A's reproductions on run-check, preserving configured arguments and guarantees:
  - WebSocket: `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts -t 'c3: WebSockets are blocked and listed without contacting their server'`.
  - About-title timeout: `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'criterion 1: 10 sites on a summed-size about pool draw 10 distinct identity titles and distinct slugs, and the preview agrees'`. Configured unit: `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/`.
- Diagnose/dispose of both uncovered failures using the kept full-suite evidence, not only the leaf's green spine. The WebSocket condition has now recurred in full merge retries despite narrow greens; its unexpected requests still lack a proven caller. The about-title case times out during its rerun at line 3065, and `resetRoots()` at test lines 354-357 removes the same shared artifact tree for later cases. A should distinguish a slow test and continuing work after timeout from a product allocation defect. That causal distinction is not established by the merge log alone. Any product repair needs fail-before/green-after evidence, and any proof-command correction follows plan.synthesis equivalence rules. Narrow diagnostic greens do not convert the rejected full merge receipt to green.
- No source edit, test expectation correction, fixture change, new commit, fetch, rebase, push, merged --check or broadcast occurred. Worktree remains clean at the rejected head. Earlier leaf proofs remain valid on the unchanged tree. No paid model or Google operation occurred; grant counts remain 18/30 sessions and 381/1200 loads. No operator action is required for this diagnostic handoff.
- Phase command `akrogon phase competition-read-skill check.fix --slot B --attempt 618841aa-fb77-4f3f-9c5b-0d3c593128dc` returned `moved check.fix`; authoritative state confirms `phase: check.fix`. Merge did not complete.

## check.review after third red-merge diagnostic handoff — 2026-11-17

Verdict: **ready for a new merge attempt**. No new Fix or operator action. This does not clear the failed full merge receipt or establish a repaired cause for its intermittent failures.

Prior reviewed/rejected head, A's handed-off head and current head are all `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`, with base `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`. A reports no refresh, origin/main remains that base, the repair diff and commit range are empty, and the worktree is clean. No range-diff is required. No Test-Change trailers were added in this repair range; earlier judgments remain valid. B-F1 remains resolved on its previously reviewed tree and proof.

The report carries the rejected configured command `bun run framework:verify`, head/base, retry log, WebSocket expected/actual counts and the about-title timeout plus later ENOENT. It records the narrow reruns, their arguments, head/base and green results. The full WebSocket reproduction command is retained in the preceding red-merge report section and unchanged in this handoff. No product repair or proof-command replacement occurred, so no new repair fail-before proof or equivalence correction is required. No test expectation, assertion, timeout or runner configuration changed.

Read all three new kept logs through `akrogon log` and confirmed their completed exit-0 timing rows:

- `check merge3-repro-ws-c3: 0 implementation/check-merge3-repro-ws-c3-1794879827395-2528239.log`: `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts -t 'c3: WebSockets are blocked and listed without contacting their server'`. One pass, 19 filtered out, zero fail, 2 assertions; case 1343 ms. Run `8af9ff7a-1f8c-4b68-9121-244e03af12c2` completed in 1381 ms.
- `check merge3-repro-about-title: 0 implementation/check-merge3-repro-about-title-1794879828802-2528430.log`: `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'criterion 1: 10 sites on a summed-size about pool draw 10 distinct identity titles and distinct slugs, and the preview agrees'`. One pass, 108 filtered out, zero fail, 143 assertions; case 1078.59 ms. Run `8111a825-e9f1-4ce3-b861-923df2a9eaf0` completed in 1310 ms.
- `check merge3-repro-network-plan-unit: 0 implementation/check-merge3-repro-network-plan-unit-1794879917256-2528535.log`: full configured unit `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/`. 286 pass, zero fail, 7928 assertions, no error, 88.30 s. The about-title case passed in 1287.52 ms. Run `0abaca5c-d097-427b-91eb-316195a64e0e` completed in 88358 ms. A records configured setup before the dependency-using runs.

These diagnostics establish inconsistent results on the unchanged head, not accepted known-red coverage for the rejected full command. The new leaf-diff search finds no touched form-delivery, dev-render-satellite, satellite-plan, package, lockfile or Bun-config path. The source of the unexpected HTTP requests is still unproven, and the timeout's relationship to the following ENOENT remains a diagnosis to establish. No claim that either mechanism was repaired is accepted. The next merge attempt needs its own valid full merge receipt and any required complete head/base judgment before push.

For aggregate count accuracy, the six recorded head runs contain four runs with unexpected-request failures (f44da573 and 2df21640 WebSocket, 52edbddd and b2af67ef liveness), and two runs with test timeouts (e7d0c5a6 discard, 2df21640 about-title). The report's aggregate frequency sentence is not used as proof or causal evidence; the individual run records above govern verification. This arithmetic does not change the handoff's complete failure output or the rejected coverage judgment.

No documented behavior or AREA pointer changed. Configured leaf receipt `5beb0811-eabb-4acf-a24b-c2186fbbfc75`, the 57-test spine, 69-test hook proof and fixture-integrity audit retain their unchanged inputs. No completed proof is rerun without a new concern. No reusable Nit is held by B, no base-red filing is made for inconsistent results, and no paid model or Google operation occurred. Grant counts remain 18/30 sessions and 381/1200 loads.

Phase command `akrogon phase competition-read-skill merge --slot B --verdict ready` returned `moved merge`; authoritative state confirms `phase: merge`. No push or merge-completion claim is made by this review.

## Merge attempt c86012b0 wake=red — 2026-11-17

- Attempt `c86012b0-1903-4dfb-b167-fdaf0579d387`, applied top/head `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`, base `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`. Worktree clean. No fetch, rebase, source edit or commit by B.
- Land verify run `9fc7de84-6d5a-4990-94de-c08b07c5d647`: exact configured command `bun run framework:verify`, merge scope, exit 1. Log `implementation/check-verify-1794880730477-2543450.log`, read through `akrogon log`. Its only failure is `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`, expected false, received true, at `skills-typecheck-switch.test.ts:63`. Hooks complete with 5309 pass, 9 skip, 1 fail across 348 files. The prior WebSocket, liveness and satellite-plan failures are absent from this run.
- The lesson test, learnings, package scripts, lockfile and Bun configuration are unchanged by this leaf. No plausible leaf cause is established. Prior base logs show the same lesson failure, but previous rejected comparisons do not clear this new attempt.
- Required unchanged-head retry started: `akrogon verify --attempt c86012b0-1903-4dfb-b167-fdaf0579d387`. Result pending. No accepted known-red coverage or push.

### Completed retry; base comparison running

- Retry run `7f95a334-04a9-46a5-8802-7be6113afa7e`, `akrogon verify --attempt c86012b0-1903-4dfb-b167-fdaf0579d387`, completed with exit 1 on unchanged head `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`, base `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`. Configured command exactly `bun run framework:verify`. Log `implementation/check-verify-1794881395830-2879288.log`, read through `akrogon log`.
- Its only failure is the same real lesson test title, expected false, received true. Hooks complete with 5309 pass, 9 skip, 1 fail. WebSocket, liveness and the about-title case pass. The whole configured command ends with its own verdict. No blocked command or unhandled test error is recorded.
- Started `akrogon verify --attempt c86012b0-1903-4dfb-b167-fdaf0579d387 --known-red`, base run `1b7fef07-caca-4b71-95dd-00c46f28d7c6`, comparing retry `7f95a334-04a9-46a5-8802-7be6113afa7e`. Result and causal-fit judgment pending.
- Gathered completion-owner context: `ia-revamp/ISSUE.md` and all seven leaf briefs (business-facts-records, dataforseo-keyword-commands, keyword-research-skill, keyword-intent-geo, provider-marking, competition-read-skill, ia-skill-revamp). No completion is claimed before the merge command's result.

### Completed comparison: coverage accepted

- `akrogon verify --attempt c86012b0-1903-4dfb-b167-fdaf0579d387 --known-red` exited 0 with `verify known-red 48092ce59ebf9fe81112fe6fe852aba1ac2d02d6: pass`. Base run `1b7fef07-caca-4b71-95dd-00c46f28d7c6` completed at SHA `d402d72d5a3a340332ac8ca40f5bb4fa532170fe`, comparing head retry `7f95a334-04a9-46a5-8802-7be6113afa7e` at `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`. Exact configured command on both is `bun run framework:verify`, merge scope, exit 1.
- Read base log `implementation/check-verify-1794881983839-3196363.log` through `akrogon log`. Its only failed title is `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`, expected false, received true, matching the head retry's sole failure. Base hooks finish with 5291 pass, 9 skip, 1 fail across 348 files. Both commands ended with their runners' own verdicts, with no killed run, blocked command or unhandled error recorded.
- B's causal-fit judgment **agrees with known-red coverage**. Every head failure name is a real test title and fails on the compared base. The failed assertion and its history are unchanged in the leaf, and no plausible leaf cause exists. The 57-test spine, 69-test hook proof and fixture-integrity proof still establish this unchanged leaf's own criteria. Coverage does not claim the full command itself became green or that the earlier intermittent failure mechanisms were fixed.

### Lifecycle base-red filing

Seed-issue inspection read `.claude/hooks/tests/skills-typecheck-switch.test.ts` and its referenced `learnings/history/2026-11-13-skills-typecheck-fixed-list.md`. The history records the Applied exit; the failed assertion concerns its resurrection in the index. Root `akrogon.yaml` routes to `Tamdoma/tamdoma-framework`; the failure path exists in this consumer repo, so no akrogon-owner reroute applies.

Both read-only lookups succeeded: `gh issue list -R Tamdoma/tamdoma-framework --state all --author @me --search 'created:>=2026-11-15' --limit 30 --json number,title,state,body` and `gh issue list -R Tamdoma/tamdoma-framework --state all --search 'skills-typecheck-switch lesson' --limit 3 --json number,title,state,body`. The body of open #640 covers the same resurrected retired-lesson mechanism, exact failing command/test and known-red workaround. No duplicate, comment, label or state change was made.

Last operation: found https://github.com/Tamdoma/tamdoma-framework/issues/640
Next: none existing report found

### Merge gate

`akrogon phase competition-read-skill merged --slot B --check --attempt c86012b0-1903-4dfb-b167-fdaf0579d387` returned `ok` for tested head `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6`. Completion-owner briefs were gathered above. No source edit or repair commit occurred; the worktree remains clean, with no new paid model or Google operation. Grant counts remain 18/30 sessions and 381/1200 loads. Proceeding to the command-owned push and phase move under the same attempt.

### Push race: command-owned rebase and required rerun

`akrogon phase competition-read-skill merged --slot B --attempt c86012b0-1903-4dfb-b167-fdaf0579d387` returned `rerun tested=48092ce59ebf9fe81112fe6fe852aba1ac2d02d6 pushed=56d2a89186f800c01114336fdd1d7b22d8d667f8`. It did not print `moved merged` or an owner-completion line. The command rebased the leaf onto advanced origin/main `f215ed5e3c145fa6cd594dda9adf1984365fa99d`, set batch top to `56d2a89186f800c01114336fdd1d7b22d8d667f8`, and requested another verified tree under the same attempt. Worktree clean; B performed no fetch or rebase.

Started required `akrogon verify --attempt c86012b0-1903-4dfb-b167-fdaf0579d387` on this new head. The prior accepted coverage and checked top do not clear a different integration tree. Result pending; no merge completion is claimed.

### Rebased-head red and required unchanged-head retry

The push rebase adds only ten issue-tracking files from main commit `f215ed5e3c`. A direct diff confirms no change in `.claude`, integrations, package.json, bun.lock or bunfig.toml between prior tested head `48092ce59ebf9fe81112fe6fe852aba1ac2d02d6` and rebased head `56d2a89186f800c01114336fdd1d7b22d8d667f8`. Existing leaf proofs retain their inputs, but a merge receipt for the new tree remains required.

Run `576baa0b-5c51-4a17-8475-04aa856fb25b` on `56d2a89186f800c01114336fdd1d7b22d8d667f8`, new base `f215ed5e3c145fa6cd594dda9adf1984365fa99d`, completed exit 1. Wrapper `akrogon verify --attempt c86012b0-1903-4dfb-b167-fdaf0579d387`; exact configured command `bun run framework:verify`. Log `implementation/check-verify-1794882643387-3503457.log`, opened through `akrogon log`. Its only failed title is again the retired-lesson assertion (expected false, received true), and hooks finish with 5309 pass, 9 skip, 1 fail. The full runner ends by its own verdict. No plausible leaf cause exists.

Started the required unchanged-head retry with the same wrapper, arguments and scope on `56d2a89186f800c01114336fdd1d7b22d8d667f8`. Result pending. The initial Herdr terminal-name request was refused for exceeding its name format and launched nothing; the corrected name `competition-merge-r4b` launched one retry. No duplicated verification run or source edit occurred.

### Rebased-head retry complete; new base comparison

Retry run `163630c5-b904-452d-83a2-8c4e8d6f2642` completed exit 1 on unchanged head `56d2a89186f800c01114336fdd1d7b22d8d667f8`, base `f215ed5e3c145fa6cd594dda9adf1984365fa99d`, with wrapper `akrogon verify --attempt c86012b0-1903-4dfb-b167-fdaf0579d387` and configured command exactly `bun run framework:verify`. Read log `implementation/check-verify-1794883237290-3810087.log` through `akrogon log`. Its sole failure remains `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`, expected false, received true; hooks complete with 5309 pass, 9 skip, 1 fail. The complete command ends by its own verdict. No additional failure or unhandled error is recorded, and no plausible leaf cause exists.

Started `akrogon verify --attempt c86012b0-1903-4dfb-b167-fdaf0579d387 --known-red`, comparing this retry with new-base run `6180eef0-52d7-4485-92b8-83c5238bfb6e` at `f215ed5e3c145fa6cd594dda9adf1984365fa99d`. Result pending. No further push or merge-completion claim.

### Rebased-head comparison accepted

`akrogon verify --attempt c86012b0-1903-4dfb-b167-fdaf0579d387 --known-red` exited 0 with `verify known-red 56d2a89186f800c01114336fdd1d7b22d8d667f8: pass`. Base run `6180eef0-52d7-4485-92b8-83c5238bfb6e` completed at `f215ed5e3c145fa6cd594dda9adf1984365fa99d`, comparing retry `163630c5-b904-452d-83a2-8c4e8d6f2642` at head `56d2a89186f800c01114336fdd1d7b22d8d667f8`. Both execute exactly `bun run framework:verify`, merge scope, exit 1.

Read base log `implementation/check-verify-1794883835935-4112332.log` through `akrogon log`. Its sole failed title is `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`, expected false, received true, matching the head's sole real test failure. Base hooks finish with 5291 pass, 9 skip, 1 fail. Both full commands end with their runners' own verdicts and no blocked command or unhandled error recorded. B **agrees with known-red coverage** for this rebased head: every head failure is the same real title on base, the relevant source is unchanged, and no plausible leaf cause exists. This is accepted coverage, not a claim that the full command itself exited green.

The same lesson defect is already covered by open report https://github.com/Tamdoma/tamdoma-framework/issues/640, found through this pass's successful seed-issue lookups and body judgment above. This is one observed defect across both compared bases, so no second report or external change is made. Existing leaf proofs retain their inputs after the issue-files-only rebase. The completion owner's seven briefs were gathered and are unchanged by that rebase. Worktree clean; no B repair commit or paid/live launch.

`akrogon phase competition-read-skill merged --slot B --check --attempt c86012b0-1903-4dfb-b167-fdaf0579d387` returned `ok` for rebased tested head `56d2a89186f800c01114336fdd1d7b22d8d667f8`. Proceeding to the command-owned push and move under this same attempt.

### Merge completed

`akrogon phase competition-read-skill merged --slot B --attempt c86012b0-1903-4dfb-b167-fdaf0579d387` exited 0 and printed `moved merged` and `deployed f215ed5e3c14..56d2a89186f8`. The authoritative leaf state confirms `phase: merged`. Final tested and landed head: `56d2a89186f800c01114336fdd1d7b22d8d667f8`, with accepted comparison against base `f215ed5e3c145fa6cd594dda9adf1984365fa99d` as recorded above. No `issue complete` or `epic complete` line was printed, so no completion-owner broadcast was triggered. No manual push, B source edit or repair commit occurred. Final grant counts remain 18/30 sessions and 381/1200 loads.
