# Slot B review — 2026-12-06

Verdict: **fix**.

Base: `d1eb01fc7788c92a819d1233239da5fef38db45c`.
Reviewed head: `470ee6aa2365df25ddc434df263a24fb62d35519`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/shared-workflow-trim-area`.
Initial inline review, B alone. No branch edits or commits made.

## Fixes

### F1 — Risk-area cases were deleted without their required plant records

The report's Plant records section says no protected-class file was deleted. The deleted source contradicts that claim. These are actual checks of the named keep classes, not merely assertions about harness wording:

| Deleted file | Cases and actual source | Consequence of losing the check |
|---|---|---|
| `.claude/workflow/scripts/test/record-homepage-chain.test.ts` | `parseGrantFlag` allowing/refusing cases, `spendGate` undercount/equality cases, and `keeps landed recordings when a copy mid-set fails`. The documented capture command invokes `record()` → `parseGrantFlag`; `spendBeforeWave` uses `spendGate` before paid waves, and the same command publishes through `writeRecordingSet`. See base test lines 24–35, 200–233, 394–418 and current runner lines 185–218, 285–295, 1155–1170. | Paid-run authorization, spend accounting and preservation of existing recordings lose their checks. |
| `.claude/scoreboard/bench-tally.test.ts` | T4/T4b and T20 exercise the operator's 100-session cap, including failed-trial accounting. Current `bench.ts run` calls `checkCap` before resolving or launching its real capture job. See base test lines 230–251 and 458–514, current `bench.ts:253`. | The retained paid benchmark can exceed its grant if cap accounting breaks, with no demonstrated surviving catcher. |
| `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` | `concurrent builders preserve exclusive consumer use after a stale PID lock`, `killing the holder releases the consumer lock for its waiting successor`, and `different lanes at the same revision cannot unlink each other's archive`. Real processes invoke `createAcceptanceConsumer`; the retained helper locks and recursively rebuilds the shared consumer directory. See base test lines 69–106 and 249–295, current helper lines 334–347. | Concurrent capture/rebuild runs lose checks against overwriting an active consumer and archive races. |
| `.claude/hooks/tests/capture-local-staging.test.ts` | `criterion 2: a fake fresh run whose third step throws keeps the prior recording and stages its output into the failure evidence` and `a recording write failure after the last step preserves the prior recording` invoke the capture implementation across real filesystem failures. See base lines 190–230. | Failed recaptures lose the tests proving existing recordings survive. |
| `.claude/hooks/tests/satellite-replay-consumer.test.ts` | `consumer env drops API key and launcher vars; trap flag travels separately`, `trap blocks api.anthropic.com with a log line; refused localhost is untrapped`, and `concurrent trust writers from separate processes keep every entry`. See base lines 228–268 and 520–537. | Replay credential/spend isolation and concurrent trust-store preservation lose their checks. |

**Criterion:** brief 2 requires one defect plant and a named surviving catcher red under it for every deleted risk-area test. The design explicitly lists money/spend, data loss, crash/recovery and races as keep reasons. No such plant record exists for these deletions. Calling these cases harness plumbing does not weigh the relevant keep-class evidence. Rejudge the affected cases against those classes. Retain the required cases, or justify an allowed redundancy with its named survivor and required scratch plant. Apply the same review to the other risk cases within the deleted files rather than treating this table as an exhaustive list of cases.

This finding does not ask for live calls or a new test file.

### F2 — The kept R1 file has no forced-cause disposition

`disavow-build.test.ts` is flagged R1, is kept byte-identical, and has no cause fix or forced-cause red/green record in the report. The report names CRLF as the historical subject, but gives neither the rescued failing title nor the failure mechanism and its resolution. `issues/chart/lean-tests/slots/split-B-scripts/history.json` names the rescued title as `spam-signal detection list (spam-list-markdown) > the four backlink checks pass on an isolated copy whose spam-signal kits are CRLF`. That case still exists at current lines 737–794, but is absent from `verdicts.jsonl`'s case entries, which only include the adjacent LF/CRLF parity case.

**Criterion:** brief 3 requires the R file to be deleted or its flaky cause fixed with the forced failure and passing repaired run kept. Whole-lane green runs show it passed once, not that the rescued cause was resolved. Establish the actual rescued failure and record its causal disposition, including the required forced-cause evidence if kept. If an upstream cause fix already resolves it, identify that fix and its applicable evidence instead of inventing a new change. The historical classification itself is not evidence that the cause persists today.

### F3 — The area sweep and size outcome are unfinished

The report contains no verdict inventory for the assigned fixture files, the eight proof runners, other area runners and owned package lines. Its one paragraph saying every fixture directory still has a reader does not establish that every file is read or that kept transcripts have been compacted. No reader comparison or fixture-size sweep is cited. The review's tracked-file observation finds these owned survivors above 524,288 bytes:

| Bytes | File |
|---:|---|
| 1,029,726 | `.claude/hooks/tests/fixtures/declared-surfaces/recordings/components/transcript-child.jsonl` |
| 677,926 | `.claude/hooks/tests/fixtures/declared-surfaces/recordings/composer/transcript-child.jsonl` |
| 917,820 | `.claude/hooks/tests/fixtures/shape-inline-trace/child-transcript.jsonl` |
| 836,140 | `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-unavailable-guard/whole-skill-analysis/transcript-child.jsonl` |

These three assigned folders contain 73, 12 and 108 tracked files respectively. No named waiting reader or report to `verify-collapse` is recorded for the oversized survivors. This is a present criterion failure, not a recommendation to add another guard.

