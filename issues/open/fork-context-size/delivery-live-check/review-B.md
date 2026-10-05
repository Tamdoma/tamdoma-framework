# Review B: delivery-live-check

Date: 2026-10-05
Base: f9fab127436ccd6c9fbec2f7ddbb5a8d225332d1
Reviewed head: 8b3ef1e6a92df29a9f14c946772153868da8c23a
Verdict: fix

Reviewed blind against brief criteria 1–6, plan, design, implementation report and the complete diff. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review read. No live model run is required or authorized by this leaf. No operator action is needed.

## Fixes

### F1: Effort reconciliation bypasses the delivery veto

Location: `.claude/hooks/posttool/skill-completion.ts:171–173`; `.claude/hooks/scripts/effort-evidence-reconcile.ts:145–155,236–241`.

Source and trace: a real fork can stop while its assistant transcript is still incomplete, which the existing effort-d/effort-e cases already model. When that fork also has a persisted, incomplete or ambiguous initial prompt, the new check records a delivery failure but still puts an unverified effort record into deferred_progressions. After the assistant transcript finishes, the existing effort reconciliation CLI rebuilds verified effort and calls applyDeferredProgression. That calls completeDispatch(null) with neither the original dispatch nor fork input. The delivery check is skipped and failureEvidence is null, so verification gates and completion effects run despite the original dispatch's delivery failure.

Criterion: brief 4 requires failed delivery to skip completion gates and phase progression. The implementation changes the failure evaluator but leaves the existing deferred replay able to undo its veto.

Concrete probe: reused the effort-evidence-reconcile fixture, seeded the dispatch through completeDispatch with a `<persisted-output>partial context</persisted-output>` prompt and a tool_use assistant entry, then appended the normal end_turn assistant entry and ran the real reconciliation CLI. Initial failure_evidence was `context-delivery persisted (bashOutputMaxChars below 28,000 or a host output-persistence change)`. CLI exit was 0 and reported the dispatch verified. Output contained `Deliverable verification passed (2 checks)`. step_commits changed from [] to ["inline:.spec/orchestrator/handoffs/reconcile-review-delivery.json:1791172811522"], while the original failure_evidence remained recorded. The assertion requiring unchanged step_commits failed.

Required outcome: a delivery-vetoed run must never acquire a deferred replay that can run gates or progression. Preserve deferred effort completion for a run whose delivery passed. Add the failure-plus-lagging-transcript case at the completion/reconciliation boundary. Existing tests only check the immediate veto or independently seed a deferral, so they miss the combined path.

### F2: Pinned transcript errors escape before delivery failure recording

Location: `.claude/hooks/posttool/skill-completion.ts:106`, before the delivery check at 120; `.claude/hooks/infrastructure/effort-evidence.ts:270–271`; `.claude/hooks/posttool/subagentstop-skill.ts:94–95`.

Criterion source: brief 4 expressly requires transcript/check errors to be recorded failures, including through the SubagentStop catch. This named error outcome blocks without requiring a recorded production incident. The plan also requires completion finalization after a delivery failure.

Trace: completeDispatch claims the dispatch, then recordEffortEvidence reads its transcript before the new checker. For a pinned dispatch a non-object JSONL entry such as null makes buildForkEvidence throw. SubagentStop's warning-only catch absorbs the exception before checkContextDelivery can record check-error or finalize the dispatch. The report acknowledges this but incorrectly calls all criteria verified. Existing delivery-c avoids the problem by using an unpinned worker whose effort recorder does not read the transcript.

Concrete probe: reused runEffortDispatch and writeVerifiedForkTranscript from the existing SubagentStop harness, prepended the same `null` JSONL entry used by delivery-c, wrote the success log, and invoked the real SubagentStop hook. It exited 0 with both `Evidence wait warning: null is not an object (evaluating 'entry.type')` and `Completion warning: null is not an object (evaluating 'entry.type')`. Read-back showed failure_evidence absent, completed_at absent, and the batch slot still occupied. The assertion requiring context-delivery failure evidence failed.

