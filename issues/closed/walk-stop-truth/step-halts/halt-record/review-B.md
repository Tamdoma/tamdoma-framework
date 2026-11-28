# Slot B review of halt-record

Base `6f9bc0712d15292f87b78b2014af7df16f345afa`. Reviewed head `1b30c07b0624bdd6592d891ab35486e967b8ce08`. Verdict **fix**.

## Fixes

- **F1. Verify drops post-handoff halts raised by shared readers (criterion 1, design Q1.1).** The verify CLI reads the handoff, then calls `readSatelliteConfig` in `rerunComparison` (`.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:165`). The config reader throws an ordinary `Error` with `HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH` when it encounters an outdated or invalid network config (`.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:398`). The wrapper writes FAILED only for `GateHalt` at verify line 843. The same gap covers the gate's calls to `readSitemap` (lines 412 and 969), where a missing or invalid sitemap throws `SiteCaptureHalt`. The real CLI probe with a valid handoff and mismatched network config printed the halt and exited 1, leaving no log. Prep logged the same code. Completion has no halt fact to report from verify. The verify subroutine's process step 6 promises a log on every post-handoff halt. Exercise at least one shared-reader halt at the verify CLI or fixture boundary.
- **F2. A NO_LOG completion can omit its recheck command (criterion 5).** In `.claude/hooks/posttool/skill-completion.ts:292`, a dispatched skill returning without its declared log records NO_LOG and immediately finalizes. The NO_LOG notice at line 313 carries only the evidence and paths. The revised recheck hint at line 640 lives in `recordUnattributedFailureProblem`, which that branch never calls. `recordSkippedUnknowns` at line 711 only offers recovery for configured blocking verification gates. A normal no-log dispatch without such a gate therefore gives the operator no recheck command. The current dispatch-outcome test checks the stored prefix and skips progression without checking the recovery command. Verify the executable recheck command on that no-gate completion path.
- **F3. Prep can fail at log cleanup before it reaches the domain halt (criterion 2, design Q1.1).** `initializePrepLog` calls `rmSync` unconditionally on a declared log path at `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts:886`, before the `try` at line 438. In the CLI probe, the same prep handoff with an unwritable destination occupied by a directory exited 1 with `EISDIR`; the normal destination produced the expected `SATELLITE_CONFIG_SCHEMA_MISMATCH` halt. Run the prep unwritable-path case required by the proof mapping alongside the gate case. The only current unwritable-path fixture exercises verify, and the report supplies no deliberate break that makes it fail with the new writer in place.

## Verification

- Accepted the green leaf receipt for the reviewed head. Verify pass `c89858c3-0d81-44e3-8feb-1524817310a5` exited 0 and covers `implementation/check-cheap-1795564691122-1778124.log`.
- Read the post-implementation logs for the combined halt, prep halt, design order, fact parser, completion and replays, plus the dead-session and old-prefix mutation logs. The extra prep-halt filter runs the T2 case omitted from the plan's gate filter. It preserves all three gate cases and the plan records a red for that same prep test. The grouped isolated hooks proof runs the reader files. The kept readers log reports 106 passes.
- Ran the two changed cases omitted from the green report on this head. `check review-b-verify-unit: 0 implementation/check-review-b-verify-unit-1795564796916-1817518.log` has 27 passes. `check review-b-prep-retry: 0 implementation/check-review-b-prep-retry-1795564797537-1817507.log` passes the stale-DONE rerun fixture.
- `check review-b-post-handoff-log: 0 implementation/check-review-b-post-handoff-log-1795564855273-1821208.log` is a diagnostic capture of the three CLI calls above. The wrapper recorded each exit so all three calls could run.
- Read the rendered-review prep and verify subroutines, skill routes, invoke contract and generated log facts contract. The verify log promise is covered by F1. No AREA or reference-index page changed. No paid stage ran.

## Test-Change trailers

Reviewed the configured base-to-head range using the installed `test-files.ts` path rule. The range from current `origin/main` has the same three leaf commits. All 14 changed test paths have a trailer. `1b30c07b06` changes no test path.

