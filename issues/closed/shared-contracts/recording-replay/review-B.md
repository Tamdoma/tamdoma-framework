# Review B: recording-replay

Date: 2026-10-16
Phase: check.review (initial, blind)
Base: 9bc74b0bb8e33d2d371a2f15feef4e76578563c5
Reviewed head: 1f27fe68ca61e51a8df19dc7f04d1cfc87f629f2
Verdict: fix

## Findings

### F1 — Fix: pending captures replace the selected replay case

Source: the criterion-5 shipped capture command writes a second case.json under p2-r2-bucket-create/.capture-2026-10-16T11-23-24-381Z/. That real live-run artifact is committed in the reviewed head. recording-replay.ts:81 recursively loads it alongside the original, then :99 builds a name-keyed Map in which the pending capture replaces the canonical case.

Consequence today: replayRecording with case p2-r2-bucket-create returns the lr2 capture stdout instead of the original c1 recording, despite no --replace having occurred. Argv-only selection also sees two candidates for this previously unique command. The criterion-1 enumeration counts 50 instead of 49. This violates exact replay (criterion 2), the explicit-replace contract (criterion 5), and fails the planned test:recording-replay command.

Evidence: check review-B-current-replay: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/shared-contracts/recording-replay/implementation/check-review-B-current-replay-1792150671522-171868.log
Command: akrogon run-check --name review-B-current-replay -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && bun run test:recording-replay'
Result: 13 pass, 2 fail. Expected 49 / received 50, and expected probe-20261016-c1-std-uploads / received probe-20261016-lr2-std-uploads.

Repair at the discovery boundary so only canonical declared cases participate in replay. Preserve the pending capture and original bytes. The criterion-1 test's discovery must likewise distinguish pending captures from the 49 canonical cases without changing the expected count or streams. The report's 15-pass run predates the live artifact, so it is not proof of the current tree. The cheap verify receipt does not run this suite. Rerun the planned suite after the repair.

### F2 — Fix: the capture command is imported by a test and the CI path

Source: recording-capture.test.ts:5 directly imports runCapture from ./recording-capture. package.json:50 includes that test in test:recording-replay, and :170 invokes that script from framework:verify:core.

Consequence today: ordinary tests and the normal verification path load the operator capture entry module. This directly violates brief criterion 6 and capture plan 3a's locked exclusion, and contradicts each recordings README's "Never imported by tests or CI" claim. The module's main guard prevents live execution during import, but does not satisfy the explicitly required import isolation.

Evidence: check review-B-copy-isolation-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/shared-contracts/recording-replay/implementation/check-review-B-copy-isolation-proof-1792150717373-174235.log
Trace: test import at line 5 -> test:recording-replay -> framework:verify:core.

Keep the command out of test imports while retaining refusal/list proofs at an appropriate boundary. The plan's own direct-import test seam conflicts with the brief here, so repair must honor the locked criterion rather than treat the plan as permission to weaken it.

## Verification and scope

- Read brief, design, full plan, implementation report, readiness grant and skill references. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read.
- Reviewed all changed behavior, package wiring, declarations, copied case shape, replay/capture code and tests. Opened docs/reference-index.md, .claude/skills/AREA.md and the new recordings READMEs. No AREA.md changes or deletions occur in the diff. Existing production runners are unchanged.
- Byte comparison of every file of all 49 original source cases against the chart source passed in review-B-copy-isolation-proof above. Added declarations, README and pending captures were correctly excluded from this source-file comparison.
- Read back the implementation's kept test, cheap-check, live-run and rediff logs using akrogon log. The earlier test run had 15 passes, before the live capture added a new replay input. Current run is red for a cause in this leaf's diff, so no unrelated-failure retry applies.
- Existing green akrogon verify receipt covers framework:verify:cheap on the reviewed head. No full check rerun was necessary to establish these defects, and no merge_checks were run.
- Existing tests currently pass whoami exit 1, locked-delete exit 0, recorded file output/override, missing argv, stale pin, production-path scan, and capture refusal/list cases.
- Live evidence: capture-live log 1792149806691-122059 records creation, deletion and authenticated absence for probe-20261016-lr2-std-uploads under identity recording-replay-leaf. capture-rediff log 1792149997881-130100 records MATCH for exit code/stdout/stderr after normalization repair. Both were read back. No new live operation was performed. The readiness grant's one run and one fixed-failure rerun are already consumed according to the implementation report.
- The initial review-B-copy-and-isolation log is empty because the runner did not forward heredoc stdin. It is not evidence. review-B-copy-isolation-proof reran the actual script via python3 -c and is the cited result.
- No code or tests changed, and no commits were made in review.

## Test-Change trailers

Target is the configured main base above. Read the path rule in akrogon src/test-files.ts.