Required outcome: transcript errors on admitted pinned handoff workers must record a failed delivery and finalize/release normally. Cover the actual pinned slot boundary rather than only the unpinned path. This is a gap in the new criterion's integration, not a request to broadly refactor effort evidence.

## Verification

Both temporary review probes ran from TMPDIR against real transcript files and the existing sandboxed hook/CLI harnesses. Each completed with exit 1 from the failed outcome assertion. No code or committed test was edited. Temporary probe copies were deleted after recording the reproduction and output here. These are deliberate criterion probes, not unrelated red checks requiring a detached-base comparison.

The implementation report records hooks:typecheck clean, parity 17 pass, contracts:verify ok, and hooks:selftest 2113 pass / 0 fail, plus deliberate order-check break red then restored green. Accepted this existing evidence without repeating the full suite. Independently ran `bun test ./.claude/hooks/tests/context-delivery.test.ts ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/effort-evidence-reconcile.test.ts`: exit 0, 74 pass, 0 fail, 605 assertions, 20.41s. These existing checks miss F1/F2.

## Documentation and AREA paths

Opened `.claude/workflow/skill-shape-contract.md` Step 0 Library Discovery describing ordered page delivery. Its existing fingerprint/page contract remains accurate. No documented behavior changed beyond the AREA key-file entry naming the new checker.

One repository-root listing command extracted AREA.md path references and checked existence: tsconfig.hooks.json, .claude/hooks/index.ts, infrastructure/enforcement/engine.ts, infrastructure/enforcement/rules/, infrastructure/hook-state-core.ts, infrastructure/context-delivery.ts, infrastructure/paths.ts, infrastructure/path-security.ts, validation/, tests/harness/spec-sandbox-preload.ts, bunfig.toml, checksums.json, scripts/generate-checksums.ts, README.md, .claude/docs/validation.md and .claude/workflow/AREA.md all exist. No dead pointer finding.

## Test-Change trailers

Path classification inspected in `/home/ivan/Work/infra/akrogon/src/test-files.ts`. All existing changed test files have trailers. Listed verbatim from base..HEAD:

```text
Test-Change: .claude/hooks/tests/subagent-stop-completion.test.ts adds delivery-a..h (persisted veto with sub-timeout bound, missing transcript unreadable, check-error via a 'null' JSONL entry on an unpinned worker, delivery-over-killed precedence, held-stop drain failure, slot occupancy cleared on unbound failure and on the completing stop after a bound failure, untrusted-workspace suffix) plus one assertion on 2h (spawn ENOENT verbatim); no existing expectation changed
Test-Change: .claude/hooks/tests/dispatch-outcome.test.ts expects context-delivery transcript-unreadable on the fork deferral case per brief-3 criterion 5b
Test-Change: .claude/hooks/tests/effort-failures.test.ts forkEvidence(null) cases assert context-delivery transcript-unreadable alongside the kept deferral and killed assertions per brief-3 criterion 5b
Test-Change: .claude/hooks/tests/subagent-stop-completion.test.ts killed-run, veto, drain and dedup stops pass agent_transcript_path written via writeVerifiedForkTranscript; no existing expectation changed
Test-Change: .claude/hooks/tests/effort-failures.test.ts forkEvidence callers write via a new writeForkTranscript that prepends forkPromptEntry; the inline-evidence writeTranscript caller is unchanged; no existing expectation changed
Test-Change: .claude/hooks/tests/effort-evidence-reconcile.test.ts retired-rerun transcript feeding completeDispatch prepends forkPromptEntry for agent-reconcile-2; no existing expectation changed
Test-Change: .claude/skills/write-satellite-content/test/phase-close.test.ts forkTranscript prepends a paged prompt entry ahead of the assistant entry; no existing expectation changed
Test-Change: .claude/hooks/tests/subagent-stop-completion.test.ts writeForkTranscript prepends a paged prompt user entry via forkPromptEntry ahead of the assistant entries; no existing expectation changed
Test-Change: .claude/hooks/tests/session-lease-replay.test.ts writeVerifiedForkTranscript prepends a paged prompt user entry as the first transcript line; no existing expectation changed
Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts forkTranscript prepends a paged prompt user entry ahead of the assistant entry; no existing expectation changed
```

