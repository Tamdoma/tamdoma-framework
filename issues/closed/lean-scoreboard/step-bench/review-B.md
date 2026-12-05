# Review B: step-bench

Date: 2026-12-04
Phase: check.review
Base: `6e98a3077e280d81e5dc5e35e1425b9b303200dc`
Reviewed head: `747a59e973caec9b10dc5edba87d07cb99a54c97`
Verdict: **fix**

Read brief.md, design.md, plan.md including implementation notes, implementation/report.md, readiness.yaml, installed check-issue references and standing-design. Reviewed the entire base-to-head diff independently. No peer review was read and no peer was contacted. Worktree is clean. No code, tests, fixtures or branch commits changed in this pass.

## Fixes

### F1: Failed paid trials disappear from the cap and tally

Locations: `.claude/scoreboard/bench.ts:250`, `:284-290`, `:315`.

Source: the actual first `parallel-pages` proof trial, kept in `implementation/check-bench-parallel-pages-1796357143646-1553378.log`, launched a session and failed the overlap check. Its main transcript is `d791ddf1-046f-46b7-9836-9313a96343ef.jsonl` under `~/.claude/projects/-var-tmp-akr-1000-6855-99d50b4d-step-bench-parallel-pages-fBqqcN-parallel-pages-consumer/`. It records $0.8496709000000001. The wrapper has 17 marker lines while results.jsonl contains 16 trials, and the failed trial's transcript directory is absent from every row.

Trace: a nonzero capture exit returns before scanAndRow/appendBufferRow. The next invocation counts only results rows. Thus this real failure consumed one bench trial but reports 16/70 rather than 17/70. At the same failure path near 100, a retry launches beyond the operator's 100-trial bound.

Hits brief criteria 2 (one row per trial and running total) and 3 (refuse before exceeding 100), design S7's definition of one bench run, and the grant stop line. Preserve and count launched failed trials without admitting them into successful baseline medians. Reconcile the existing failed trial and paid-run record from kept evidence, without another paid run. The report's claim that the 16 result rows sum to $19.86 is also contradicted by their actual sum, $18.6382596. T4/T4b cover existing successful rows only and do not catch this failure path.

Evidence: E1, E3, E5.

### F2: The cheap verification suite depends on a pre-existing personal Claude pin

Locations: `.claude/scoreboard/bench-tally.test.ts:138-160`, `.claude/scoreboard/bench-tally.ts:112-120,144`.

Source: the configured `akrogon verify` cheap lane runs `test:stop-census`, which discovers the new bench-tally test. Its declared setup only installs project packages. A checkout being verified before its user has run the optional `bench.ts pin` command has no `~/.cache/tamdoma/step-bench/bin/claude-bin`.

Trace: T2 uses synthetic transcripts but buildTallyRow unconditionally executes the user's copied Claude binary. Running that same test with an empty HOME fails with `bench tally: no pinned claude binary ...; run bench.ts pin first`. No model was launched. T2 also hardcodes version 2.1.334, so an allowed later re-pin makes verification depend on the mutable machine cache again.

Consequence: a normal verification run on a fresh checkout/account fails despite installed project dependencies. The existing green receipt depends on this implementer's local pin. This is a leaf-caused test defect, not an operator prerequisite or base red. Make the test's pin/version input self-contained while preserving real pin validation in the bench.

Hits the configured cheap check and plan's synthetic/free tally-test contract. The kept red test is E4.

### F3: All 16 recorded elapsed times omit their first transcript timestamp

Locations: `.claude/scoreboard/bench-tally.ts:58-105`, consumed reader `.claude/scoreboard/scan.ts:185-198`.

Source: the fresh pinned transcripts named by every committed result row. The scanner filters to user/assistant/system/cost-state before timestamp accumulation, so an earlier queue-operation row is ignored.

Concrete trace: page-brief baseline trial 1, main transcript `ed501444-7e75-4ece-96e5-6ca94a8941d0.jsonl`, starts with a queue-operation timestamp `2026-12-04T04:21:53.915Z`. The tally instead records first_ts `2026-12-04T04:21:54.641Z` and minutes 1.7542. An independent scan of timestamps across all main/subagent files found the same exclusion in all 16 rows.

Consequence: the committed baseline measures a narrower interval than the required first-to-last timestamp across main and subagent files. The difference is small, but the named measurement contract has one answer.

Hits brief criterion 2's explicit minutes definition and criterion 6's baseline. Accumulate timestamps independently of the row-type filter used for stop/token extraction, then recompute affected tally fields and summaries from the existing transcripts. No fresh model call is needed. T1 has no earlier timestamp on an otherwise filtered row and misses this.

Evidence: E5, E6.

### F4: The generated baseline drops the required fan-out summary

Location: `.claude/scoreboard/bench-tally.ts:267-280`, `.claude/scoreboard/bench/baseline.md`.

Source: the five committed parallel-pages baseline rows contain fanout values. renderBaseline emits minutes, cost, three token measures and total stops only.