- 149994dd21aa4b929cac84b3481fcac0f45e92fb: Test-Change: .claude/skills/_shared/scripts/recording-replay.test.ts, recording-capture.test.ts, recording-import-check.test.ts — new planned tests for recording-replay. These are new tests, so no old expectation needs a source justification.
- c4ca6a44751227afd6d1efa431b4740b1374a6db: Test-Change: .claude/skills/_shared/scripts/recording-replay.test.ts criterion 1: the two worker pins share one data/recordings root, so the walk must filter case pin_file by the pin basename before asserting; observed failure Expected wrangler-version.txt Received wrangler-emdash-version.txt. Accepted: brief criterion 1 and the actual standard/emdash sibling layout require distinguishing the two pins. The change preserves version and exact pin assertions plus the 49-case count. F1 is a separate later capture-discovery defect.
- No other Test-Change trailers occur in the reviewed range.

## Operator actions

None.

## check.repair — 2026-10-16

Start head: 1f27fe68ca61e51a8df19dc7f04d1cfc87f629f2.
Repair head: 3b56631363a78c93a73483aeaa80ac1fd230cbc1.
Read both initial reviews. Their F1 and F2 identify the same two defects.

F1 product repair: replay discovery now excludes hidden path segments, so pending .capture-* case files cannot become replay candidates or declarations. Original recordings and the pending live capture are untouched. The new regression exercises argv-only replay against the actual committed live-capture artifact and compares it with named replay and original stdout.

- Reproduction commit: 6cff09bfd21cbb7a55182a8815ea1fc6c0e4f6cf, with Test-Change source F1 and the committed live artifact.
- Fix commit: 3b56631363a78c93a73483aeaa80ac1fd230cbc1.
- Before: check repair-B-F1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/shared-contracts/recording-replay/implementation/check-repair-B-F1-red-1792151331214-204507.log. Command: bun test ./.claude/skills/_shared/scripts/recording-replay.test.ts after locked setup. The new regression fails with duplicate p2-r2-bucket-create ambiguity, and the pre-existing exact-stream test fails with lr2 rather than c1 output.
- After: check repair-B-F1-after: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/shared-contracts/recording-replay/implementation/check-repair-B-F1-after-1792151338019-204966.log. Command: bun run test:recording-replay after locked setup. New regression and the pre-existing planned exact-stream proof both pass. Entire suite: 15 pass, 1 fail. Remaining failure is solely the criterion-1 test's independent enumeration of 50 instead of 49, handed to A below. No cases were skipped or filtered.
- check repair-B-import-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/shared-contracts/recording-replay/implementation/check-repair-B-import-proof-1792151363216-207292.log. Planned recording-import-check.test.ts: 3 pass.
- akrogon verify on committed repair head: verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/shared-contracts/recording-replay/implementation/check-cheap-1792151373317-205323.log; verify leaf 3b56631363a78c93a73483aeaa80ac1fd230cbc1: green. This is the configured cheap check, not a claim that the leaf suite is all green.

All cited proof logs were read back through akrogon log. The repair's planned exact-stream proof was written by A and passes unchanged. Existing missing/stale-pin, file-output, capture refusal/list and import-check proofs were rerun as part of the full suite. No live code or runtime input to the capture command changed: its replay import is type-only, so existing criterion-5 live evidence is retained. No live action, credential read or grant consumption occurred. No merge_checks ran.

This is the first repair round. Searching the shared replay/capture scripts found one product case discovery loop, now fixed for both case.json and cases.json; the test's independent loop is listed below. The capture command's declarations walk has no pending case.json selection and is unchanged. No additional reusable Nit is held by B.

### Handed to A

- F1 proof remainder: correct criterion-1's independent case enumeration in recording-replay.test.ts to count canonical cases rather than pending captures, preserving 49, pin equality and version assertions. Exception: correction of a planned test expectation/input set belongs to A. Source: criterion 5 requires pending captures beside existing cases, while criterion 1 concerns the 49 copied cases. Existing runner: bun test ./.claude/skills/_shared/scripts/recording-replay.test.ts.
- F2: correct recording-capture.test.ts's planned proof boundary from imported runCapture promise rejection/results to CLI exit status and streams, keeping refusal/list outcomes. Exception: correcting the planned test contract and expectations belongs to A. Source: locked criterion 6 forbids test imports of the command. Use the existing Bun subprocess runner against recording-capture.ts and fixture declarations, with no live action. Do not weaken criterion 6 or discard the current refusal/list cases.

Operator actions: none. The suite remains red until A completes these test corrections; route to check.fix, not merge.

## check.review re-check — 2026-10-16