| Commit | Trailer path | Judgment against source |
|---|---|---|
| `ff5ce3ec40` | `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | Criteria 1, 3 and 4 and design Q2 justify replacing the old merge order assertions and checking FAILED halt logs. |
| `ff5ce3ec40` | `.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` | Design Q2 and plan D11 change the helper contract to collect, retaining the site, page and photo details and the unrouteable-review refusal. |
| `ff5ce3ec40` | `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` | New criterion 4 case. Existing assertions stay. |
| `ff5ce3ec40` | `.claude/hooks/tests/log-facts.test.ts` | New tests for design Q1.1 and plan D1. |
| `ff5ce3ec40` | `.claude/hooks/tests/dispatch-outcome.test.ts` | Criteria 1 and 5 justify the new halt fact case and replacement of the old no-log prefix expectation. |
| `ff5ce3ec40` | `.claude/hooks/tests/posttool-skill.test.ts` | Design Q1.3 explicitly renames the emitted code. |
| `ff5ce3ec40` | `.claude/hooks/tests/phase-advance-replays.test.ts` | Design Q1.3 and plan D12 justify both prefix tests. The existing bound replay cases remain and the new unbound cases exercise the prefix condition. |
| `ff5ce3ec40` | `.claude/hooks/tests/stop-excluded-worker.test.ts` | Criterion 5 requires stop attestation to recognize the new evidence; the dead-session assertion remains. |
| `ff5ce3ec40` | `.claude/hooks/tests/subagent-stop-handler.test.ts` | Criterion 5 replaces the produced evidence prefix and preserves the non-success assertion. |
| `ff5ce3ec40` | `.claude/hooks/tests/unit-outcome-consumers.test.ts` | Criterion 5 replaces the produced evidence prefix and preserves unresolved units. |
| `ff5ce3ec40` | `.claude/hooks/tests/lost-receipt-replay.test.ts` | Criterion 5 replaces the produced prefix and preserves the blocked and recovered replay checks. |
| `ff5ce3ec40` | `.claude/hooks/tests/residue-gate-runner.test.ts` | Plan D7 renames the gate-skip reason alongside the record. |
| `ff5ce3ec40` | `.claude/hooks/tests/phase-close-obligations.test.ts` | Criterion 5 requires the same close behavior for the new evidence prefix. |
| `ff5ce3ec40` | `.claude/hooks/tests/close-attempt-records.test.ts` | Criterion 5 justifies the paired seed and preserved-evidence expectation. TTL pruning assertions remain. |
| `60bb78220f` | `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | The photo CLI does not expose `--site`. The fixture still checks the photo site, entry and literal `--placements` command fragment. Criterion 1 replaces absence on prep retry with FAILED+halt. Design Q2 and the pair merge's existing single recipient rule justify checking the picked member only. |

## check.repair (2026-11-25)

Both initial reviews cover `1b30c07b0624bdd6592d891ab35486e967b8ce08`. A-F1 and B-F1 are the same verify exit-path defect. The diagnostic log in the review above preserves before evidence for B-F1 and B-F3. B-F2 is traced through the early return and the current dispatch-outcome assertion above. All three need a product change and a regression proof. The existing fixtures and in-process completion tests can run those proofs. Recorded the missing shared-reader and NO_LOG proof steps in the plan notes.

### Handed to A

- **F1 (A and B), criterion 1.** Fix verify's post-handoff recording for halts raised by shared readers. Add a verify CLI or fixture assertion that the actual shared-reader halt writes a completion-readable FAILED log with its code and message. Current halt-log fixtures exercise `GateHalt`; the diagnostic captures the current missing log for `SATELLITE_CONFIG_SCHEMA_MISMATCH`, and A traced the same defect for `SNAPSHOT_INVALID` and `LEDGER_SCHEMA_INVALID`.
- **F2 (B), criterion 5.** Put the executable recheck command on the ordinary dispatched `NO_LOG` completion path. Extend the completion proof to assert the command for a dispatch with no blocking verification gate. The current test proves the stored prefix and lack of progression.
- **F3 (B), criterion 2.** Preserve the original prep halt when the declared log destination prevents stale-log cleanup or writing. Add the prep unwritable-path case already named in T4, preserving the stale-DONE rerun proof, and record the gate protection's deliberate-break evidence. The current unwritable-path test covers verify alone. The diagnostic records prep's `EISDIR` before the original halt.