Consequence: a chart reading the committed baseline cannot see the median/full range of the parallelism measure it must compare. Existing data yields median 2.6793296233317876, full range 2.5038074054690567..2.7571220912174335, n=5, but neither the renderer nor baseline.md reports it.

Hits brief criterion 6's per-job/per-measure median and full range, with fan-out explicitly required by criterion 4 and the bench purpose. Include that measure in the parallel-pages baseline and regenerate from the existing rows. T7 checks median arithmetic and limits text but not this required measure.

Evidence: E5 and the reviewed renderer/baseline.

## Verification and contract review

- E1: Read back `implementation/check-bench-parallel-pages-1796357143646-1553378.log` with akrogon log. It is the completed failed serial-dispatch proof, with cleanup absence check. Its consumer is absent, its transcript remains available. This red is superseded for overlap by the corrected dispatch's proof plus five baseline trials, but its launch still counts under F1.
- E2: Read back the planned scoreboard proof after the dispatch change, `implementation/check-fix-redesign-1796357976742-1589019.log`: 49 pass, 0 fail across five files. Read `check-wave1-after-u1-1796356596625-1515877.log`: all six capture-flag tests pass. No planned tests were removed, skipped or disabled by the diff. The flags command's addition of `./` fixes Bun path discovery, preserves the same file and six cases, and does not widen a paid action. The correction's missing-export red and later passing cases establish the same boundary.
- E3: `check review-b-transcript-audit: 0 implementation/check-review-b-transcript-audit-1796360532239-1750393.log`. Independent Python read of existing results/transcripts: 16 rows, 17 wrapper markers, actual failed transcript, successful-row spend $18.6382596, main and subagent file/model/cost shapes inspected. Main cost-state includes child spend. No paid launch.
- E4: `check review-b-pristine-home: 1 implementation/check-review-b-pristine-home-1796360591704-1752206.log`. Narrow T2 run with temporary empty HOME, cleaned by EXIT trap. It reproduces F2 after the configured dependency setup. The filter is diagnostic only and replaces no planned check. Cause is directly in this leaf's new test/call path, so no known-red comparison applies.
- E5: `check review-b-counts-summary: 0 implementation/check-review-b-counts-summary-1796360633316-1753477.log`. Independent calculations over real rows/transcripts establish failed-trial cost, absent failed tally, fan-out statistics and all 16 first-timestamp discrepancies.
- E6: `check review-b-first-timestamp: 0 implementation/check-review-b-first-timestamp-1796360699728-1755543.log`. Identifies the actual earliest row as queue-operation and records its timestamp against the committed tally.
- E7: `check review-b-parallel-output: 0 implementation/check-review-b-parallel-output-1796360553975-1751096.log`. Read all six parallel proof/baseline trials' child transcripts: each contains the three expected page writes and three corresponding execution-log writes. This confirms the nested background-Task dispatch change retained the requested three-page workload. Its revised mechanism is supported by the failed foreground proof and the successful concurrent records, rather than a new locked outcome.
- E8: Existing `akrogon verify` receipt is green at `c2ab800d96fd2340e5d06ff5aa8851f5a9de8803`, log `implementation/check-cheap-1796360294497-1711965.log`. Read the receipt's log. The reviewed head differs only by two empty trailer commits: `git diff --stat c2ab800d96..747a59e973` is empty. No full-suite rerun or merge_checks command was needed. Green on the current machine does not clear E4.

Every new proof's kept log was read back with akrogon log. No proof input or test changed after the cited current runs. No covered/live operation was launched in review. The observed implement activity is 17 bench trial sessions (16 successful rows plus the failed proof), plus the separately reported haiku diagnostic probe, 18 top-level paid launches in total. The report explains those launches but its running bench total and summed spend need the F1 correction. Per-session bench budget is 6 as declared.

The changed capture flags were checked against their header documentation and the unchanged website recording README and ia-spine README Stage 7. Workflow/hooks AREA files and reference index were followed. No AREA.md changed or was deleted, so no changed-AREA path listing applies. Beyond the new documented capture flags and bench CLI/baseline behavior reviewed above, no documented behavior changed. No lesson line was removed in the diff.

## Test-Change trailers

The changed-file rule was read from the installed akrogon source `src/test-files.ts`. Below are every trailer in base..reviewed-head, grouped by its commit. Their judgments follow the list.

- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/config.md step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/shared/business/brand/voice.md step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/shared/business/business/info.md step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/shared/business/customers/google-reviews-by-page.md step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/shared/business/facts/local.md step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/shared/business/locations/summit/geo-areas.md step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/shared/business/locations/summit/info.md step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/shared/business/services/bed-bugs.md step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/shared/business/services/categories.md step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/shared/business/team/overview.md step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/workspaces/website/context/writing/hollow-brook/unit-specs/bed-bugs.yaml step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/workspaces/website/context/writing/hollow-brook/unit-specs/chatham-nj.yaml step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/workspaces/website/context/writing/hollow-brook/unit-specs/internal-links.yaml step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/workspaces/website/context/writing/hollow-brook/unit-specs/new-providence-nj.yaml step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/workspaces/website/orchestrator/handoffs/website-writing-r1-b1.json step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/workspaces/website/orchestrator/handoffs/website-writing-r1-b2.json step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/workspaces/website/orchestrator/handoffs/website-writing-r1-b3.json step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `747a59e973` Test-Change: .claude/scoreboard/bench/prep-input/spec/workspaces/website/orchestrator/state.md step-bench brief criterion 4 committed prep input for job (c), verbatim copy of the unique-pages recording input data pruned per plan D7
- `ffe1c56d30` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts step-bench brief C 11 per-session spending limit: sessionLaunchInput threads maxBudgetUsd into launchSkillSession, no test edited, capture-bench-flags T15a/b are its proof
- `ffe1c56d30` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts step-bench brief C 11 recording directory outside committed fixtures and job (a) prep-only: capture-bench-flags T12a/b/c are its proof
- `ffe1c56d30` Test-Change: .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts step-bench brief C 11 recording directory and budget flags for job (b): capture-bench-flags T12c/T15 are its proof
- `11391d85e6` Test-Change: .claude/scoreboard/bench-parallel.test.ts expectation correction citing the fixture's own timestamps, worker mismatch M1; no behavior change, the red proof is unchanged because the module did not exist at planning

Judgments: `11391d85e6` corrects T9 against its own fixed timestamp fixture and the actual old-test failure (check-u3-bench-parallel-1796356222487-1498320.log: expected 2.6666667, received 2.59). The source is valid arithmetic for the operator-defined formula. The later green runs contain the corrected case. `ffe1c56d30` cites the brief for all three existing capture script paths, correctly classified as fixtures by their directory even though they are production launchers. Their new recording/budget behavior implements those cited outcomes. `747a59e973` cites criterion 4 and D7 for each prep-input path. These are new committed inputs derived from the existing recording, not relaxed assertions or edited recording results. The cited input shape and actual parallel trial writes support them. No changed old test path lacks a trailer. No test-expectation deletion occurred.

## Nits and operator actions

None. The four Fixes are actionable within the leaf and its existing evidence. Verdict: fix.

## check.repair 2026-12-04: routing before edits

Incoming base: `6e98a3077e280d81e5dc5e35e1425b9b303200dc`. Incoming reviewed head: `747a59e973caec9b10dc5edba87d07cb99a54c97`, unchanged and clean. Both initial reviews read. Finding references below are qualified by seat because each review uses F1.

B owns B-F2 as a test-fixture correction: keep bench-tally.ts and every assertion unchanged, replace dependence on the personal copied binary with a per-test temporary HOME containing a version-only executable fixture. The real tally runs in a subprocess so its imported pin path resolves within that fixture. Source: existing E4 red on this same head and plan's synthetic/free tally-test contract. The same test cases will run, with wrong-version rejection deliberately broken to establish the correction's guard. No paid launch is needed.

## Handed to A

- A-F1: add page-output existence acceptance plus its fail-before/pass-after proof. No unchanged proof exercises three overlapping agents with missing page output, so the code/proof pair belongs to A. Existing Bun tests and temporary files suffice.
- B-F1: count/preserve failed launched trials, repair the historical tally and paid accounting, and prove a failed trial still consumes cap space. Existing T4/T4b omit the failed-launch path, so the code/proof pair belongs to A. Use existing kept failed-trial evidence, with no paid rerun needed.
- B-F3: include timestamps before the stop/token row-type filter, recompute existing results/summaries, and prove the actual earlier queue-operation scenario. Existing T1/T13 omit that row shape, so the code/proof pair belongs to A. Existing Bun/JSONL fixtures and preserved transcripts suffice.
- B-F4: render fan-out median/range and regenerate the baseline, with a regression assertion over fanout-bearing rows. T7 never asserts that measure, so the code/proof pair belongs to A. Existing renderer test/data tools suffice.

No missing proof machinery, locked-decision change or operator-only item. A-N1 remains a Nit and gets no repair work in this pass.

## check.repair 2026-12-04: B-F2 completed

Commit: `1a8a3e8d4c` (`test(step-bench): isolate tally pin fixture`). Only `.claude/scoreboard/bench-tally.test.ts` changed. No product code, assertion, test case, model input, capture or recording was changed. The commit carries the Test-Change trailer naming B-F2, the empty-HOME failure and the plan's synthetic/free test contract.

Old fixture: T2/T5/T5b called the real tally in the test process and resolved the personal cache's copied Claude binary. New fixture: those same calls execute the real tally in a subprocess whose temporary HOME contains a version-only executable returning the same fixture version, 2.1.334. All 10 original test cases and every assertion remain. Existing afterEach cleanup removes the temporary homes, including when a call throws. This is ordinary per-test temporary-directory setup on the existing runner, not new proof machinery.

