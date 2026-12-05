# Review B: within-site-heading-floor

2026-12-03, initial `check.review`, slot B. Verdict: **ready**.

Base: `563656203535d191cc6be1de5fcbcb320706c4ba`.
Reviewed head: `41460027dc5acb768ed9d99d908b3fcc5c92fa7f`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/within-site-heading-floor`.

## Findings

No Fixes, Nits or operator actions. Reviewed independently without reading the peer review or contacting the peer. No code changes or commits made.

## Contract and implementation review

Read the brief, design, plan including implementation notes, implementation report, standing design, lifecycle references, relevant reference-index entry and skills AREA, shared copy rule, verify procedure, repair procedure and writer-context pointers. The cited repeat-layer lesson history supports placing exact heading repeats on the deterministic floor.

Traced manifest-owned assembled headings through `collectNetworkText`, normalization and exemptions, `withinSiteHeadingRepeats`, `isCarrier`, `networkTextFindings`, finding records, repair kind selection and repair brief remedies. Grouping uses distinct pages within one site, preserves collection order, prefers a read-only keeper and flags only other writable carriers. Repeated occurrences on one page do not create a group or duplicate findings. Read-only sites cannot emit repairs. Section-root and recorded bare-name headings are excluded. The bare-name collector change also excludes those headings from the cross-site floor as required.

`repeatGroups`, `isCarrier`, `hasPair`, `pairQualifies` and `gate.ts` are unchanged in the reviewed diff. Cross-site and within-site findings have distinct dedupe keys. The new finding uses the existing paragraphs repair path and names the kept page. Moving the keeper last in the detail's page list does not change the required behavior.

The shared writer bullet covers pages within and across sites and says intents and required facts are moves rather than heading/opening wording. The Judge step expressly includes within-site framing, while the Purpose delegates copy judgment to that shared rule. The post-review rerun names the within-site floor and the existing shared HALT Protocol repair bound. This is the agent repair protocol, distinct from the script's copy-judgment verdict counter. No new counter is required by the design. Finding-specific judge bullets and exemptions remain unchanged as D7 requires. No AREA.md changed and no new index pointer was introduced.

Criterion 5's model-choice reading is appropriate: the review checks the instruction change, not which framing the judge would choose to flag. No model or outside stage ran, and actual judge behavior remains unproven as the plan states. No new pass/fail decision over model output was introduced.

## Verification evidence

Read the kept evidence through `akrogon log`. All final proof runs occurred after the last test change at the reviewed head. The expanded final content command is exactly `package.json`'s `test:satellite-content` command and includes every planned content test without filtering. No runner configuration, helper, existing case or planned test was skipped or disabled.

| Outcome | Kept evidence | Assessment |
| --- | --- | --- |
| Criteria 1–3, grouping and cross-site controls | `check ws-final-changed-tests-r1: 0`, `implementation/check-ws-final-changed-tests-r1-1796306077806-281111.log` | 1,012 pass, 0 fail. Three writable pages flag only the two non-keepers. A non-first read-only page is kept. Single-page repeats, section titles and bare names stay silent. Existing cross-site controls pass. |
| Criterion 4 | `check ws-crit4-text-gate: 0`, `implementation/check-ws-crit4-text-gate-1796306087592-288085.log` | 14 pass, 0 fail, existing render-gate cases unchanged. |
| Criterion 5 and context delivery | Same final content log | Shared rule, floor/rerun/bound and repair listing cases pass. Create, repair and verify contexts each receive the rule once. |
| Required leaf checks | `implementation/check-setup-1796306091157-289196.log`, `implementation/check-cheap-1796306111783-289196.log` | Setup and cheap green in the report's `akrogon verify` receipt for the reviewed head. |

Red-first evidence read: `check ws-floor-red-rebased: 1` (`implementation/check-ws-floor-red-rebased-1796304187988-3462143.log`) ends with exactly the three new within-site criterion failures. `check ws-rule-final-red: 1` (`implementation/check-ws-rule-final-red-1796303427800-3419830.log`) shows the missing rule and floor declarations. Deliberate-break evidence `check ws-floor-violating-red: 1` (`implementation/check-ws-floor-violating-red-1796303409059-3418190.log`) catches flagging the keeper, choosing the wrong read-only keeper and omitting exemptions.

The abandoned full content run is incomplete evidence, not a pass. Its recovery record `implementation/cleared-6097cd3b-8802-4a92-b8af-899634a5e8e6.md` records capture inspection, process discovery and no external resources requiring authenticated cleanup. The later completed run supplies the proof. No paid sessions, grants or unexplained external activity. No remaining red check or material report gap. No rerun needed: current saved evidence covers the reviewed inputs and no specific concern remained. `git diff --check` is clean and the worktree is unchanged.

## Test-Change trailers

Listed from `563656203535d191cc6be1de5fcbcb320706c4ba..HEAD`; assessed using the installed `src/test-files.ts` path rule. All four changed test paths are covered. Product/docs commits change no test paths.

- `0f2077b1bf`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts brief criteria 1-3: within-site heading floor cases added red-first, no existing expectation changed`
- `0f2077b1bf`: `Test-Change: .claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts brief criterion 5: rule-file same-site wording, producer sentence and floor-naming cases added red-first, no existing expectation changed`
- `e95cb0ece3`: `Test-Change: .claude/skills/_shared/libraries/network-text/network-text.test.ts design leaf architecture: withinSiteHeadingRepeats grouping cases added red-first, no existing expectation changed`
- `206aa97ae8`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts brief criterion 1: incidental '## a section' repeated on two pages contradicts the within-site floor the brief mandates; page-03 headings differentiated, no expectation weakened`
- `f2c0af0b59`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts brief criterion 1: '## House style' within-site repeat is exactly the defect the brief floors; the comment claiming no repeat contradicts the brief`
- `41460027dc`: `Test-Change: .claude/skills/write-satellite-content/test/writer-contract-context.test.ts brief criterion 5: the bullet rewrite the brief requires invalidates the hardcoded quote; probe retargeted to the rewritten wording`