**Criterion:** brief 5 and plan C5/D7/D8 require the complete sweep, reader-safe deletion/trim evidence and either the size bound or the specified exception handoff. Finish the inventory and keep-rule judgments, account for runner imports and recording stamps, and perform the required comparisons over the actual changed inputs. For a justified oversized survivor, record its waiting reader and the `verify-collapse` handoff. Do not execute live capture commands: this leaf has no live grants.

### F4 — The regression-title derivation and unmatched-title record are missing

Plan D10/C4 requires a fresh title-level derivation from `issues/verify-runs.jsonl` logs and leaf defect/probe records. The report instead cites `history.json catchers=2` and `red_only` file counts without preserving that derivation or listing unmatched titles. In particular its deletion reason for `check-shape-inline-trace.test.ts` dismisses a `red_only` history entry as proof machinery, without identifying the failing title, source defect or whether it is one of the criterion's protected regression cases. A red-only filename count alone proves neither a regression catcher nor its absence.

**Criterion:** brief 4 explicitly preserves the exact regression cases and requires unmatched titles to be listed. The missing provenance is material to accepting the deletions and to deciding which named cases are protected. Complete the derivation against the reviewed base, resolve the affected deleted/trimmed files against it, and save the matched titles with their source evidence plus unmatched titles for review. Where evidence is unavailable, state that limitation and preserve the potentially affected cases rather than declaring them to have no catch. This is a missing required input/record for the deletion decisions, not a demand to turn the model's judgments into a test.

### F5 — Removed cases and requested totals are not recorded accurately

All three `trimmed` entries in `verdicts.jsonl` have `cases_cut: 0` and no cut case rows. The actual diff removes four named cases from `capture-bench-flags`, six from `satellite-live-replay-cases`, and one from `ingest-spider-findings`. The report lists survivors but no reason attached to each of those removed cases. Its satellite section additionally marks four frontmatter strings such as `effort: high [matrix row]` as kept cases, although they are fixture text, not test matrix rows. The record says 986 case entries but contains 988, and also omits actual `test.skipIf` cases such as F2's rescued case. This is not a request for exact prose or a particular serialization.

**Criteria:** brief 1 requires each removed case in a trimmed file to have its reason, and brief 7 requires counts of files, cases, fixtures and script lines deleted, kept and trimmed. The totals currently give file and line counts only. Reconcile the case record with actual test declarations, record each removed case's reason or named surviving duplicate, and add the requested counts with clear units. The material consequence today is that the audit record cannot demonstrate that the cut and retained cases satisfy the agreed protection and keep rules.

## Verification evidence and judgment

- Existing required leaf receipt is green for the exact reviewed head. `issues/verify-runs.jsonl` records run `58bd34ca-847e-44cc-8958-f525e9c967c9`, setup 0 and cheap 0. Read back `implementation/check-cheap-1796552186160-426720.log` with `akrogon log`; no required check is being waived. The report's final receipt UUID differs, but its head and actual log match this green receipt.
- Read the recorded rebased evidence: hooks 5654 pass / 6 skip / 0 fail, shared/backlink/technical-SEO 877 pass / 5 skip / 0 fail, and workflow 8 tests / 0 fail. These prove those survivors passed. The kept summaries do not substitute for the missing criterion-specific records above.
- Read `check-sw-verify-core-1796549389870-2671401.log` and `check-sw-emdash-retry-1796549969467-3417068.log`. The former reports two failures plus an unhandled setup error in the untouched emdash lane, the retry reports 667 pass / 0 fail. The leaf touches none of that chain. Accept the retry as inconsistent evidence under the lifecycle rule, not a blocking leaf defect or a base-red finding.
- Existing abandoned capture has `implementation/cleared-64de3a37-22d4-40fd-93d7-dfba137e658d.md`; it records a stopped local-only run, discovery and the absence of authenticated writes. It is not passing proof. This review launched no covered operation or paid session.
- Review observation: `check sw-review-evidence: 0 implementation/check-sw-review-evidence-1796559290013-118211.log`, read back with `akrogon log`. It records the 95 file verdict counts, missing trim entries, tracked fixture sizes and all trailers. Its plain-file historical-log search found no matching failures and is **not** accepted as a history derivation because historical logs may be archived. F2 additionally reads the chart's recorded rescue-title map. No inference of no historical catches is made from the search.
- `git diff --check <base>...HEAD` is clean. Worktree is clean. The full check set was not rerun: the exact head has its green receipt and the blockers are the concrete scope/proof defects above.
- The review observation completed normally. A subsequent `akrogon stop-run` attempt found no owned run because it had already ended; there was no stopped review proof or abandoned review capture.

## Gap decisions and protected surfaces

D1/D2 correctly use the current contract and live base. D3 correctly allows a delete before a cause fix, but its kept branch lacks the required evidence (F2). D4's trailer generation choice is allowed. D5's per-distinct-defect grouping is allowed, but the assertion that no risk case was deleted is contradicted by F1. D6's technical-SEO fixture ownership is respected. D7/D8 state the right fixture/runner rules, which are not completed by the report (F3). D9's `session-trace-argv.test.ts` and source are unchanged. D10's required history evidence is missing (F4). D11's excluded double-run lines are unchanged. D12 correctly forbids fresh live calls under the empty grant set. No new test file or proof machinery was added.

The P1–P11 enforcement implementations and the named step-bench dependency are unchanged. The two retained satellite regression case bodies are unchanged. This does not excuse the risk-case deletions in F1 or complete the history audit in F4.