## check.review round 1 (2026-11-25)

Verdict **fix**. Prior base/head `6f9bc0712d15292f87b78b2014af7df16f345afa` / `1b30c07b0624bdd6592d891ab35486e967b8ce08`. Rebased base/head `32ce6d03d3e19726e3c4ad1733a4389f4db22cb8` / `19e9efa0e8fc3fc942233ce4fc2b44dd89e6f862`. B ran the range-diff. It maps all three prior leaf commits unchanged and adds `53edea11ff`, `ffb831f66f`, `b7c3f4febf`, and `19e9efa0e8`. The overlapping replay path retains both evidence prefixes.

- **F1 confirmed.** The shared-reader fixture fails without the verify fix in `check-repro-shared-reader-red-1795566058748-2332571.log` and passes on the repaired head. The CLI now records the shared halt via its canonical message shape.
- **F2 confirmed.** `check-dispatch-outcome-1795566124151-2339662.log` records the new no-gate hint assertion red before repair. `check-fix-proof-no-log-1795566723459-2735922.log` records 22 passes with the executable command now present in the dispatch's triage problem.
- **F3 directory case confirmed.** `check-repro-unwritable-red-1795566078654-2337386.log` shows the cleanup masking the halt and `check-fix-proof-unwritable-1795566723222-2735726.log` shows the original prep halt. The normal writable stale-DONE rerun also passes in `check-regression-clears-done-1795566186106-2360067.log`. See F4 for the related permission case.

### Fixes

- **F4. Prep can run and halt while leaving a readable prior DONE log as its outcome (criterion 1 and design Q1.1).** The new catch around `rmSync` in `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts:891` allows a rerun to proceed even if it cannot invalidate the old result. A realistic source is an operator reusing the same prep handoff after its log directory and prior DONE file become read-only to the runner. This is the same handoff reuse already covered by the stale-DONE fixture, with permissions preventing unlink and overwrite. The repair's test covers a directory at the destination, which leaves no readable success record. With a readable DONE file, the rerun reaches a real post-handoff halt, the prep catch also suppresses the FAILED write error, and completion's normal log read at `.claude/hooks/posttool/skill-completion.ts:332` takes the earlier DONE as evidence. The probe ran the actual prep CLI and recordless completion in a temp repo root. Prep exited 1 with `HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH` and completion returned `passed` from the retained log. Preserve the original halt while preventing a prior success from passing completion in this case. `check review-b-stale-completion-sandbox: 0 implementation/check-review-b-stale-completion-sandbox-1795567029804-2809010.log` is a diagnostic capture of both results.
- **F5. Criterion 2 gate write-failure proof is still missing its deliberate break.** F3's handoff asked for this evidence. The original gate unwritable fixture also passed before any halt-log writer existed. The current gate case is green, but there is no recorded run showing it detects loss of the writer's error protection. Keep the prep red/green evidence and capture the missing gate proof on the corresponding verify path.

### Verification

- Current fixture rerun `check review-b-repair-fixtures: 0 implementation/check-review-b-repair-fixtures-1795566966337-2800437.log` passes all five halt-record cases, both design-order cases and the prep halt case. The green configured leaf receipt `d2604243-90df-4e25-9128-6fbba1b9308f` is on `b7c3f4febf` and matches the handed-off tree `61867ebdcfb67d609b7043da6f0414569982fad7`. The citation-only commit has the same tree.
- The two new `Test-Change:` citations in `19e9efa0e8` cover the fixture additions and the strengthened completion test. Their sources match brief criteria 1, 2 and 5. The repair diff changes no documented phases, and the prep subroutine's claim that a post-handoff halt produces FAILED still applies to F4.

## check.repair round 2 (2026-11-25)

Reviewed head `19e9efa0e8fc3fc942233ce4fc2b44dd89e6f862`.