Correction evidence, each kept log read back with akrogon log:

- R1: `check repair-b-f2-before: 1 implementation/check-repair-b-f2-before-1796361261229-1778397.log`. On incoming head 747a59e973, the whole tally file under an empty HOME has 8 pass / 2 fail. T2 and T5 fail because the personal pin is absent. This is the real configured test with a valid fresh-user environment, not a base red.
- R2: `check repair-b-f2-after: 0 implementation/check-repair-b-f2-after-1796361275741-1778800.log`. Same file/cases and empty-HOME command after the fixture correction: 10 pass / 0 fail.
- R3: `check repair-b-f2-break: 1 implementation/check-repair-b-f2-break-1796361293746-1779338.log`. Deliberately disabled the product's `scan.versions[0] !== pinned` rejection. The corrected file runs all 10 cases: T5 fails because version 2.1.331 is accepted against fixture pin 2.1.334, while the other 9 pass. A finally block restored bench-tally.ts byte-for-byte before the command exited. The change was temporary evidence only and is absent from the commit.
- R4: `check repair-b-f2-restored: 0 implementation/check-repair-b-f2-restored-1796361306216-1781115.log`. Same whole-file empty-HOME command after restoring the product: 10 pass / 0 fail. This establishes the correction's deliberate-break guard without weakening or filtering a case.
- R5: `check test-stop-census: 0 implementation/check-test-stop-census-1796361340809-1781084.log`. Exact planned scoreboard command, `bun run test:stop-census`, on the final edited test contents: 49 pass / 0 fail across five files. It includes the corrected cases. No subsequent test/helper/fixture edit occurred before commit.
- R6: `check repair-b-f2-typecheck: 0 implementation/check-repair-b-f2-typecheck-1796361331103-1783163.log`. `bun run hooks:typecheck` includes scoreboard sources/tests and passes.

Configured dependency setup ran before these proofs under the install lock. Temporary empty HOME roots were removed by the command's EXIT trap or Python TemporaryDirectory, and temporary product mutation was restored. Both hc test terminals were removed after their completed exit 0 results. `git diff --check` passes and the committed worktree is clean.

No new paid session or covered operation ran. Existing live baseline evidence stays valid for properties unaffected by a test-fixture change. B-F1/B-F3/B-F4 and A-F1 remain with A exactly as routed above, including the historical-record corrections. No full `akrogon verify` or merge_checks command ran because this pass hands off to check.fix rather than merge. A-N1 remains an unworked Nit.

Outgoing head: `1a8a3e8d4c`. Next requested phase: check.fix, slot A, for the four Handed to A items.

## Re-check after check.fix round 1, 2026-12-04

Prior reviewed base/head: `6e98a3077e280d81e5dc5e35e1425b9b303200dc` / `747a59e973caec9b10dc5edba87d07cb99a54c97`.
B handoff head: `1a8a3e8d4ca23cf1ae08ec5107f490c3bb342441`.
Current base/head: `6e98a3077e280d81e5dc5e35e1425b9b303200dc` / `6393cf6598ab07b44664f984457b025c2f1ab56b`.
Verdict: **fix**. B-F1 remains open. No new unrelated finding is added.

Re-read the skill and references, brief/design/plan and current implementation report. Reviewed only the new repair diff from B's handoff, including tests and the historical data repair. Computed the base-to-old-head/base-to-current-head range-diff myself: all original commits are identical, B's previously verified F2 commit plus the three A repair commits are appended, and no main commits or conflict resolutions are mixed into this repair. Worktree is clean. No code, tests or committed data changed in review.

### F1 remains open: counting a failed launch still depends on accepting its measurement

The historical omission is repaired, and ordinary failed captures with a valid pin can now be tallied. However, the repair's new `failedRow` at `bench.ts:359-394` calls `buildTallyRow`, which requires the transcript version to equal the **current** on-disk pin. On rejection it catches the error, returns null, and both callers skip the row. The next cap check still counts only saved rows. Recording a rejected measurement and counting a consumed trial remain coupled.

Source trace: pin-version rejection is an explicit criterion-1 failure condition (also tested by T5), not evidence that no session ran. The supported `bench.ts pin` action replaces the on-disk copy; there is no pin/capture transaction or lock. For example, an operator re-pinning after the Claude process exits but before its capture cleanup and tally complete leaves the just-finished transcript on the old version while `pinnedVersion()` reads the new one. The launched trial must fail pin acceptance, but still consumes a trial under design S7 and the criterion-3 bound. This is the same B-F1 mechanism, now reproduced on a validation-failure branch added by the repair.

Concrete diagnostic: the real bench CLI started from 99 saved rows, with the original failed proof's unmodified preserved transcripts replayed by a local external-launch fixture. The fixture current pin reports 2.1.335 while the real recorded transcript reports 2.1.334. There was no model/provider call. The CLI exited 1, printed `no row written: ... transcript version 2.1.334 is not ... pinned ... 2.1.335`, and left **99 rows**, so another trial would still be admitted. This is a free diagnostic of the CLI accounting path, not a fresh paid criterion proof or a claim that the historical failed proof had a pin mismatch.