The first three trailers cite matching newly added criterion cases. The body_h1 fixture correction preserves its original h1 assertions while removing an incidental repeat criterion 1 now rejects. The House style correction adds the required within-site repair and keeps the cross-site assertions. The context probe correction follows criterion 5's required wording change and retains the once-per-context assertion. Each cited source justifies the actual diff. No proof-command correction, case deletion or widened acceptance was found.

## 2026-12-03 check.repair: red merge run

Arrival: `merge-exit=red`, run `70cf08e6-7ea0-4ef6-ac21-f206ea0b4256`, top `4dd1569d09201a6aa574cbff3a3026dbf155ddb7`. State carries no `refusal`, `base` or `base_verdict` fields. The run record supplies base `262f84b6a74ac975e49251e88874a37fcc674941`; command `bun run framework:verify`, exit 1. Initial reviews contain no Fix or operator action.

Read the saved full-run failure and its completed narrow retry through `akrogon log`: `implementation/check-verify-1796307042203-330240.log` (full suite) and `implementation/check-verify-1796307059464-330240.log` (narrow retry). Both fail `one-client-link e2e: six-site network, mixed placements, real verify and audit`. The retry executes `bun run test:satellite-network-plan -t '^one-client-link e2e: six-site network, mixed placements, real verify and audit$'` and reports `within_site_heading_repeat` for `site-1 overview` and `What site-1 readers read next` across the site's fixture pages. It ends normally with 0 pass, 1 fail. No timeout or missing-input diagnosis.

**F1 — stale writer fixture conflicts with criterion 1.** The real merge suite's six-site link E2E calls the real prepare/assemble/finalize/verify CLIs. Its writer stand-in scopes generic, home-client, review and generated top-N headings only by site, giving many distinct pages identical headings. This leaf's required floor correctly makes its assumed clean verification fail. Source traced to `one-client-link-e2e-runner.ts`'s four body-generator calls and the templates they use. This is leaf-caused, not a main red or an inconsistent run. B owns this fixture correction because B changes no product code and brief criterion 1 supplies the source. Keep every link-placement assertion, stage and case. Change the stand-in's scope from site ID to site ID plus page slug, matching the floor's distinct-page contract. No handoff to A is needed.

Compared the original reviewed series with the rejected rebased series using `git range-diff`: all leaf patches are equivalent. The reported difference in repair-paragraphs context is an upstream clarification for page kinds without direction, not a leaf change.

F1 repaired in commit `3c6238bc355c0e68153f1c0be52efc609211b5c6`, one changed fixture-runner file. Old scope: `site.site_id`. New scope: `site.site_id + ' ' + brief.slug` for all four body-generator calls. The earlier blast-radius check covered content verification fixtures but omitted the planner's full link E2E writer stand-in. Searched the runner and its fixture directory for `fixtureBody`, `topnBody` and `{{SCOPE}}`: all three markdown templates plus the generated top-N body now use the same per-page scope. No other caller exists. Link URLs, placement logic, stages, case selection and assertions are unchanged.

Correction evidence, using the land retry's exact named-test command:

- Before: rejected head `4dd1569d09201a6aa574cbff3a3026dbf155ddb7`, the two saved merge logs above are red for the repeated fixture headings.
- After correction: `check ws-link-fixture-green: 0`, `implementation/check-ws-link-fixture-green-1796307189591-834496.log`, 1 pass, 23 assertions, 19.41 seconds. Setup first ran under the prescribed install lock. No external or paid operations.
- Deliberate break: temporarily changed product `clientLinkSource` to emit plain anchor text instead of a markdown link. The corrected test goes red: `check ws-link-fixture-break: 1`, `implementation/check-ws-link-fixture-break-1796307200732-842817.log`, `ASSEMBLY_FINDING ... ranked_list_client_link_wrong_item`, 1 fail, 5.22 seconds. The same test and stages run. This demonstrates that the corrected fixture still rejects broken client-link behavior. Restored the product file byte-for-byte before committing; the commit contains only the fixture correction.

The repair commit's trailer cites brief criterion 1, the actual outcome making the old clean fixture invalid:

`Test-Change: .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts brief criterion 1: repeated headings across distinct pages must be flagged, so the clean link-placement fixture needs page-specific headings; no cases or assertions removed`

The original criterion proofs remain current: the rejected rebased head's full-run log records `test:satellite-content` 1,019 pass, 0 fail, and `test:render-satellite` 354 pass, 0 fail including the existing text-gate cases. The correction changes only a separate planner test runner, which those suites do not consume. No product, criterion test, helper, configuration or lockfile change requires replaying those proofs. No Handed to A items, open operator actions or additional Nits held by B.

Final committed-head evidence: `check ws-link-fixture-final: 0`, `implementation/check-ws-link-fixture-final-1796307243218-846399.log`, same named command and arguments, 1 pass, 23 assertions, 18.98 seconds on `3c6238bc355c0e68153f1c0be52efc609211b5c6`, base `262f84b6a74ac975e49251e88874a37fcc674941`. Read back through `akrogon log`. Required `akrogon verify` then reports `verify leaf 3c6238bc355c0e68153f1c0be52efc609211b5c6: green`: setup 0 (`implementation/check-setup-1796307244890-850681.log`) and cheap 0 (`implementation/check-cheap-1796307268850-850681.log`). No full merge suite was rerun by B. Worktree clean and repair diff passes `git diff --check`. F1 resolved; returning to merge.