- **F5 resolved.** Criterion 2 and design Q1.1 require the original halt to survive a failed log write. With the existing runner and gate fixture, B temporarily changed the verify write catch to rethrow the write error. The planned `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only halt-record:` command failed only the gate unwritable-path case, which saw `ENOENT` from the attempted mkdir in place of `SITE_REVIEW_MISSING`. `check repair-b-gate-write-break: 1 implementation/check-repair-b-gate-write-break-1795567135461-2827700.log`. Restoring the catch and running the same command passed all five cases. `check repair-b-gate-write-restored: 0 implementation/check-repair-b-gate-write-restored-1795567136674-2827622.log`. The original test and command stay intact. This repair adds evidence only.
- **F4 routing.** The previous repair's directory case had no readable prior result, and the stale-DONE fixture permits both unlink and overwrite. Tracing the prep cleanup and halt write into completion's existing-log lookup confirms neither unchanged fixture catches the false pass when both operations fail. The prior diagnostic on this head shows the CLI halt followed by a passed completion. The plan now names the combined proof.

### Handed to A

- **F4.** Fix the read-only prep rerun with a readable prior DONE log, and add the regression proof that the halt survives and completion refuses to reuse the old success. Product behavior and its acceptance proof both need changes. Preserve the already green directory-path and writable stale-DONE cases.

## check.review round 2 (2026-11-25)

Verdict **fix**. Base `32ce6d03d3e19726e3c4ad1733a4389f4db22cb8`. Reviewed `19e9efa0e8fc3fc942233ce4fc2b44dd89e6f862..6f2921cd21cd5e8ff47e864de2381582bc845386`. The repair did not rebase.

- The live-dispatch freshness test and fresh-log control pass in `implementation/check-fix2-proof-stale-completion-1795567676446-2945012.log` (24 passes). The read-only prep fixture preserves the halt in `implementation/check-fix2-proof-readonly-prep-1795567677048-2945117.log`. The writable rerun and consumer checks pass in `implementation/check-fix2-proof-consumers-1795567715491-2945624.log`. F5 remains resolved.
- Green configured leaf receipt `59ee5772-b112-471b-a43c-78ca9a86dada` matches the handed-off tree `6bd5b880b6f6c5864fd551366a20c81cdfcd3d8f`. Both changed test paths are cited in `6f2921cd21` against criteria 1–2. The prep and invoke contracts still describe the same success and halt outcomes.

### Fixes

- **F4 remains open for completion without a live dispatch record (criterion 1 and design Q1.1).** The fix at `.claude/hooks/posttool/skill-completion.ts:286` checks age only when `dispatch !== null`, although line 216 already resolves the start time from the live dispatch or retained context. The real Skill PostToolUse handler at `.claude/hooks/posttool/posttool-skill.ts:359` can call completion without a dispatch. Deferred progression at `.claude/hooks/scripts/effort-evidence-reconcile.ts:257` passes the original `opened_at` to completion even when the dispatch record has disappeared. Admission even allows a retry over an earlier DONE log when that attempt was blocked (`.claude/hooks/pretool/pretool-skill.ts:403`). The read-only rerun can therefore preserve the original halt at the CLI and still show success to the operator. On this head, the original probe with a ten-second-old, read-only DONE log returned exit 1 and `HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH` from prep. The actual PostToolUse hook returned a passed notice, and the completion entry point returned `passed` even when given the retained start time explicitly. Record and prove the outcome for the supported callers without a live dispatch record. `check review-b-recordless-stale-prep: 0 implementation/check-review-b-recordless-stale-prep-1795568177527-3173156.log` captures those verdicts. Its exit 0 is the diagnostic wrapper's status.

## check.repair round 3 (2026-11-25)

Reviewed head `6f2921cd21cd5e8ff47e864de2381582bc845386`. F4 is the only open finding.

The previous repair tested freshness with a live dispatch. I traced the other completion calls in PostToolUse, the PreToolUse pending drain, and effort reconciliation. They share `completeDispatchResult`. Deferred progression passes the original `opened_at` explicitly, pending drains can carry a retained gate identity, and direct PostToolUse can construct a gate selector using the current time. That fabricated selector is recovery metadata and cannot establish when the run began.