Consequence: a launched trial rejected by validation still disappears from the running total and can allow spending beyond 100. Hits the same brief criteria 2/3 and grant stop line as original B-F1.

T17 does not accept this repair: it supplies prebuilt rows to `countSessions` (which simply returns rows.length) and `renderBaseline`. It never invokes the failure writer, persists a row or tests the next CLI cap decision. Removing the CLI failed-row write would leave T17 green. The count portion's old red is only a missing-export loader error, not the original persistence failure.

Required repair: make launched-trial accounting survive measurement/pin rejection while keeping the invalid measurement rejected and excluded from successful medians. Add a regression at the existing CLI boundary that observes the durable failed count and the next cap refusal. Use the existing Bun runner, temporary HOME/executable fixtures already in bench-tally.test.ts and preserved transcripts. No new proof machinery or paid run is needed. This is a code/proof pair, not a request to add a code guard for a new quality rule.

Evidence: C3, C4 below.

### Earlier findings confirmed

- B-F2: closed. The isolated pin fixture remains intact, T2/T5 run in the current green scoreboard suite, and no product code change to pin validation was made.
- B-F3: closed. Timestamp accumulation now precedes row-type filtering. Independently checked all 17 committed rows against first/last timestamps across every preserved main/subagent file, with zero discrepancies. T18 covers the earlier queue row and is green.
- B-F4: closed. The baseline includes fan-out median 2.679 and full range 2.5038074054690567..2.7571220912174335, n=5. T19 is green and the unchanged five successful parallel trials supply the data.
- A-F1: closed. `checkPagesWritten` checks the committed handoffs' actual work-item paths, and runTrial invokes it before printing the successful result. T16 supplies the real three handoffs, fails with the New Providence page missing, then passes with all three pages present. The prior transcript audit confirms all six accepted parallel trials wrote the requested pages.
- A-N1 remains the previously deferred plan/row-shape Nit. No Nit repair or adjacent cleanup was performed.

### Verification evidence

- C1: `check review-b-r1-range: 0 implementation/check-review-b-r1-range-1796363481616-1947743.log`. Range-diff described above.
- C2: `check review-b-r1-data: 0 implementation/check-review-b-r1-data-1796363570226-1950282.log`. 17 rows (16 successful, 1 failed), chronological totals 1..17, no timestamp discrepancies, recorded spend $19.4879305 including the failed $0.8496709000000001 trial. Each job still has five successful baseline rows. Corrected minutes and medians agree with baseline.md.
- C3: `check review-b-r1-failed-count: 1 implementation/check-review-b-r1-failed-count-1796363606818-1955535.log`. The real CLI replay diagnostic above leaves 99 rows after the hundredth launched-trial record, rejected by pin validation. The script's final count assertion is red. All temporary HOME/bin/transcript/output roots were inside a TemporaryDirectory removed on exit, including failure. Original transcripts and personal pin/cache were not edited.
- C4: `implementation/check-fix-repro-red-1796361871604-1815444.log`, read back: zero cases ran, two loader errors for missing countSessions/checkPagesWritten exports. `implementation/check-fixwave-merged-1796363248098-1899598.log`, read back: 53 tests pass across five scoreboard files, hooks typecheck passes. These are current after the latest test/helper changes. The green cases prove their local properties but not the missing CLI accounting property described in F1.
- C5: Current cheap log `implementation/check-cheap-1796363383945-1916270.log` records head `6393cf6598ab07b44664f984457b025c2f1ab56b`, current T16-T19 green, 53 scoreboard passes, no failures, and completed typechecks. The implementation report still cites its original receipt in its earlier section, but the newer kept evidence supplies the current verification. No redundant suite rerun or merge_checks command ran in review.
- C6: An initial ad-hoc data-audit command, `implementation/check-review-b-r1-data-1796363557317-1949811.log`, failed because the audit incorrectly required outcome on historical successful rows. TallyRow explicitly makes that field optional and the renderer treats absent outcome as successful. The corrected C2 audit uses that existing contract and checks all the same rows/timestamps/totals. This diagnostic-script error is not a product failure or missing test run.

Every new cited kept log was read back with akrogon log. Configured dependency setup ran before the dependency-using CLI diagnostic. No covered/live operation, paid session or model output modification occurred in this pass. A's report records zero paid calls in check.fix, consistent with the preserved-session reconstruction. These changes read transcripts or enforce acceptance after sessions finish; model instructions, prep inputs and the dispatched workload are unchanged, so the existing live records remain current for their proven properties.

### Repair Test-Change trailers

All original trailers were already listed and judged above. New since the prior review:

- `1a8a3e8d4c` Test-Change: .claude/scoreboard/bench-tally.test.ts review-B.md B-F2 and plan synthetic/free tally-test contract: empty-HOME run fails T2/T5 without a personal pin; provide an isolated version fixture with no assertion or case removed, and prove T5 fails when real version rejection is deliberately disabled
- `dcd05a4a91` Test-Change: .claude/scoreboard/bench-tally.test.ts reproduction cases for review B's findings B-F1/B-F3/B-F4, shown red on the head before the fix; realistic sources per review-B.md: the failed proof trial's disappearance from the tally, queue-operation rows in every one of the 16 real transcripts, the committed baseline lacking the fanout measure
- `dcd05a4a91` Test-Change: .claude/scoreboard/bench-parallel.test.ts reproduction case for review A's finding A-F1, shown red on the head before the fix; realistic source: model non-completion of the write-batch unit leaves no trace except the missing output file

The F2 trailer is already backed by B's before/break/after evidence. A's trailers cite the actual reviewed defects, and the added cases do not delete, skip, filter or relax any earlier assertion. Their cited causes are valid. The count/persistence part's proof is insufficient for the reasons under F1. No test-expectation correction or proof-command replacement was made by A in this round.

No AREA.md changed or was deleted. Read the unchanged bench CLI usage header and regenerated baseline, and followed the reference index's workflow/hooks AREA entries. The baseline's new fan-out summary and corrected minutes match the repaired behavior. No other documented behavior changed. No lesson line was removed. No operator-only item or missing proof machinery exists.

Requested next phase: check.repair, verdict fix, for the remaining B-F1.

## check.repair round 2, 2026-12-04

Incoming and outgoing head: `6393cf6598ab07b44664f984457b025c2f1ab56b`.
Base: `6e98a3077e280d81e5dc5e35e1425b9b303200dc`.
The latest re-check has one open Fix, B-F1. All other Fixes remain closed.

Routed before any edit. B-F1 requires both a product change and a CLI regression proof. No unchanged test accepts that behavior: T17 counts already-created rows and checks median exclusion, while T4b checks only refusal with pre-existing rows. Under check-issue's code/proof split, B cannot write both the accounting change and the proof accepting it. There is no separate expectation, command or recording correction B can complete independently.

Repeated-root audit: the first repair added failedRow but reused buildTallyRow's success validation. Its catch turns a pin rejection into null, and both callers skip the write. Searched bench.ts, bench-tally.ts and bench-tally.test.ts for failedRow/buildTallyRow/countSessions and the no-row message. There is one shared failed-row writer, reached from both the nonzero capture exit (bench.ts:288) and the successful-capture/tally-error path (bench.ts:300). Both share the same omission. The normal successful-row validator must continue rejecting a wrong version. The root is failure accounting depending on that acceptance validator, not a missing call at only one caller.

Before evidence is already current: `check review-b-r1-failed-count: 1 implementation/check-review-b-r1-failed-count-1796363606818-1955535.log`, read back again this pass. It runs on this exact unchanged head, finds 99 rows after the launched hundredth trial's pin rejection, and fails its count assertion. No repeat run is needed to reproduce unchanged evidence. A owns the repair and its green after-run, which remain outstanding.

## Handed to A

- B-F1: repair durable counting for launched trials rejected by pin/measurement validation, plus a red-first regression at the real bench CLI boundary that proves the failed trial consumes slot 100 and the next request is refused before another launch. Existing Bun runner, temporary HOME/executable fixtures and preserved failed-trial transcripts suffice. Add the case to the existing tally test file, cite this finding in its Test-Change trailer, preserve all existing assertions, and rerun the planned scoreboard command after the final test/helper edit. This is the coupled code/proof exception, not missing machinery. Fix the shared writer/root for both caller paths and record why the first repair missed it.

No branch files, tests, recordings, plan/design decisions or commits changed in this pass. No tests, verify, merge_checks, paid sessions or covered operations ran because the head and evidence are unchanged and the pass must hand the code/proof pair to A. No operator-only item exists. A-N1 remains an unworked Nit. Requested next phase: check.fix, slot A.

## Re-check after check.fix round 2, 2026-12-04

Prior reviewed/handoff base: `6e98a3077e280d81e5dc5e35e1425b9b303200dc`.
Prior reviewed/handoff head: `6393cf6598ab07b44664f984457b025c2f1ab56b`.
Current base/head: `6e98a3077e280d81e5dc5e35e1425b9b303200dc` / `ce270c16b2cf1228be44c50bf13c49896bd11fe8`.
Verdict: **ready**. All Fixes are closed.

Re-read check-issue, its references, the leaf brief/design/plan and implementation report. Reviewed only the new two-commit repair diff and its callers. Independently computed range-diff: every previously reviewed commit is unchanged; only `ebb9d2b2e6` (T20) and `ce270c16b2` (the accounting fix) are appended. No main commits, refresh conflict resolutions or unrelated edits are present.

### B-F1 closed