Judgment: fixture additions supply the paged first prompt required by brief 1 and plan D7, while retaining the earlier behavior assertions. The two expectation changes cite worker brief 3 criterion 5b, which explicitly calls for transcript-unreadable failure evidence while retaining deferral assertions. That source authorizes the test changes, but the resulting deferred behavior still violates leaf brief 4 as shown by F1. Added delivery cases are authorized by brief 2–5. No uncited deletion or weakened old assertion found.

## Operator actions

None.

## check.repair — 2026-10-05

Prior reviewed head: 8b3ef1e6a92df29a9f14c946772153868da8c23a. Repair head: cd632b790450c7cbfe1cb94f65778774315670dc.

### F1 repaired

Test commit `6a998ab01` adds real completion-to-reconciliation cases for both persisted delivery and valid delivery with a lagging assistant transcript. Before: `bun test ./.claude/hooks/tests/effort-evidence-reconcile.test.ts -t 'lagging fork'` exited 1, 1 pass / 1 fail. The persisted case changed step_commits from [] to an inline completion key when reconciliation ran. The valid-delivery case passed before and after.

Fix commit `606ed897c` prevents deferred_progressions from being created when deliveryEvidence is present. Existing missing-transcript deferral assertions in dispatch-outcome.test.ts and effort-failures.test.ts were updated because leaf brief criterion 4 forbids replay of delivery-vetoed completion. Follow-up commit `2241d667a` makes the same source-backed expectation correction for SubagentStop effort-d and TaskStop effort-j. Positive lagging-transcript deferral assertions remain.

After: `bun test --isolate ./.claude/hooks/tests/effort-evidence-reconcile.test.ts ./.claude/hooks/tests/dispatch-outcome.test.ts ./.claude/hooks/tests/effort-failures.test.ts` exited 0, 52 pass / 0 fail, 198 assertions. Persisted delivery has no reconciliation target or later completion effects. Valid delivery still reconciles and completes. A preliminary grouping without the spine's --isolate flag mixed cached modules across different fixture roots and produced 15 failures. The supported isolated runner above passed.

### F2 repaired

Test commit `83638e0f6` adds delivery-pinned-error using an admitted pinned batch slot, a real transcript file with a null entry, and the real SubagentStop hook. Before: `bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts -t delivery-pinned-error` exited 1, 0 pass / 1 fail. failure_evidence was undefined at the assertion.

Fix commit `cd632b790` validates parsed JSON entry objects at the shared effort transcript reader boundary. Non-object JSON values make the transcript unavailable to effort parsing, so it cannot throw before the delivery checker records the error. The existing delivery checker retains its check-error classification. Completion finalizes the dispatch, closes the output window and releases the slot. No deferred progression is created.

After: the same single-test command exited 0, 1 pass / 0 fail, 11 assertions, 5.13s, within the 8-second hook timeout. `bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/effort-evidence.test.ts` exited 0, 83 pass / 0 fail, 594 assertions, 30.95s. The existing unpinned error case also remains green. Checksums regenerated after all hook edits.

### Required verification