I checked the existing completion, notice, gate recovery, and prep fixtures. The live-dispatch freshness test cannot catch the missing-record case. The read-only prep fixture checks the CLI halt only. The existing recordless cases cover residue notices or gate recovery with fresh logs. None asserts that a stale success is rejected on the failing path. The kept before-run `implementation/check-review-b-recordless-stale-prep-1795568177527-3173156.log` shows both false passes on this head.

### Handed to A

- **F4.** Reject the retained DONE log on the completion paths proven in the diagnostic and add a regression proof at the existing completion or hook boundary. Cover completion with a retained start time and completion without a live dispatch in PostToolUse. Preserve acceptance for fresh logs and the original prep halt for an unwritable destination. This repeat needs product changes and an acceptance test that the current suite lacks.

## check.review round 3 (2026-11-25)

Verdict **fix**. Base `32ce6d03d3e19726e3c4ad1733a4389f4db22cb8`. Reviewed `6f2921cd21cd5e8ff47e864de2381582bc845386..5c2e9a2aacf649085a0bfdb974d094fcf83e2066`. A did not rebase in this pass.

- **F4 verdict cases confirmed.** The clean stale DONE case now blocks with and without retained admission time. The fresh-log control and deferred-context test pass in `implementation/check-fix3-proof-staleness-1795569178335-4175462.log`. The read-only prep fixture preserves its halt in `implementation/check-fix3-proof-prep-fixture-1795569657045-117201.log`. F5 remains resolved.
- Configured green leaf receipt `6a75c070-92f8-4f2a-9732-abd1e4a5b204` matches tree `a5100bbe062b1276a0d2a5f8bcc127197008c1f1`. Both changed test files have `Test-Change:` citations in `5c2e9a2aac`. The invocation contract, log-facts contract, and manifest sync docs describe the consumer effects below.

### Fixes

- **F6. The freshness check runs after completion has used a stale log as current evidence (criterion 1 and design Q1.1).** Before this repair, a live dispatch's old log became null before evaluation. The new guard at `.claude/hooks/posttool/skill-completion.ts:410` runs after `evaluateAttempt` at line 292 and after log failure classification at lines 338–352. Two concrete effects follow.
  - When retrying a manifest-bearing `write-batch` with a retained DONE log and its page artifact, the completion verdict is `blocked NO_LOG` but the old unit result is written as current and complete. The real `unfinishedUnits` consumer then omits it from the next dispatch. That retry can be admitted when the earlier DONE handoff was blocked (`.claude/hooks/pretool/pretool-skill.ts:403`). `check review-b-stale-batch-unit: 0 implementation/check-review-b-stale-batch-unit-1795569892697-500078.log` captured the contradictory verdict and durable unit state.
  - Prep can retry over a prior FAILED log. When its destination is read-only, prep preserves the original halt on stderr, but completion reads the old halt first and lets it win over the current terminal signal. The live-dispatch diagnostic ran real prep and reported `SATELLITE_CONFIG_SCHEMA_MISMATCH` from the script and `SITEMAP_PAGE_MISSING` from completion. `check review-b-stale-prep-halt: 0 implementation/check-review-b-stale-prep-halt-1795570321695-509751.log`.
  
  Establish whether a log belongs to the attempt before it supplies a unit disposition, gate evidence, or the run's halt code. The regression proof must observe both the next batch's unit selection and the current halt when it is present in the handback. The diagnostic exit codes are capture statuses.

## check.repair round 4 (2026-11-25)

Reviewed head `5c2e9a2aacf649085a0bfdb974d094fcf83e2066`. F6 is the only open finding.

The previous repair guarded the final verdict after completion had already consumed the log. Tracing `logPath` through the evaluator found that unit outcomes, fact parsing, and leftover triage all consume it before the freshness check. Verification gate selection uses those failure facts before the same check. The two kept diagnostics in the round 3 review show the concrete harms at the batch selection and completion notice boundaries.

The existing completion tests exercise a stale clean verdict, a current FAILED fact, and a terminal halt in separate cases. The batch test for an absent log proves units stay unresolved, but it never passes a retained log. These tests pass with F6 present. The plan now names both missing observations.

### Handed to A