The repair separates construction from measurement validation. Successful measurements still go through buildTallyRow's exact-version/pin checks. Both failed-accounting caller paths share failedRow, which now calls failedTallyRow rather than the success validator, records the observed version and passes outcome failed. That outcome still excludes the row from baseline medians, while its presence counts toward the next cap check. Timestamp requirements and other scan fields retain their existing contract.

T20 exercises the actual bench CLI, with temporary HOME and executable fixtures only for the outside launcher/capture/binary boundary. It observes 99 -> 100 durable rows, checks failed outcome and observed version 2.1.334 against fixture pin 2.1.335, then checks the next CLI invocation's cap refusal and unchanged row count. The unit under review is not mocked. The common failed-row writer serves both nonzero capture exit and successful-capture/tally-error callers, so this repairs the shared cause rather than one call site.

The implementation report names a red T20 run but did not link a kept red log. I supplied that missing evidence in review, without changing branch files: ran the exact committed T20 on `ebb9d2b2e6eee58cf3152d1dc5982271abad46d3`, which contains the new test over the prior defective product, in a temporary local clone. It fails on the intended behavior, expected 100 rows / received 99, not a loader error. The same test on the current repaired head passes. The test contents are unchanged between those commits. This completes the red/green evidence rather than leaving a material report gap.

### Verification evidence

- S1: `check review-b-r2-before: 1 implementation/check-review-b-r2-before-1796365108118-2055732.log`. Pre-fix product plus committed T20: genuine row-count failure, 0 pass / 1 fail. The temporary clone used the already-installed project dependencies, not a new dependency/version.
- S2: `check review-b-r2-after: 0 implementation/check-review-b-r2-after-1796365150045-2056872.log`. Same T20 on current head: 1 pass / 0 fail, failed row persisted and the next invocation refused at 100. The narrow filters in S1/S2 diagnose this exact regression only and replace no planned test or case.
- S3: `check fixr2-stop-census: 0 implementation/check-fixr2-stop-census-1796364893801-2007219.log`, read back whole. Exact planned `bun run test:stop-census` command, after the final test/helper edit: 54 pass / 0 fail across five files. It includes T20 and all earlier tests.
- S4: `implementation/check-fixr2-merged-1796364842271-1992751.log`, read back whole: 54 pass / 0 fail plus hooks typecheck green.
- S5: Existing current cheap verification log `implementation/check-cheap-1796364960381-2023273.log` records head `ce270c16b2cf1228be44c50bf13c49896bd11fe8`, T20 and the 54-test scoreboard suite green, and completed hooks/skills typechecks. No later product/test/helper change occurred. No redundant full verification or merge_checks command ran in review.
- S6: `check review-b-r2-range: 0 implementation/check-review-b-r2-range-1796365106379-2055745.log`. Independently computed range-diff confirms the repair scope described above.

All new cited kept logs were read back with akrogon log. Configured dependency setup ran under its install lock first. S1 and S2 placed their test HOME fixtures and CLI evidence roots under enclosing TemporaryDirectories, removed on exit on both red and green runs. The local clone was also removed. The completed hc test terminal was removed. Original branch files, personal Claude cache and preserved trial transcripts were not modified. Worktree is clean and git diff --check passes.

### Earlier findings and scope

B-F2, B-F3, B-F4 and A-F1 remain closed under the evidence from the prior re-check. This repair changes no recordings, baseline values, model instructions, prep inputs or dispatched workload, so those current proofs remain valid. No paid sessions or covered/live operations ran in this repair or review. The 17 historical bench trials and separate diagnostic probe remain the explained paid activity.

I do not retain A-N1 as a separate B finding: implementation/report.md already preserves the accepted rationale for omitting parent_model/parent_effort, the brief does not require those fields, and no existing consumer reads them. The rationale is available to the reviewer without a functional reporting gap. No reusable Nit remains held, so there is no Nit lesson to write. No operator-only item remains.

New Test-Change trailer, with earlier trailers already listed/judged above:

- `ebb9d2b2e6` Test-Change: .claude/scoreboard/bench-tally.test.ts reproduction case for review-B.md check.fix round-2 finding B-F1 (the repeat), shown red on the head before the fix; realistic source: operator re-pin between a session's exit and its tally, evidence review-b-r1-failed-count

The cited source is the same reviewed failure path, now covered at the real CLI boundary. No earlier assertion, case, fixture or recording was deleted, relaxed, skipped or filtered by the diff. The test is committed before the product fix and S1/S2 establish its behavior failure and repair. No proof-command correction or widened live action was introduced.

No AREA.md changed or was deleted. Read the unchanged bench CLI usage header through the reference index; its commands and cap claim remain correct with the repaired accounting. No additional documented behavior changed. No lesson line was removed.

Requested next phase: merge, verdict ready.

## check.repair after red merge, 2026-12-04