- `bun run hooks:typecheck`: exit 0.
- Configured parity: `bun run hooks:parity`, exit 0, 17 pass / 0 fail.
- Configured contracts: `bun run contracts:verify`, exit 0, contracts: ok.
- Configured test: `bun run hooks:parity && bun run contracts:verify`, exit 0.
- Configured test_changed: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`, exit 0, AKROGON_BASE=f9fab127436ccd6c9fbec2f7ddbb5a8d225332d1.

Logs are under the exported TMPDIR, named delivery-repair-parity.log, delivery-repair-contracts.log, delivery-repair-test.log, delivery-repair-test_changed.log and delivery-repair-selftest.log. Existing outputs_written contract warnings remain unrelated to these repairs. No merge_checks run in this pass.

No Fix handed to A. No operator action remains. Review A's N2 remains deferred to the planned real-host acceptance leaf. Its N1 overlaps repaired F2.

Final verification: configured `bun run hooks:selftest` exited 0, 2116 pass / 0 fail, 16723 assertions across 142 files, 108.57s. This runs the checker and completion tests for brief criteria 1–6 in the spine: valid ordered/hash-matching delivery completes, documented shell-disabled/persisted shapes and contracted reason words are classified, delivery failures skip completion and deferred replay, transcript errors finalize within the timeout, and both PostToolUseFailure branches retain error text and release slots. The prior deliberate order-check red/green proof remains applicable because the classifier was not changed by these repairs. Checksum read-back found zero mismatches. Git worktree is clean. All recorded Fixes are repaired, with none handed to A.

## merge — 2026-10-05

Fetched origin and rebased without conflicts onto origin/main at e3b3d39b425db79e46ac39ae9f2be6ec26b20e12. Prior repaired/reviewed head: cd632b790450c7cbfe1cb94f65778774315670dc. Rebased head: 0f2dfafcc4420204f7e9483bd7d165d28867e15d. Refreshed AKROGON_BASE from akrogon config to the rebase target. range-diff shows all ten leaf commits unchanged (`=`), including both repairs. No outstanding worktree changes.

Commands and logs: every configured checks command, followed by merge_checks.verify (`bun run framework:verify`), run in the leaf worktree with the refreshed base. Logs use the exported TMPDIR and the names delivery-merge-parity.log, delivery-merge-contracts.log, delivery-merge-test.log, delivery-merge-test_changed.log, delivery-merge-selftest.log and delivery-merge-verify.log. Exit statuses and terminal summaries are captured before reporting.

Merge verification completed. Every configured checks command exited 0: parity, contracts, test, test_changed, selftest. The rebased selftest had 2121 pass / 0 fail, 17224 assertions across 142 files, 107.59s. Contract warnings were unchanged fixture warnings.

`bun run framework:verify` completed with exit 2. Full output retained as `merge-verify.log` in this leaf folder. Target remains e3b3d39b425db79e46ac39ae9f2be6ec26b20e12 and rebased head remains 0f2dfafcc4420204f7e9483bd7d165d28867e15d. No push was attempted.

Actual failed subcommands:

```text
framework:verify:fast | skills:typecheck                   | Exited with code 2
framework:verify:fast | Exited with code 2
framework:verify:core | test:render-satellite                          | Exited with code 1
framework:verify:core | test:renderer-colour                           | Exited with code 1
framework:verify:core | test:renderer-expectations                     | Exited with code 1
framework:verify:core | test:audit-satellite-network                   | Exited with code 1
framework:verify:core | test:satellite-content                         | Exited with code 1
framework:verify:core | test:emdash-kit                                | Exited with code 1
framework:verify:core | Exited with code 1
```

The skill typecheck and satellite renderer failures include `Cannot find module 'markdown-it' or its corresponding type declarations` and `Cannot find package 'markdown-it'` from dev-render-satellite/scripts/render-page.ts. The package and @types/markdown-it are already declared in package.json and bun.lock, but node_modules/markdown-it was absent during the merge run. Repair should first restore the locked project install with `bun install --frozen-lockfile` and rerun the failed boundaries.

The EmDash cold-install regression fails at dev-build-astro/test/emdash-kit/cold-install.test.ts:40. Its copied project's nested test command exits 1 instead of the expected successful status. Nested errors include missing astro/cache/memory, @playwright/test and typescript. This is a separate fixture boundary to check after restoring project dependencies. No expectation has been changed or waived by this merge seat.

Correction to the interim commentary: the variant-parity z-index and other mismatch output belongs to deliberate negative fixtures. Each was marked as an expected failure and its enclosing subcommand passed. Offer-tracking's negative examples were also expected. Variant-review completed successfully with 13 cases. Neither is a blocking finding.

No dependency installation or code edit occurred in this merge pass. The generated untracked Python __pycache__ was removed. The worktree is clean. No operator-only permission or env-value action is needed. Following merge-issue's red-check rule, returning the leaf to check.fix for slot A. Both earlier delivery Fixes remain repaired.

## check.review after check.fix — 2026-10-05

Prior rebased head recorded at merge: 0f2dfafcc4420204f7e9483bd7d165d28867e15d. Reviewed head is identical. `git diff <prior-head>...HEAD` is empty and `git status --short` is clean. No new commit or Test-Change trailer exists to judge in this repair. The repair restored already-declared project dependencies with a frozen-lockfile installation and changed no tracked file. No peer's current review read.

Reviewed the check.fix report and the real terminal output in the exported TMPDIR/dlc-fix logs. markdown-it and @types/markdown-it are now installed. All failed merge boundaries have completed green proof: skills:typecheck clean; render-satellite 145 pass / 0 fail; renderer-colour allowlist and positive/negative self-test pass; renderer-expectations includes current-source/frozen comparison, old-pin stability and removed-module pass; satellite-content 256 pass / 0 fail; audit-satellite-network's completed second run has EXIT=0; emdash-kit has 116 pass / 0 fail and EXIT=0, including the cold-install regression. The first audit run's timeout is explicitly recorded and superseded by the completed green run, not treated as a pass.

Logs inspected: skills-typecheck.log, test:render-satellite.log, test:renderer-colour.log, test:renderer-expectations.log, satellite-content.log, audit-satellite-network-2.log and emdash-kit.log. The report records exit 0 for each repaired boundary and the two background logs independently retain EXIT=0. Both original delivery findings F1/F2 remain repaired and previously verified on this identical head. Existing plan/criterion/check evidence is reused because there is no code repair diff or remaining correctness concern. No new defect introduced by the installation. Full merge_checks verification remains the merge seat's responsibility.

Verdict: ready. No open Fix or operator action.

## merge resume — 2026-10-05

Prior reviewed/rebased head: 0f2dfafcc4420204f7e9483bd7d165d28867e15d. Fetched origin and rebased without conflicts onto origin/main at cc9e7c6f905feb5a8acd3f859a677b93c52aa86b. New head: 273afb497de7a7880c2d72a70d18fdd7151d3a8e. Refreshed AKROGON_BASE from config to the new target. range-diff shows all ten leaf commits unchanged (`=`). Main's new hook/route/context-build changes require new integration checks. Locked dependencies from check.fix remain installed.

Running every checks command then merge_checks.verify in the worktree. Each run captures its exit status before printing the terminal tail. Logs under exported TMPDIR: delivery-merge-2-parity.log, delivery-merge-2-contracts.log, delivery-merge-2-test.log, delivery-merge-2-test_changed.log, delivery-merge-2-selftest.log and delivery-merge-2-verify.log.

Resumed merge verification completed at head 273afb497de7a7880c2d72a70d18fdd7151d3a8e on target cc9e7c6f905feb5a8acd3f859a677b93c52aa86b. All configured commands exited 0: parity (17 pass), contracts, test, test_changed, selftest (2140 pass / 0 fail, 17360 assertions, 138.73s), and merge_checks.verify (`bun run framework:verify`; core completed in 1792.01s). Full successful merge output retained as merge-verify-2.log. Renderer tests had 145 pass, audit tests passed, and EmDash tests had 116 pass including cold install. No advisory commands configured.

The first merged --check attempt refused solely because verification generated an untracked Python __pycache__ under the backlink test scripts. Removed that generated cache without changing code or integration. Successful check evidence remains applicable. Re-running merged --check before the push.

Final merged --check: ok (exit 0). Fast-forward push `git push origin HEAD:main` succeeded (exit 0), remote main advanced cc9e7c6f9..273afb497. Pushed head: 273afb497de7a7880c2d72a70d18fdd7151d3a8e. Completion brief gathered before the issue folder may move. No remaining Fix or operator action.