- **F6.** Establish attempt ownership before the log reaches completion's evidence consumers. Prove that the next batch still selects an unfinished unit when the only DONE evidence belongs to a prior attempt, and that the current terminal halt wins when the retained FAILED log names a different halt. Keep the fresh log and recordless F4 behavior covered. This finding requires a product fix and new acceptance coverage together.

## check.review round 4 (2026-11-25)

Verdict **fix**. Base `32ce6d03d3e19726e3c4ad1733a4389f4db22cb8`. Reviewed `5c2e9a2aacf649085a0bfdb974d094fcf83e2066..3acdd1551b73ee0cb3bf05b3b18885d2c1544e14`. A did not rebase in this pass.

- **F6 confirmed.** The freshness filter now runs before unit outcome evaluation and log fact parsing. The new batch test checks unresolved records and the next batch selection. The new halt test checks both stored evidence and the notice against the current handback. Both pass in `implementation/check-fix4-proof-attempt-ownership-1795570899391-995814.log` (33 tests). Prior before-runs are cited in the round 3 review. The read-only prep fixture passes and the consumer run records 301 passing tests plus typecheck. F4 and F5 remain resolved.
- Configured green leaf receipt `dd8d0a15-259b-4f73-86d2-3d30ec78a1f4` matches the reviewed tree `dde3f8b56b179587442a76cd9e899e3de4cc9470`. The four changed test paths have citations in `3acdd1551b`. The two fixture setup changes retain the existing foreground and deferred notice assertions. Reviewed the unchanged invoke and log-facts contracts for the affected completion path.

### Fixes

- **F7. A current halt on a run with no log drops its NO_LOG record and recovery command (criterion 5, design Q1.3).** The new condition at `.claude/hooks/posttool/skill-completion.ts:310` skips the missing-log branch whenever the current handback has a HALT. The normal failure path at lines 419–435 then stores only the terminal text. This is reachable when rendered-review prep halts after reading its handoff and cannot create its declared log, including an unwritable directory with no prior log. The real prep CLI in the probe exited 1 with `SATELLITE_CONFIG_SCHEMA_MISMATCH`, confirmed the declared file was absent, and handed its current halt to completion. The notice correctly returned HALT. The dispatch stored only `HALT: ...` and its triage omitted the executable recheck command. On this record, `recheck-completion.ts:230` and `advance-phase.ts:615` no longer recognize the missing-log condition. Preserve the current HALT notice while keeping the required NO_LOG record and recheck hint. `check review-b-halt-without-log: 1 implementation/check-review-b-halt-without-log-1795571137408-1344163.log` is red on the stored prefix.

## check.repair round 5 (2026-11-25)

Reviewed head `3acdd1551b73ee0cb3bf05b3b18885d2c1544e14`. F7 is the only open finding.

Round 4 let a terminal halt bypass the same branch that stores the missing-log evidence and adds the recheck command. The current missing-log test has no terminal halt. The F6 test checks the current halt against a stale file without asserting the NO_LOG prefix or recovery hint. The replay test seeds NO_LOG and asserts that the replay prints HALT, so it can pass even if the completer overwrites the record. The existing diagnostic `implementation/check-review-b-halt-without-log-1795571137408-1344163.log` is red on the actual missing-file branch.

### Handed to A

- **F7.** Keep both facts for a returned dispatch whose declared log is absent and whose handback contains the current halt: a HALT notice showing that code, and a NO_LOG failure record with the executable recheck hint. Keep F6's stale-log filtering and current-halt assertions. Existing dispatch-outcome tests can host the paired assertion, but no unchanged case proves both facts, so the product change and its acceptance proof go together.

## check.review round 5 (2026-11-25)

Verdict **ready**. Base `32ce6d03d3e19726e3c4ad1733a4389f4db22cb8`. Reviewed `3acdd1551b73ee0cb3bf05b3b18885d2c1544e14..b5f5d1e626bd18532a0bb81fb02c6d82ff6ab175`. This repair did not rebase.