Merge exit: red.
Run: `be796b9e-fd39-46fe-bf6f-a3c18b010404`.
Attempt: `c73b0e14-9dd2-46ba-9f7a-e6bd928853ec`.
Rejected top and unchanged current head: `ce270c16b2cf1228be44c50bf13c49896bd11fe8`.
Recorded build/patch base: `6e98a3077e280d81e5dc5e35e1425b9b303200dc`.
The merge_exit state has no refusal, base or base_verdict fields. The base above comes from the actual merge-attempt/verify-run records, not an inferred base verdict.

Disposition: **inconsistent**, no leaf cause and no demonstrated main cause for the original build failure. Return the leaf unchanged to merge under the red-merge rule. All earlier Fixes remain closed.

### Failure and causal judgment

The original `bun run framework:verify` run ended by its own verdict: test:emdash-conversion had 733 pass / 1 fail across 60 files. The sole reported failure was `end offer on_site via functions > (unnamed)`. Its beforeAll hook failed because `bunx astro build` exited 1 in the temporary fixture, through startProductionEmDash -> serveProduction -> startEndHub. This is a runner-generated setup label, not a real test title. The original build's detailed cause was not established.

The automatic `bun run framework:rerun` attempt did not rerun this test. It exited in rerun-named-failures.ts with `no framework:verify bun test script holds a file naming: end offer on_site via functions > (unnamed)`. The verify receipt associates its primary/rerun log slots with these two files in the opposite order from their contents, so this judgment follows the actual log contents.

Read the failing test, setup helpers and local-dev build call. The leaf diff does not touch the EmDash suite, its fixture/build helpers, end-offer product code, package.json, bun.lock, bunfig.toml or rerun-named-failures.ts. The affected helper chain has no dependency on the changed scoreboard/capture surfaces. No plausible leaf cause was found.

The narrowest meaningful rerun reproduces the failed setup group rather than trying to select a nonexistent named test:

`akrogon run-check --name merge-red-end-offer -- bun test --isolate --parallel=4 ./.claude/skills/dev-build-emdash/test/end-offer.test.ts -t 'end offer on_site via functions'`

It completed exit 0 with **11 pass / 0 fail**, including the beforeAll setup that failed in land. Its 53 filtered cases are other groups in that file, not a replacement for full merge verification. The configured runner options and actual test body/setup are unchanged.

This is not a same-named-test second red: the original failure is unnamed, and the actual narrow rerun is green. No compared base run or base_verdict proves an original main defect. The retry-parser error explains why automatic recovery did not run, but does not show that the Astro build defect persists. Therefore this is inconsistent under the specific red-merge rule, not a leaf repair, an uncovered demonstrated main red, or a known-red cover. No base-red report is filed for the unexplained Astro build failure.

### Evidence

- M1: `implementation/check-verify-1796365859291-2059203.log`, read through akrogon log: original full run, actual Astro build error at local-dev.ts:271 and end-offer.test.ts:208, named suite/setup failure and completed 733/1 runner summary.
- M2: `implementation/check-verify-1796365859451-2059203.log`, read through akrogon log: automatic retry lookup exception, exit 1 before any test reran.
- M3: `check merge-red-end-offer: 0 implementation/check-merge-red-end-offer-1796366012381-2554900.log`, read back whole: 11 pass / 0 fail in 25.27s, original failing setup now succeeds.
- M4: `issues/verify-runs.jsonl` row for run be796b9e and `issues/merge-attempts.jsonl` row for attempt c73b0e14 confirm head, base, original command, red outcome and the sole reported failure.
- M5: dependency setup completed under the configured install lock before M3. The narrow test uses local fixture servers and fixture-minted auth only, with no paid/model/account operation. Its owned test terminal exited 0 and was removed. Worktree is clean and HEAD still equals rejected top.

No branch edits or commits, no test changes, no full-suite rerun and no merge_checks command were performed. The next merge move can reuse the red top's leaf receipt exception because HEAD is unchanged. Full merge verification stays with the command's land run.

### Separate reusable retry-parser observation

The existing retry utility takes the final title segment and demands it occur literally in source. A runner-generated `(unnamed)` setup suffix defeats that lookup before the retry starts. This is outside the leaf's implementation and is not repaired on this branch.

Following the lifecycle lesson rule, recorded an active line and `learnings/history/2026-12-04-rerun-unnamed-setup.md` in the registered framework checkout, left uncommitted for the operator. Keyword/mechanism matching found no existing lesson for this retry lookup failure.

Used seed-issue's lesson-triggered route. Source and package caller were read before filing. Root akrogon.yaml routes to Tamdoma/tamdoma-framework, matching origin. Both read-only lookups succeeded: own reports since 2026-12-02, all states, limit 20; `rerun unnamed`, all states, limit 8. No covering report was found. Filed only the retry lookup observation, with no claim about the Astro build cause and no proposed fix or operator decision.

Last operation: created https://github.com/Tamdoma/tamdoma-framework/issues/1015
Next: none intake submitted

No operator-only item or reusable Nit remains unrecorded. Requested phase: merge, slot B, unchanged head.