Verdict: ready.
Base: 9bc74b0bb8e33d2d371a2f15feef4e76578563c5.
Prior reviewed head: 1f27fe68ca61e51a8df19dc7f04d1cfc87f629f2.
Reviewed repair head: eca46b05d1841b270a81d3ff41db8847a211aba6.

Reviewed only the repair diff from the prior reviewed head, including B's reproduction/product commits and A's test-boundary correction. The report records the same base, with no branch refresh or rebase, so no range-diff is required. No merge rejection preceded this pass.

- F1 resolved: the helper excludes hidden path segments, and criterion-1's independent enumeration now does the same. The count remains 49, with exact pin/version assertions preserved. The committed pending capture remains present. The pre-existing exact-stream assertion and new argv-only regression both pass against the canonical recording.
- F2 resolved: recording-capture.test.ts imports node:child_process rather than the capture command. It invokes the shipped CLI and checks nonzero exit plus stderr for each refusal, and zero exit plus stdout for list mode. The fixture declaration directory is supplied through --declarations. The list test now runs from its observed temporary directory with an absolute pin path, retaining the empty-directory assertion. All four prior refusal/list outcomes remain covered. No test is skipped or disabled.
- New defects: none found in the repair. The alternate declaration directory exposes the former test option through the CLI, while live mode still requires its explicit flags and validates resource prefixes before environment/binary use. Removing unused options leaves the ordinary live invocation's cwd, output, declaration resolution and mutation/cleanup sequence unchanged. Existing live proof is retained; no new account operation is needed for this review.

### Current verification evidence

- check recording-replay: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/shared-contracts/recording-replay/implementation/check-recording-replay-1792151469498-215323.log. Read back with akrogon log: bun run test:recording-replay executes all three planned files, 16 pass, 0 fail, 139 assertions. The evidence postdates the latest changes to both test files and the capture command.
- verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/shared-contracts/recording-replay/implementation/check-cheap-1792151508209-215897.log. Read back with akrogon log: configured akrogon verify checks passed on eca46b05d, including scripts typechecking. No required command or runner wiring changed in the repair.
- Earlier F1 fail-before evidence remains in the initial review and repair entry. All original cases and the live artifact are unchanged by the repair, so their earlier byte-identity and live cleanup evidence remain applicable.

No rerun was needed: current kept results cover the final repair inputs and no additional failure concern arose. No code edits, commits, live calls or merge_checks were performed during re-check. Worktree is clean.

### Repair Test-Change trailers

- 6cff09bfd21cbb7a55182a8815ea1fc6c0e4f6cf: Test-Change: .claude/skills/_shared/scripts/recording-replay.test.ts F1: the committed live capture creates a duplicate replay candidate; assert canonical argv-only and named replay agree. Accepted: regression uses the real committed capture source, with red-before/pass-after evidence.
- eca46b05d1841b270a81d3ff41db8847a211aba6: Test-Change: .claude/skills/_shared/scripts/recording-replay.test.ts review B F1-remainder: skip dot-segment entries in the criterion-1 enumeration; criterion 5 requires pending captures beside cases while criterion 1 counts the 49 canonical cases. Accepted: changes the enumerated input set without weakening the count or pin/version guarantees.
- eca46b05d1841b270a81d3ff41db8847a211aba6: Test-Change: .claude/skills/_shared/scripts/recording-capture.test.ts review B F2: proof boundary moves from imported runCapture to CLI exit status and streams; locked criterion 6 forbids test imports of the command. Accepted: directly cites the locked outcome requiring the change and retains the refusal/list assertions at the shipped boundary.

Read the unchanged recordings README describing the command. The repair restores its existing import-isolation claim; other documented behavior is unchanged. No AREA.md changed or was deleted. No reusable Nit is held by B, and no operator action remains. Both prior handoffs are closed.

## Merge — 2026-10-16

Attempt: 561fd381-57ec-4a03-9a0c-e971ffba3023.
Applied top and tested head: eca46b05d1841b270a81d3ff41db8847a211aba6.
Built on: 9bc74b0bb8e33d2d371a2f15feef4e76578563c5.
Members: none. Worktree clean. No fetch, rebase or code change was performed on this applied top.

akrogon verify --attempt 561fd381-57ec-4a03-9a0c-e971ffba3023 passed on the fresh checkout of the tested head. The configured merge_covers entry covers cheap; merge_checks.verify ran the full framework:verify command, including the recording-replay suite.

Evidence: verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/shared-contracts/recording-replay/implementation/check-verify-1792151879118-228155.log. Result: verify merge eca46b05d1841b270a81d3ff41db8847a211aba6: green. Read the kept log back through akrogon log. No advisory checks are configured.

Read the shared-contracts owner index and all three leaf briefs before completion. workers-replay and fleet-replay remain separate open leaves, so this landing is not by itself whole-owner completion. No new live fixture or grant use occurred.