- **F7 confirmed.** The missing or filtered-log branch writes the NO_LOG failure evidence and dispatch-failure recovery command before selecting the notice. A current terminal halt supplies the HALT notice. The preceding context-delivery and explicit skill-failure outcomes keep their precedence. The CLI probe `review-b-halt-without-log` failed on the previous head. On the repaired tree, `implementation/check-fix5-proof-halt-no-log-1795571718654-1537513.log` reports 28 tests and zero failures, including the test asserting the three outcomes together.
- **F6 remains resolved.** Log ownership is checked before evidence consumers. The stale-halt test keeps the current code in the notice, excludes the prior halt from the record, and now asserts the NO_LOG prefix required by criterion 5. The `Test-Change:` citation in `b5f5d1e626` covers the new and corrected assertions against criterion 5 and design Q1.3. F4 and F5 remain resolved.
- The consumer run `implementation/check-fix5-proof-consumers-1795571829367-1755689.log` reports 307 tests and zero failures plus a green hooks typecheck. Configured green leaf receipt `0f2399ee-7e49-40b0-9176-ad154a92baa0` matches reviewed tree `300c817b0cb77fcdc722d2c4ac4873bf0fdc1f0a`. The invoke contract's completion notice behavior is preserved.

## check.repair from red merge (2026-11-25)

Merge exit `red`, run `576cf673-cc92-4332-9739-ffac4a492e55`, recorded top `342d535cc5b8e533c6a2ee39f8dd90ecb69d874d`. The state carried no refusal or base verdict. The run receipt gives base `d5231e375c884c7b6979ba8f2273e7b5b32ac6fb`, which holds green merge receipt `b158ec9f-6b4b-45aa-bb34-d4050adc94c3`. The rejected command was `bun run framework:verify` (exit 1), kept in `implementation/check-verify-1795572626141-2458647.log`.

Two leaf-caused failures reproduced on the rejected top in `check repair-b-merge-narrow-red: 1 implementation/check-repair-b-merge-narrow-red-1795572741721-2916502.log`. The reproductions were the two photo test files under `bun test --isolate`, the named page-content case under `run-fixtures.ts --only`, and `bun test --isolate ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts`. The full merge suite remains with land.

- **F8, corrected photo proofs in `b5f05d351`.** The six old unit tests expected `mergeReviewFindings` to throw at the first repair class. The page-content fixture omitted variety findings because that early throw never reached the variety evidence gate. Brief criterion 3 and design Q2 collect all repair classes and preserve fail-fast evidence validation. The corrected tests read the collected findings while retaining the per-site photo lines, route, and no-envelope assertions. Existing staging supplies valid variety findings so the page-content case reaches the intended halt. With the same unit files and the same two no-envelope cases, dropping the collected findings made all six corrected unit tests and the page-content fixture fail (`check repair-b-merge-photo-break: 1 implementation/check-repair-b-merge-photo-break-1795572825735-3129388.log`). Restoring the product passed 43 unit tests and both fixtures (`check repair-b-merge-photo-green: 0 implementation/check-repair-b-merge-photo-green-1795572826652-3129363.log`).
- **F9, repaired recordless gate recovery in `880da6e23`.** The early NO_LOG branch also intercepted handoffs that retain an independent gate-attempt selector. The pending drain discarded the recovery entry when it received NO_LOG instead of GATE_UNRUN, and direct replay recreated unknowns after matching gates had already run. The repair lets those callers consume gate results by their retained selector. The unproven file stays excluded from log facts, unit outcomes, and completion. Both unchanged tests passed, along with the dispatch, posttool and unit-outcome tests (`check repair-b-recordless-gates: 0 implementation/check-repair-b-recordless-gates-1795572969496-3428837.log`, 89 tests). No test changed for this product repair.

On committed head `880da6e2331fb8b2ff81912cec406ff50b41a10b`, the affected leaf proofs passed in `check repair-b-merge-leaf-proofs: 0 implementation/check-repair-b-merge-leaf-proofs-1795573092052-3473680.log`. This includes the corrected photo proofs, planned prep and verify cases, and 382 hook tests including both rejected gate recovery cases. Configured leaf verification is green in receipt `6c427129-9d0e-4ddd-8b75-925788f99920`. Both causes from the rejected merge are addressed. No main failure remains from that run.