## Docs

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md` and `.claude/workflow/AREA.md`, including the shipped Formspark suite's ad-hoc contract. No AREA file is changed or deleted. No documented user behavior changed. The restored Formspark and mockup specs have no net diff. The stop-census lane removal follows its deleted test group; script ownership still needs the complete C5 record (F3).

## Test-Change audit

Read the installed `src/test-files.ts`: changed/deleted paths use `testFile`, added paths use `namedTestFile`. All 41 net changed/deleted test source paths have a trailer. No test file is added. Four additional deletion trailers refer to the Formspark and mockup specs subsequently restored byte-identical; they do not justify a net deletion and are assessed against the report's explicit restoration instead. There is no cut-ledger waiver.

Every trailer cites `implementation/report.md`. Trailer presence passes. The risk-class reasons are rejected under F1, the three trimmed-file reasons lack their per-case records under F5, and historical protection remains unproven under F4. The remaining no-keep-reason deletions have no separate blocking finding from this review. This is not blanket approval of the incomplete sweep.

The complete trailers in `<base>..HEAD` follow:

```text
Test-Change: .claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts implementation/report.md trim verdict: cases deleted, kept cases carry named reasons
Test-Change: .claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/workflow/scripts/check-formspark-capture-cases.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/workflow/scripts/check-formspark-cleanup.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/workflow/scripts/check-formspark-command.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/workflow/scripts/check-formspark-fill.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/workflow/scripts/check-formspark-noform.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/workflow/scripts/check-log-facts-proof.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/workflow/scripts/check-offer-reservation-proof.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/workflow/scripts/check-residue-triage-proof.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/workflow/scripts/check-unit-outcome-proof.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/workflow/scripts/dispatch-costs-route.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/workflow/scripts/e2e/mockup-bundle.spec.mjs implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/workflow/scripts/test/record-homepage-chain.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/formspark.spec.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/upload.spec.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/skills/test-audit-backlink-portfolio/scripts/test/merge-wiring.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/scoreboard/bench-parallel.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/scoreboard/bench-scan-version.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/scoreboard/bench-tally.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/scoreboard/release-drop.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/scoreboard/stop-census.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/apply-change-proof.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/backlink-capture-seeds.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/capture-bench-flags.test.ts implementation/report.md trim verdict: cases deleted, kept cases carry named reasons
Test-Change: .claude/hooks/tests/capture-failure-layouts.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/capture-local-staging.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/check-batch-lane-trace.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/check-satellite-live-replay.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/check-shape-inline-trace.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/context-acceptance-consumer-lock.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/context-delivery-recordings.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/declared-surfaces.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/docs-identity-proof.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/internal-gate-proof-resume.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/phase-capture.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/removal-pins.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/satellite-live-replay-cases.test.ts implementation/report.md trim verdict: cases deleted, kept cases carry named reasons
Test-Change: .claude/hooks/tests/satellite-replay-consumer.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/satellite-trial-cases.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/satellite-trial-ledger.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/satellite-trial.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/scratch-writer-cleanup.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
Test-Change: .claude/hooks/tests/write-review-copy-pin.test.ts implementation/report.md deletion verdict: file deleted, no surviving keep reason under the 2026-12-05 rule
```

## Nits and operator actions

No Nits held. No operator action is required to record or repair these findings.

## Phase result

`akrogon phase shared-workflow-trim-area check.repair --slot B --verdict fix` exited 0 and printed `moved check.repair`.

## check.repair — 2026-12-06 — routing before product edits

The head is still `470ee6aa2365df25ddc434df263a24fb62d35519` and the worktree is clean. This pass will not edit the recorded keep/delete decisions or product/test/fixture code before routing them.

- F1 goes to A under the recorded-model-choice exception: the writer must rejudge the risk-case deletion choices against the missing spend/concurrency/data-loss evidence. Restoring a whole file by B would itself replace the writer's keep/trim decision.
- F2: B will recover the actual R1 receipt and inspect its source evidence. A owns a required cause repair together with new accepting proof when no unchanged proof covers that repair, and owns any revised keep/delete choice. No cause or code change is presumed from a historical title alone.
- F3 goes to A under the recorded-model-choice exception: the incomplete fixture/runner keep decisions and their missing read/size evidence must be completed by their writer. B will not choose a fixture trim or size exception for A.
- F4: B will extract the missing receipt/title references as factual evidence. The writer must then weigh those sources against the deletion choices. Candidate matches are not automatic regression classifications.
- F5: B will correct objectively false count/fixture-text claims and provide the actual declaration inventory. A owns the remaining per-case keep/cut reasons and judgments, which cannot be replaced by B's inventory.

No new proof machinery, live grant, or operator action is needed for this routing. Existing TypeScript AST parsing and Git reads supply the factual inventory; the script is temporary, has no judgment gate and launches no test or external service.

### check.repair results and evidence

B completed the factual part of F5 and prepared the missing factual input for F2/F4. No Fix is claimed fully closed: the remaining decisions below belong to their writer. No branch file changed and no commit was made. Lifecycle records were updated at the required `leaf=` location.

- **F5 factual corrections:** `implementation/verdicts.jsonl` now records the actual 4/6/1 removed declarations in the three trimmed files, with their original file-level reasons attached without rejudgment. The four satellite frontmatter strings falsely presented as matrix cases were removed. The R1 `test.skipIf` declaration was added with the original kept-file reason. The actual row count changed from 988 to 996. `implementation/report.md` now explicitly describes a preliminary ledger rather than claiming 986 complete cases. Its B correction section distinguishes declaration templates, ledger rows and executed cases. The original classification reasons still require A's review, and remaining truncated/dynamic titles and expanded case counts remain open.
- **F5 source inventory:** `implementation/repair-case-inventory.json` lists declarations from the TypeScript AST at the reviewed base and head for all 95 owned paths, including `test.skipIf` and `test.each` wrappers. Counts are 958 before, 596 after, 351 removed with whole files and 11 removed from trimmed files. This is a source inventory, not a runtime test count or a keep-rule verdict.
- **F4 receipt evidence:** `implementation/repair-history-evidence.json` saves 1,738 failure-title references, their receipt/run/head/log references and possible owned declaration matches. `implementation/repair-unmatched-titles.txt` saves 830 unique titles without a literal declaration match in this leaf. These include unrelated areas and dynamic/script titles. The JSON separately lists 552 red attempts lacking saved failure names whose logs still need recovery. None of these counts classifies a regression, excuses a deletion, or replaces reading leaf defect/probe records.
- **F4 concrete lead:** the deleted `.claude/scoreboard/release-drop.test.ts` has the literal matched failure `release build drops the scoreboard folder > a release tree ships no verification reference to the dropped scoreboard and its cheap lane executes`. Read `issues/open/lean-tests/test-cuts/satellite-chain-test-audit/implementation/check-cheap-1796428853463-3696857.log` with `akrogon log`: its release-clone cheap invocation returned 2, and the enclosing log also reports typecheck exit 2. A must identify the underlying defect before classifying this as a protected regression catcher or a cascade. A failure name by itself does not settle that choice.
- **F2 exact receipt:** the R1 rescue came from `leftover-pairs-reach-gate` merge run `8366cdeb-129b-4f23-984f-e6191560afe1`, head `148ce5e882a61d51207c2076cd2f9d3a9a20d625`, 2026-12-02. The first attempt failed the nested CRLF-copy check plus an audit-spine check; the receipt records the final command green. The missing original log prevents distinguishing the outer check's own failure mechanism from a nested cascade. `akrogon log` reports `no log for recorded path` with kind `nomatch`. No cause fix is inferred from this or from unrelated catalog-columns failures of the same title.

Kept commands, all read back with `akrogon log`:

- `check sw-repair-records: 0 implementation/check-sw-repair-records-1796559768220-161317.log` — required flocked setup followed by the AST/receipt observation. Setup reported no dependency changes. The observer launched no test or outside call.
- `check sw-repair-r1-log: 1 implementation/check-sw-repair-r1-log-1796559824976-171603.log` — completed evidence lookup reporting the unavailable historical log. This is not a failing product test, a killed run, or a claim of base red. The original source evidence remains missing.
- `check sw-repair-record-correction: 1 implementation/check-sw-repair-record-correction-1796559911264-176417.log` — an initial broader title-completion draft refused an ambiguous prefix before writing any artifact. It is not accepted proof. B removed that unrequested title-rewriting step and retained the source inventory for A instead.
- `check sw-repair-record-correction: 0 implementation/check-sw-repair-record-correction-1796559938803-178560.log` — the limited factual correction above. Old/new counts, the four removed fixture rows, twelve added declarations and trim counts are recorded by the command.

B read the saved correction and report, confirmed all five finding references remain present, and confirmed the product worktree is clean at the same reviewed head. All new runs completed with a `check` line. The temporary observer/correction scripts were deleted. No test, skip, filter, runner setting, fixture or source changed. No paid/live operation ran and no operator action is open. No new or reusable Nit is held. No `akrogon verify` ran because this pass hands off to `check.fix`, for which the skill requires no full check set.

### Handed to A

- **F1:** redo the recorded risk-case deletion choices against the named spend, concurrency and data-loss evidence. Exception: recorded model choice. The writer must decide required keeps versus allowed redundancies and supply any required plant records.
- **F2:** complete the recorded R1 keep/cause disposition using the exact receipt above and the explicit missing-log limitation. Exception: recorded model choice for that disposition. A owns any resulting code-plus-new-proof pair when an unchanged accepting proof does not cover it. B found no established repair or known forced cause that can be replayed as a proof-only correction; it must not invent one from the test title.
- **F3:** finish the recorded fixture/runner/script keep-rule choices, their reader evidence, trims and any allowed named size exceptions. Exception: recorded model choices. The preliminary assertion that all folders have readers cannot be mechanically promoted into those missing choices.
- **F4:** weigh the saved title/log candidates and remaining log/leaf-record evidence against the deletion choices, then record matched regression cases and the disposition of unmatched titles in the report. Exception: recorded model choices. B supplied references and unmatched-title data but cannot decide the writer's regression/keep classifications.
- **F5:** complete the case audit against `repair-case-inventory.json`, record the writer's reasons for the actual cases, reconcile parameter/dynamic cases, and finish the fixture/script counts after F3 settles. Exception: recorded model choices for per-case reasons. The factual 4/6/1 cut counts, four false rows and missing R1 entry have already been corrected, so do not repeat those edits or mistake the 996 preliminary entries for executed cases.

### check.repair phase result

`akrogon phase shared-workflow-trim-area check.fix --slot B` exited 0 and printed `moved check.fix`.

## check.review re-check — 2026-12-06 — after A check.fix

Verdict: **fix**. Prior reviewed base remains `d1eb01fc7788c92a819d1233239da5fef38db45c`; prior reviewed head `470ee6aa2365df25ddc434df263a24fb62d35519`; repaired head `29805781eca9bb5f465ede27155566f91a6dd0e5`. Reviewed only that repair diff and the evidence/dispositions for F1–F5. A records no refresh/rebase, so no range-diff is required and no main commits are part of this review. The branch is clean. No code or test was edited by B.

| Finding | Re-check result |
|---|---|
| F1 | Resolved: the cited risk files and additional trial files are restored. No new contradiction to A's revised remaining-file judgments is raised. |
| F2 | Open: the forced defect predates and differs from the R1 rescued failure. |
| F3 | Open: the shape-inline comparison stops before reading the changed transcript. |
| F4 | Resolved: release-drop and apply-change-proof were preserved, unmatched-title evidence is saved, and the writer records the remaining history limitations. No different reading alone opens another repair. |
| F5 | Partly resolved: the eleven cut reasons and restored-file states are recorded, but final counts contradict the repaired files. |

### F2 — the new proof does not establish the R1 cause

`check-sw-fix-f2-forced-cause-v2-1796562340891-485734.log`, read with `akrogon log`, proves the existing **parity** test catches the pre-October-28 regex bug: one red with that defect planted, one green after restoration. Accept that result for that old bug. It does not prove the cause of the **nested four-check copy** test rescued on December 2.

The report calls `c59d575f5d` the upstream cause fix for R1. Git shows that commit is already an ancestor of rescued head `148ce5e882a61d51207c2076cd2f9d3a9a20d625`. The failed R1 run therefore already contained that fix. The kept forced-cause command runs a different test, explicitly filtering out the rescued case. The source log remains unavailable, so the report's additional claim that the rescued failure was an unrelated nested cascade has no causal evidence attached to it.

This confirms the original F2, under brief criterion 3 and plan C3. Record an actual forced-cause disposition for the rescued nested check, or applicable upstream causal evidence. Do not repeat the already-proven parity experiment or invent a cause from the common word CRLF. No new live call or test file is requested.

### F3 — the shape fixture proof never reaches its changed input

The repaired child transcript and its receipt hash changed, but `check-sw-fix-f3-shape-cli-1796561197576-364650.log` records `pass:false, failure:revision-mismatch`. The report explicitly accepts this as the same outcome before and after even though the revision gate runs before transcript reads. At `.claude/workflow/scripts/check-shape-inline-trace.ts:271`, `checkShapeInlineTrace` returns for the source-tree mismatch before calling `checkTranscript` and `checkChildTier` or checking artifact hashes. Thus the recorded outcome would be identical even if the compacted transcript were empty or invalid. The log's printed `exit=0` does not turn its `pass:false` result into a passing consumer proof.

The six green before/after reader summaries do not include that checker, and the separately reported counts of tool-use/inventory writes do not exercise its full transcript contract. The report's claim of fourteen preserved tool-use entries alone cannot prove tier, retired-tool and artifact-binding behavior.

This confirms the original F3, under brief criterion 5, design Shared fixture rule and plan D7/C5. Supply a reader comparison that actually exercises the changed transcript and receipt, or preserve the original recording and use the permitted named-reader size-exception handoff while its replay waits for re-recording. This finding does not authorize or require a paid recapture. The other eight compacted transcripts have the cited green reader comparisons and meet the size bound; their edits are not rejected by this finding.

### F5 — final counts were not reconciled after the restorations

The new F5 section says `cases_cut` totals 380, but the saved ledger now sums to **252**, both for `cases_cut` and for rows whose verdict is `cut`. This is a fixed numeric contradiction, not a judgment about whether the cases should stay.

The new F3/F5 final script summaries still say one package script row plus one cheap-lane token was removed versus the base. The repair restored both. `package.json` is byte-identical to base: both blob IDs are `6ee1dd9cab00f5780b28e10cf6955ee96575b151`. The final net package row/token removal counts are therefore **zero**. Counts of ledger entries, source declarations and runtime-expanded cases must retain their stated units rather than being interchanged.

This confirms the count part of F5 under brief criterion 7. Correct the current final summaries from the saved final files and distinguish them from the original pass's historical counts. The 4/6/1 trimmed-file reasons and restored-file keep states are accepted; no new per-case judgment is requested here.

### Verification and source evidence

- Exact repaired tree: `63f5b6ef1fe4709df4d8ce7bcad30b171be85597`. Both `41bb4ce0ce` and empty trailer commit `29805781ec` have this tree. The leaf receipt `cf400053-3b2d-4e03-b682-93634264a125` records setup 0 and cheap 0 for that tree. Read `implementation/check-cheap-1796563052859-742171.log` with `akrogon log`; the restored scoreboard lane also reports 16 pass / 0 fail. The required receipt stands. No full check rerun was needed for these report/proof defects.
- Read the restored-file records: `sw-fix-f1-restored-unit` 39/0, `sw-fix-f1-hooks-batch` 57/0, `sw-fix-f1-consumer` 19/0 and `sw-fix-f4-release-drop` 2/0. `sw-fix-hooks-selftest` records 5734 pass / 6 skip / 0 fail. These are accepted for the behaviors they exercise, not as substitutes for F2/F3's missing outcomes.
- Read the two F3 reader logs: composition-spine 66/386 expectations, landing-composition 11/45, receiving-contract-draft 262/326, recording-driver-cleanup 11/26, coverage-unavailable 19/323, token-contrast-runner 2/5, identical before and after. The shape checker is absent from those green reader results.
- `git diff --check 470ee6aa..29805781` is clean. Opened the live workflow/hooks area documentation and reference index. No AREA file changed, and no documented user behavior changed. The restored package lane matches the base. No new test file was authored: restored files return their base contents. The deleted docs-identity and offer-reservation runners have no remaining tracked reference under `.claude`, `docs` or `package.json`.
- Read-only observation capture: `check sw-recheck-evidence: 0 implementation/check-sw-recheck-evidence-1796563946734-1096295.log`, read back with `akrogon log`; confirms all ten restored files byte-identical to base, all nine compacted transcripts under the size bound, tree identity, R1 ancestry, actual ledger sums and the net package identity. This run waited for the other leaf's land reservation before starting, which is not an incomplete proof or a failure.
- No covered operation, paid session, code change, reusable Nit or operator action in this review. F2/F3 remain criterion-proof failures; the green configured check is not being reported red and no known-red waiver is requested.

### Repair Test-Change audit

The initial trailer list remains above. All trailers newly added in the repair range are listed below. Restoration trailers cite F1/F4's source evidence and the actual restored base tests. The eight non-shape transcript trim trailers have the before/after reader evidence. The shape transcript and receipt trailers remain subject to F3. No new test-file gap or cut-ledger waiver is asserted.

```text
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/trace-receipt.json implementation/report.md fixture trim verdict: artifact_sha256.child-transcript re-bound to the compacted transcript bytes so the hash pin stays truthful for the eventual re-record
Test-Change: .claude/scoreboard/bench-tally.test.ts implementation/report.md reversal verdict: lane wiring restored with the file, covers exactly the restored scoreboard tests
Test-Change: .claude/scoreboard/release-drop.test.ts implementation/report.md reversal verdict: lane wiring restored with the file, covers exactly the restored scoreboard tests
Test-Change: .claude/hooks/tests/apply-change-proof.test.ts implementation/report.md reversal verdict: file restored, potentially-affected regression preservation per review F4 rule
Test-Change: .claude/hooks/tests/fixtures/declared-surfaces/recordings/components/transcript-child.jsonl implementation/report.md fixture trim verdict: compacted under the compact tool-event rule, no test reader, output trees unchanged
Test-Change: .claude/hooks/tests/fixtures/declared-surfaces/recordings/composer/transcript-child.jsonl implementation/report.md fixture trim verdict: compacted under the compact tool-event rule, no test reader, output trees unchanged
Test-Change: .claude/hooks/tests/fixtures/declared-surfaces/recordings/design-system/transcript-child.jsonl implementation/report.md fixture trim verdict: compacted under the compact tool-event rule, no test reader, output trees unchanged
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/child-transcript.jsonl implementation/report.md fixture trim verdict: compacted under the compact tool-event rule, receipt artifact hash re-bound, checker CLI outcome unchanged
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-unavailable-guard/whole-skill-analysis/transcript-child.jsonl implementation/report.md fixture trim verdict: compacted under the compact tool-event rule, coverage-unavailable readers green identical before and after
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-unavailable-guard/render-team-report/transcript-child.jsonl implementation/report.md fixture trim verdict: compacted under the compact tool-event rule, coverage-unavailable readers green identical before and after
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-unavailable-guard/render-client-report/transcript-child.jsonl implementation/report.md fixture trim verdict: compacted under the compact tool-event rule, coverage-unavailable readers green identical before and after
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-unavailable-guard/diff-vs-prior-run/transcript-child.jsonl implementation/report.md fixture trim verdict: compacted under the compact tool-event rule, coverage-unavailable readers green identical before and after
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-unavailable-guard/service-page-coverage/transcript-child.jsonl implementation/report.md fixture trim verdict: compacted under the compact tool-event rule, coverage-unavailable readers green identical before and after
Test-Change: .claude/scoreboard/release-drop.test.ts implementation/report.md reversal verdict: deletion reversed under check.fix F4, proven regression catcher restored
Test-Change: .claude/workflow/scripts/test/record-homepage-chain.test.ts implementation/report.md reversal verdict: deletion reversed under check.fix F1, file restored with its protected risk-class cases
Test-Change: .claude/scoreboard/bench-tally.test.ts implementation/report.md reversal verdict: deletion reversed under check.fix F1, file restored with its protected risk-class cases
Test-Change: .claude/hooks/tests/context-acceptance-consumer-lock.test.ts implementation/report.md reversal verdict: deletion reversed under check.fix F1, file restored with its protected risk-class cases
Test-Change: .claude/hooks/tests/capture-local-staging.test.ts implementation/report.md reversal verdict: deletion reversed under check.fix F1, file restored with its protected risk-class cases
Test-Change: .claude/hooks/tests/satellite-replay-consumer.test.ts implementation/report.md reversal verdict: deletion reversed under check.fix F1, file restored with its protected risk-class cases
Test-Change: .claude/hooks/tests/satellite-trial.test.ts implementation/report.md reversal verdict: deletion reversed under check.fix F1, file restored with its protected risk-class cases
Test-Change: .claude/hooks/tests/satellite-trial-ledger.test.ts implementation/report.md reversal verdict: deletion reversed under check.fix F1, file restored with its protected risk-class cases
Test-Change: .claude/hooks/tests/satellite-trial-cases.test.ts implementation/report.md reversal verdict: deletion reversed under check.fix F1, file restored with its protected risk-class cases
```

### Re-check phase result

`akrogon phase shared-workflow-trim-area check.repair --slot B --verdict fix` exited 0 and printed `moved check.repair`.

## check.repair — 2026-12-06 — second repair routing

Reviewed head at entry: `29805781eca9bb5f465ede27155566f91a6dd0e5`; worktree clean. F1/F4 remain resolved. Routing before edits:

- **F3: B repair.** Preserve A's existing keep/wait-for-re-record decision, but undo the unsupported mechanical compaction of `shape-inline-trace/child-transcript.jsonl` and its receipt hash. The unchanged Git identity check against the leaf base accepts this preservation without a new reader test or an altered receipt. Plan D7 and brief 5 already permit reporting the preserved oversized recording with its waiting reader. The authoritative successor of `verify-collapse` is `verify-area-collapse` (chart lane-shape Taken Q1(a)); that leaf's brief Inputs explicitly consumes every trim leaf's named-reader size exceptions, and criterion 5 permits that list until lean-walk-control. The exception will be saved here for that consumer, without changing another leaf or choosing a new keep/delete outcome.
- **F5: B repair.** Recalculate current report values after the F3 preservation and label the old implementation counts as historical. The previous repair missed the root because it restored files/lane wiring without regenerating the final summaries. Search the report's other current totals for the same stale-state problem. Fixed counts are mechanical, not per-case model judgments.
- **F2: Handed to A.** The writer must redo the recorded R1 causal disposition against the December 2 rescued nested-copy case and the ancestry contradiction. The October parity proof is already accepted for its own bug and will not be rerun. B cannot replace that causal choice with an invented forced cause, and B's correction rule does not permit deleting/skipping the nested test. No new or widened live action is authorized.

The F3 rollback uses the unchanged preservation proof already required by plan C4/the review: Git must report no difference from the original recording and receipt. There is no new proof machinery or added test file. F2's missing historical log is missing evidence, not missing proof machinery and not an operator action.

### Second check.repair — results

**F3 repaired in `c85f64346029809ff4ac7f497faeb93d0c582dd7`.** Restored only `shape-inline-trace/child-transcript.jsonl` and `trace-receipt.json` to the leaf base, preserving the existing keep/pending-re-record outcome rather than substituting a new capture or hand-patched identity. The same unchanged Git preservation command was red before and green afterward. The original transcript is 917,820 bytes with SHA-256 `6d8b59ed631e4aa410af075638a1c4e7da5d12d0d8b69b6d3635da06b71a12e7`, matching the original receipt.

The named-reader exception is recorded in `implementation/fixture-size-exceptions.json`, addressed to `verify-area-collapse`, the successor of the retired `verify-collapse`. Its brief Inputs (from every trim leaf) and criterion 5 explicitly consume such reported waiting-reader files until lean-walk-control. The waiting reader is `.claude/workflow/scripts/check-shape-inline-trace.ts`; the operator's 2026-11-13 no-paid-re-record decision is recorded by `74ce2e7c72`. The packet lives in this leaf, where the successor's contract says to consume it; no other leaf or design was edited. No green shape replay is claimed.

Why the earlier repair missed: it treated the reader's pre-input revision refusal as comparison evidence. Checking the other eight changed transcripts found their existing paired green reader evidence; they were retained. Removing this unsupported byte transformation removes the proof gap without altering the reader or adding proof machinery. No changed input remains for the shape reader compared with the base. Both restored paths have `Test-Change` trailers naming this preservation and brief 5.

**F5 repaired in lifecycle artifacts.** Recomputed the current summaries rather than carrying edit-sequence counts forward. The earlier repair missed that file restores and package re-wiring invalidated its final counts. Search covered the F3/F5 current summaries, original-pass totals, fixture byte sums, runner inventory and timing keys. Results:

| Current fact | Correct value |
|---|---|
| Ledger rows / cut rows | 996 / 252 |
| Owned files deleted / kept / trimmed | 28 / 64 / 3 |
| Owned lines before / after | 26,267 / 19,926 |
| Assigned fixture files unchanged / compacted / deleted | 185 / 8 / 0 |
| Eight compacted transcripts before / after | 3,978,369 / 1,106,402 bytes |
| Separate preserved size exception | 917,820 bytes |
| Nine inventoried proof/variant runners deleted / kept | 3 / 6 |
| Net package script rows / cheap tokens removed | 0 / 0 |
| Net timing entries removed / newly added | 17 / 1 |

The previous reported compacted aggregate also had a 70,000-byte addition error. Current F3/F5 aggregates now come from the files. Original implementation totals and original changed-file summaries are labelled as prior-pass history; current totals are explicit. No model keep/delete judgment was replaced. F5 changes only this leaf's untracked lifecycle report, so it has no branch-file commit.

Kept evidence, read back with `akrogon log`:

- `check sw-repair2-f3-preservation-before: 1 implementation/check-sw-repair2-f3-preservation-before-1796564279275-1322867.log` — unchanged Git identity check shows the unsupported two-path difference on the handed-off head.
- `check sw-repair2-f3-preservation-after: 0 implementation/check-sw-repair2-f3-preservation-after-1796564327939-1335497.log` — identical command accepts the preserved original paths. This is the existing diff/identity proof for preservation, not a new test written to accept a modified behavior.
- `check sw-repair2-f3-commit: 0 implementation/check-sw-repair2-f3-commit-1796564360210-1339571.log` — records commit `c85f643460` and its two paths.
- `check sw-repair2-f5-counts-before: 1 implementation/check-sw-repair2-f5-counts-before-1796564365190-1340643.log` — numeric record contradictions: 380/1/1 against the actual 252/0/0.
- `check sw-repair2-f5-fix: 0 implementation/check-sw-repair2-f5-fix-1796564495755-1359985.log` — regeneration from current files. The later aggregate command also corrects the inherited F3 byte-sum sentence.
- `check sw-repair2-f5-aggregate: 0 implementation/check-sw-repair2-f5-aggregate-1796564526168-1368255.log` — records all current inventory/byte/timing counts above.
- `check sw-repair2-f5-counts-after: 0 implementation/check-sw-repair2-f5-counts-after-1796564530046-1368815.log` — the same unchanged numeric record check now reports 252/0/0 matching the files. This checks fixed numbers, not model reasoning or wording quality; no check was added to the repository.

All run-check operations completed with a check line. Before/after red records above are deliberate leaf-caused identity/count corrections, not unrelated main failures. No live call, paid session, environment-file access, permanent test, proof machinery, operator action or reusable Nit was added. Temporary scripts were removed. The product worktree is clean at the committed head. The existing eight-transcript comparison proof remains applicable; the reverted shape inputs are identical to the base, so no altered-transcript proof is required. No full check set ran: a check.fix handoff requires none, and the previous A receipt is not presented as a receipt for B's changed tree.

### Handed to A — remaining item

- **F2:** redo the recorded R1 causal disposition against its actual nested-copy failure and the already-present October fix. Exception: recorded model choice. The older parity reproduction is accepted and should not be rerun as an R1 fix. A must weigh the exact receipt and missing source-log limitation and supply the actual cause evidence or an admissible revised keep/trim decision. B did not delete/skip the case, invent a load cause or authorize a new live run. If that decision needs code and new accepting proof, A owns that pair under the repair split.

### Second check.repair phase result

`akrogon phase shared-workflow-trim-area check.fix --slot B` exited 0 and printed `moved check.fix`.


## check.review — 2026-12-06 — second repair re-check

**Verdict: ready. F1–F5 resolved.** No new Fix, Nit or operator action.

Base remains `d1eb01fc7788c92a819d1233239da5fef38db45c`. Prior reviewed head: `29805781eca9bb5f465ede27155566f91a6dd0e5`; B's preservation handoff: `c85f64346029809ff4ac7f497faeb93d0c582dd7`; reviewed repaired head: `fb81a3b164dbd03b03cc98e5fdaa663645607c92`, tree `2706cc552e157a554d8852ce162fabfac294f5f7`. No rebase occurred. Review is limited to the two shape-fixture restorations and the disavow nested-copy trim in this repair range.

### Finding dispositions

- **F1/F4 remain resolved.** The previous review accepted the restored risk/regression tests. This repair changes none of them.
- **F2 resolved.** A weighed the October-fix ancestry contradiction, the recoverable historical cascade failures, the December rescue receipt and its missing detailed log, and redid the disposition. The exact December cause remains unproven; this review does not turn the report's machine-pressure interpretation into an established cause. The actual change removes the whole nested four-lane copy rerun, including its recursive-test environment flag and 180-second timeout. The deterministic CRLF parity reproduction and refusal cases remain unchanged. The previously accepted planted-regex red/green proof establishes the parity test as the surviving catcher for that demonstrated regression. Direct lanes retain their own checks. The recorded trim choice now weighs the required evidence, removes the unstable nested execution itself and does not contradict a demonstrated CRLF regression caught uniquely by the deleted wrapper. A different judgment about its marginal value would not justify another Fix. No product parser changed.
- **F3 remains resolved.** Both restored shape files are byte-identical to base. The child transcript remains 917,820 bytes, SHA-256 `6d8b59ed631e4aa410af075638a1c4e7da5d12d0d8b69b6d3635da06b71a12e7`. The named-reader exception packet remains available to `verify-area-collapse`. No green shape replay is claimed. The other eight compactions retain their accepted paired reader evidence.
- **F5 remains resolved.** The report's B-preservation checkpoint plus the explicitly recorded one-case A trim reconcile to the saved final ledger: 95 owned files, 28 deleted / 63 kept / 4 trimmed, 996 case entries, 253 cut rows and summed `cases_cut` 253. Actual surviving owned files total 19,868 lines, 58 fewer than the B checkpoint. Source declarations are 715 after the one removed declaration, versus 958 before. The earlier checkpoint totals describe that earlier head; A records its additional trim and the final ledger agrees. Package scripts remain byte-identical to base, so net script-row/token removals remain zero. No material count or verification gap remains.

### Verification

Read `implementation/check-sw-fix2-disavow-post-trim-1796565170992-1526344.log` with `akrogon log`: 22 pass, 0 fail, with the CRLF parity case explicitly green. Read the current `implementation/check-cheap-1796565321240-1565718.log` with `akrogon log`. The authoritative `issues/verify-runs.jsonl` receipt is **`cfbaaf21-7365-428c-bc4a-3aed8fab526a`**, not the run identifier transcribed in A's report. It records this exact reviewed SHA/tree, unchanged base, setup 0 and cheap 0, completed at `2026-12-06T13:55:21.249Z`. The report cites the correct log; the identifier correction here does not affect the proof. No rerun was needed.

`git diff --check 29805781..HEAD` is clean and the worktree is clean. Inspected the complete test repair: only the nested case and its two unused imports changed. No new test file, product behavior, AREA file or documented user behavior changed. The live skills area documentation and reference index remain applicable. No live/paid operation, environment-file access, permanent test, temporary helper or lesson change was made during this review.

### Repair Test-Change audit

The prior trailer audits stand. These are all three new trailers in `29805781..fb81a3b164`; each cites the report's concrete disposition and matches its changed path. The two preservation trailers satisfy the permitted waiting-reader exception. The test trim trailer cites F2's revised choice and names the unchanged regression/refusal protection. No added test-file justification or deletion-ledger waiver is needed.

```text
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/child-transcript.jsonl implementation/report.md F3 preservation: restore unchanged recording; current checker cannot validate the trimmed bytes, and the original is reported with its waiting reader under brief criterion 5
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/trace-receipt.json implementation/report.md F3 preservation: restore the original transcript hash with the unchanged recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts implementation/report.md trim verdict: nested-copy cascade case deleted, deterministic CRLF parity reproduction and refusal cases kept
```

### Second re-check phase result

`akrogon phase shared-workflow-trim-area merge --slot B --verdict ready` exited 0 and printed `moved merge`. Merge execution belongs to the command.
