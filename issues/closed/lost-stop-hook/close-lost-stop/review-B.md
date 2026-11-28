# Slot B review

Base `e01fc9d3f14f8101930502c1ecd30c6a9b6837e1`  
Reviewed head `99a0649dd1a3cb1d8cc9a7dba8037a21ebfb2ee1`  
Verdict `fix`

## Fixes

- **F1 | A resumed worker can be claimed on stale ledger evidence.** In file-ledger mode, the configured `SubagentStart` hook publishes starts without the hook-state lock (`.claude/settings.json:238`, `.claude/hooks/posttool/subagentstart-lifecycle.ts:26`, `.claude/hooks/infrastructure/hook-state-tracking.ts:1734,1822`). Bind-and-claim reads the last position inside the state mutation at `hook-state-tracking.ts:910`, then the mutation persists the claim separately at `hook-state-core.ts:1133`. I paused the state rename and ran the configured hook as a separate process against a temporary converted ledger. The new start was visible before state publication, yet the call returned `bound-claimed` and the claim persisted. The replay can now accept an earlier transcript ending and proceed even though that worker resumed. Criterion 2 and design 1a require refusal with no claim if the ledger advances before the write. The existing test appends before calling bind-and-claim, which misses this interval. Exercise the append after the position check and verify the stored attempt stays unbound and unclaimed. See `check review-b-bind-live-hook: 0 implementation/check-review-b-bind-live-hook-1795557430497-3519707.log` (the diagnostic printed `appended_before_state_rename:true` and `claim_persisted:true`).
- **F2 | Criterion 1 is missing claimed replay coverage.** The claimed handback test at `lost-receipt-replay.test.ts:875` uses `workerTranscript`, which writes an assistant `end_turn` final reply with no trailer (`:522`). The only stamped #533 trailer test uses an unbound attempt (`:908`). A claimed-route regression rejecting a successful handback or the #533 trailer would pass these tests. Exercise both endings on the claimed route and check the exact attempt, unit outcomes and phase close. The event-less case at `:932` also stops at `completion_outcome`; assert the unit outcomes and phase close that criterion 1 names there.
- **F3 | Criterion 2's open async Agent case uses Bash.** The start-only test passes `openLaunch: true` at `lost-receipt-replay.test.ts:996`, and that option writes a background Bash call at `:1245`. The existing async Agent case at `phase-advance-replays.test.ts:2261` exercises the pre-ledger path. Criterion 2 explicitly names a start-only replay with an open async Agent launch and no claim. Use that launch type in the start-only fixture and show the case fail when its refusal is deliberately broken.
- **F4 | The stop-order test can accept a stop published after the warning.** The real file-ledger writer first writes a temporary inode and then hard-links it to the event name (`agent-ledger.ts:115–123`). The test compares the inode's modification time to the warning time after both have happened (`subagent-stop-handler.test.ts:1051–1071`). On this filesystem, a stop file linked after the warning retains the timestamp from before it. The diagnostic reproduced `published_at_warning=False` with `current_assertion_passes=True`. For criterion 4, read the published stop from the ledger when the skip warning is emitted. Show the assertion fail with the refresh-before-stop order and pass with the published stop first. See `check review-b-link-publication: 0 implementation/check-review-b-link-publication-1795557356361-3513670.log`.
- **F5 | The planned Bun commands miss the test files.** The four criterion invocations at `plan.md:54,79` and the commands transcribed in `implementation/report.md` use `.claude/...`. Bun 1.4.5 rejects that spelling from this worktree. The existing red captures use `./.claude/...` after the first path-filter failure. I reran all four intended file and title filters with that prefix. They ran the same case sets and passed 8, 1, 1 and 1. Record the command correction and its equivalence evidence beside the proofs, including the deliberate breaks after the coverage repairs. See `check review-b-planned-replay: 1 implementation/check-review-b-planned-replay-1795557343756-3512365.log` and `check review-b-path-proofs: 0 implementation/check-review-b-path-proofs-1795557364881-3513681.log`.

## Test-Change trailers

All four test paths fall under the `src/test-files.ts` rule and have trailers in `be56d00af2f8a87c6214f244d0f731cafa8ca3a3`. The product commit changes no test paths.

- `.claude/hooks/tests/lost-receipt-replay.test.ts` cites criteria 1–3 and the design. Design 1a supersedes the old start-only refusal and requires the timestamp used in the resumed fixture. The updated refusal expectations follow that source. The trailer's proof claims are limited by F1–F3.
- `.claude/hooks/tests/phase-advance-replays.test.ts` cites criterion 1 and design 1a. The optional handback timestamp supports the new evidence required for a start-only ledger. Existing callers leave the timestamp unset.
- `.claude/hooks/tests/effort-evidence-reconcile.test.ts` cites criterion 1 and design 1a. The stamped taskstop fixture retains the deferral replay under the one transcript rule and its new timestamp requirement.
- `.claude/hooks/tests/subagent-stop-handler.test.ts` cites criterion 4 and design 2b. They require stop publication before the warning. The added case targets that outcome, with the observation gap in F4.

## Verification

- `akrogon verify` receipt `0ef7073b-b0d7-4899-ad42-31486423c57a` matches the reviewed SHA and base. Configured `cheap` exited 0. The kept full touched-file run reported 135 passing tests.
- Read the retained red and green criterion logs. The red logs reproduce the earlier start-only refusals and the old stop order. The four corrected invocations also passed on the reviewed head. The preserved runs have the proof limits above.
- The criterion 3 case closes the first attempt after a second passed, observes both units complete and advances `units -> done`.
- Checked `.claude/hooks/AREA.md`, `docs/reference-index.md` and `.claude/workflow/orchestrator/invoke-contract.md`. No documented behavior changed.
- `git diff --check` passed. The worktree had no uncommitted changes. No paid or external operation ran.

## check.repair — 2026-11-24

### Handed to A

- B F1, the converted-ledger bind-and-claim race. The product needs a fix plus a red-first regression for a real SubagentStart appended after the position comparison and before state publication. The existing append-before-call case passes with the race present. Use the existing converted-ledger fixture and hook process from the B diagnostic. Evidence is in B F1 above.

### Repaired by B

- B F2 and A F1 (including A N1), commit `615af939c0`. The original claimed test used a stamped final reply without a trailer. Its old title said handback. The test now exercises both a stamped handback and the existing bare final reply with the same assertions. The #533 fixture now runs for both unbound and claimed attempts. The event-less fixture also checks the unit and phase after exact-attempt replay. These cases use the existing Bun runner, transcript helpers, fork receipt and advance CLI. Brief criterion 1 and design 1a name the required cases and result. Deliberately refusing start-only claimed workers or event-less unbound workers produced 4 failures, including both new claimed variants and the event-less case. Restored behavior passed all 6 cases. See `check ls-b-c1-deliberate-red: 1 implementation/check-ls-b-c1-deliberate-red-1795557626834-3532036.log` and `check ls-b-c1-green: 0 implementation/check-ls-b-c1-green-1795557640019-3532885.log`.
- B F3, commit `4fd1049d0c`. The original start-only launch fixture emitted Bash only. Brief criterion 2 names async Agent. Added a stamped final-reply transcript with an open Agent launch and assertions for its refusal reason and untouched dispatch. This uses the existing Bun runner and #533 transcript helper. The Bash fixtures and their expectations are preserved. With Agent detection deliberately disabled, the replay completed and the new test failed on exit 0. Restored behavior passed. See `check ls-b-c2-agent-deliberate-red: 1 implementation/check-ls-b-c2-agent-deliberate-red-1795557708836-3535421.log` and `check ls-b-c2-agent-green: 0 implementation/check-ls-b-c2-agent-green-1795557722763-3537905.log`.
- B F4, commit `a53480490d`. Replaced the post-run `mtime <= warnAt` comparison with a read of the published file-ledger stop during the skip warning, using the existing converted-ledger helper. The brief's criterion 4 requires the actual stop to precede that warning. The hard-link diagnostic in F4 above showed the old comparison can pass with publication after the warning. Restoring the base hook order turned the corrected case red with `[false]` at the warning, even though the stop existed by the end of the hook. Restored product order passed with `[true]`. See `check ls-b-c4-deliberate-red: 1 implementation/check-ls-b-c4-deliberate-red-1795557669308-3534028.log` and `check ls-b-c4-green: 0 implementation/check-ls-b-c4-green-1795557727622-3537910.log`.

### B F5 proof command correction

Each command below keeps the original runner, file and title filter. Bun 1.4.5 treats a path beginning with `.claude/` as a name filter. Prefixing `./` selects the original file. All four old invocations exited 1 without running any tests. See `check ls-b-original-paths: 1 implementation/check-ls-b-original-paths-1795557664173-3534032.log`. The first B review established that only the path prefix changed test discovery on `99a0649dd1`, running the original 8, 1, 1 and 1 cases with the corrected paths. The added cases above also match those filters.

| Criterion | Old command | Corrected command |
| --- | --- | --- |
| 1, 2, 3 | `bun test --isolate .claude/hooks/tests/lost-receipt-replay.test.ts -t 'lost-stop'` | `bun test --isolate ./.claude/hooks/tests/lost-receipt-replay.test.ts -t 'lost-stop'` |
| 1 | `bun test --isolate .claude/hooks/tests/phase-advance-replays.test.ts -t 'lost-stop'` | `bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts -t 'lost-stop'` |
| 1 | `bun test --isolate .claude/hooks/tests/effort-evidence-reconcile.test.ts -t 'lost-stop'` | `bun test --isolate ./.claude/hooks/tests/effort-evidence-reconcile.test.ts -t 'lost-stop'` |
| 4 | `bun test --isolate .claude/hooks/tests/subagent-stop-handler.test.ts -t 'lost-stop c4'` | `bun test --isolate ./.claude/hooks/tests/subagent-stop-handler.test.ts -t 'lost-stop c4'` |

All three corrected replay commands ran to completion and failed with start-only recovery deliberately disabled. The corrected stop command failed with the old ordering restored, as recorded under F4. See `check ls-b-corrected-replay-red: 1 implementation/check-ls-b-corrected-replay-red-1795557758339-3538964.log`.

### Verification on the committed repair head

Head `a53480490d0ab223c798db6337c1f4c386fc11c9`. All four corrected commands passed (11 replay cases and one case in each other proof). See `check ls-b-final-proofs: 0 implementation/check-ls-b-final-proofs-1795557784873-3540376.log`. Hook typechecking and the complete lost-receipt replay file also passed (38 tests). See `check ls-b-replay-typecheck: 0 implementation/check-ls-b-replay-typecheck-1795557793292-3540372.log`. The worktree is clean and `git diff --check` passed. The remaining F1 work goes to slot A under `check.fix`.

## check.review round 1 — 2026-11-24

Base `e01fc9d3f14f8101930502c1ecd30c6a9b6837e1`, prior reviewed head `99a0649dd1a3cb1d8cc9a7dba8037a21ebfb2ee1`, reviewed head `a9c2a073ea9dec997543452003d5bac443bd16be`. Verdict `fix`.

The range-diff confirms the prior commits, B's three test repairs, A's regression and product repair, and the final trailer-only commit. The refreshed base is unchanged. See `check ls-b-r1-final-range: 0 implementation/check-ls-b-r1-final-range-1795558479721-3605361.log`.

### F6 | The new rollback erases a concurrent SubagentStop

If a resumed worker publishes a start after the ledger comparison, the repair first publishes the stale bind and claim. The state write releases its lock before the new re-read and rollback (`.claude/hooks/infrastructure/hook-state-core.ts:1130–1136`, `.claude/hooks/infrastructure/hook-state-tracking.ts:960–980`). In that interval, the configured SubagentStop hook (`.claude/settings.json:249`) can resolve the temporary binding. The hook then writes suspension evidence to that dispatch instead of holding the stop for the unbound worker (`.claude/hooks/posttool/subagentstop-skill.ts:94–109,136–147`). The rollback checks the agent and claim timestamp, which the stop writer does not change, and replaces the whole record with its pre-claim snapshot. This drops the hook's newly persisted evidence, including any transcript and task snapshot stored on that suspension. The existing replay reader uses that snapshot or the held stop when judging a later suspended stop.

I reproduced this in a temporary converted ledger. The first probe ran the configured SubagentStart after the comparison. After the first state lock was released and before the rollback, a second process ran the configured SubagentStop. It saw the stale binding, wrote a suspension and created no held stop. Bind-and-claim returned `rejected`, and the suspension disappeared. The final ledger still read `[start,start,stop]`. See `check ls-b-round1-lost-suspension: 0 implementation/check-ls-b-round1-lost-suspension-1795558435436-3603252.log`.

This is a new data-loss path in the repair. F1 remains open because criterion 2 requires a refusal with no claim when the ledger advances before the write. The current regression checks the record after the call returns. Extend the proof to observe the state at publication and preserve the real stop's evidence when its hook runs in the interval.

### Verification

- The red-first reproduction reached its assertion and received `bound-claimed` on the earlier behavior. The repaired case returned `rejected` and saw the record restored after return. See `check-ls-f1-repro-red3-1795558212196-3564179.log` and `check-ls-f1-green-1795558228617-3564652.log` under `implementation/`. F6 shows the missing concurrent observation.
- F2–F5 still pass. I reran all four corrected criterion commands on `a9c2a073ea` and confirmed 12, 1, 1 and 1 passes. This covers the claimed endings, event-less phase close, async Agent refusal and stop publication before the warning. See `check ls-b-r1-current-proofs: 0 implementation/check-ls-b-r1-current-proofs-1795558464270-3603642.log`.
- The retained `cheap` receipt `02801f78-039d-42b1-9cdb-4e302b875f4a` was green at product commit `797ca001c6`. The final trailer-only commit has the same tree `7e63367d00c523f00cd801a0b69e469544b847c9`. The retained replay and stop regressions reported 215 and 111 passes. No paid or external run was needed.
- The changed replay test path is covered by the `b51432dc51` trailer. It cites B F1 and adds the named interleaving without changing prior expectations. The `a9c2a073ea` trailer cites the same source for the product changes in `hook-state-tracking.ts` and has no tree change. B's earlier three trailers remain backed by the criterion evidence above.
- Checked the replay contract and the file-ledger description in `invoke-contract.md`, `.claude/hooks/AREA.md` and the reference index. No documented behavior changed. The worktree is clean and `git diff --check` passed.

## check.repair round 2 — 2026-11-24

Head `a9c2a073ea9dec997543452003d5bac443bd16be`. The earlier repair checks the ledger after publishing the claim, and its regression checks only the state after rollback. A concurrent hook can therefore observe the stale claim and write evidence that the rollback erases. I checked every use of `bindAndClaimDispatchAttempt` and `judged_latest_event_index`. The guarded claim has one production caller, `replayForkAttempt`, and one implementation. F2–F5 have green evidence on this head from the preceding review.

### Handed to A

- **F1 and F6** require one product repair and a regression that covers publication and the concurrent stop. The existing proof passes on this head while the real hook diagnostic loses the suspension. For criterion 2, a start published before the claim write must prevent the stale bind and claim from becoming visible. On the same interleaving, the real SubagentStop must retain its evidence. Reuse the converted-ledger fixture and the configured hook commands in the preceding review. Schedule SubagentStart after the judged position is read, then run SubagentStop at the first point an independent reader could observe the claim. Record the state at that point and the held or suspended evidence after rejection. Show the proof red on this head and green on the repaired head. The current diagnostic is `check ls-b-round1-lost-suspension: 0 implementation/check-ls-b-round1-lost-suspension-1795558435436-3603252.log`.

## check.review round 2 — 2026-11-24

Base `e01fc9d3f14f8101930502c1ecd30c6a9b6837e1`, prior reviewed head `a9c2a073ea9dec997543452003d5bac443bd16be`, reviewed head `da4538c79ae7aa3c49f354d30ec567add9cfafee`. Verdict `fix`.

The range-diff shows the regression, append-lock repair and trailer-only commit on the same base. See `check ls-b-r2-range: 0 implementation/check-ls-b-r2-range-1795559240066-3697257.log`.

### F7 | An exited append-lock owner can suppress unrelated stops

The repair adds one lock per ledger root, with a 30 s acquisition timeout and a 60 s stale threshold (`.claude/hooks/infrastructure/agent-ledger.ts:123–152`). Every converted SubagentStop must acquire it before writing its stop (`hook-state-tracking.ts:1763–1776,2049`). The configured SubagentStop deadline is 8 s (`.claude/settings.json:249–250`). If any recorder or claim process exits inside the append lock, the next hook can hit its full deadline before it writes anything, including a hook for a different session. This recreates the start-only ledger through a new wait and violates the design's no-wait-change exclusion.

In a temporary converted ledger, a control SubagentStop left `[start,stop]`. A separate process then acquired the production append lock and exited while holding it. The configured stop script for another worker hit the 8 s deadline, left only `[start]`, and the orphaned lock was still present. See `check ls-b-r2-orphaned-append: 0 implementation/check-ls-b-r2-orphaned-append-1795559302277-3699658.log`.

### F8 | Stale-lock recovery can delete a live replacement and publish a stale claim

The new reaper stats the lock then unlinks its path (`.claude/hooks/infrastructure/agent-ledger.ts:139–147`). When two processes encounter the stale file, the scheduler can pause the first after its stat. The second can remove the stale file and acquire a fresh lock. The first can then unlink the fresh lock using the old timestamp. Each process proceeds as the owner. This breaks the exclusion between the real SubagentStart writer and `bindAndClaimDispatchAttempt`, so F1 and criterion 2 remain open.

I paused the claimant after its stale stat, let a second process reclaim the lock through the actual SubagentStart handler, then let the claimant reap and proceed. The handler published the second start after the claimant read the ledger and before it persisted the claim. The call returned `bound-claimed` and the stale claim was on disk. See `check ls-b-r2-stale-reaper2: 0 implementation/check-ls-b-r2-stale-reaper2-1795559387851-3708596.log`. Cover this handoff if the next repair retains stale-file removal.

### Verification

- The round-2 regression failed with the earlier `rejected` result and passes on the repair. For the uncontended append-lock path the claim precedes the second start, and the real SubagentStop suspension survives. The old rollback is gone. See `implementation/check-ls-f6-repro-red2-1795558865769-3638827.log` and `implementation/check-ls-f6-green2-1795559102662-3670845.log`. The prior append-before-claim refusal still runs. F7 and F8 exercise paths outside that proof.
- All four corrected criterion commands passed on `da4538c79a` with 12, 1, 1 and 1 tests. F2–F5 remain green. See `check ls-b-r2-current-proofs: 0 implementation/check-ls-b-r2-current-proofs-1795559374452-3704814.log`.
- The `cheap` receipt `df28ceb5-75d4-4088-969a-a38f78c00013` is green at product commit `c5af17a344` on the same tree as the reviewed head. The retained final converted-ledger regression reports 209 passes.
- `7ed7b21c59` cites F1/F6 for the changed replay test. Its async scheduling changes when the second start can publish. The unchanged earlier case still asserts rejection for an append that precedes the claim. `da4538c79a` adds the product-path trailer required by the lifecycle gate and is tree-empty.
- Checked `.claude/hooks/AREA.md`, the invoke contract and reference index. No documented behavior changed. `git diff --check` passed, and the worktree was clean.

## check.repair round 3 — 2026-11-24

Head `da4538c79ae7aa3c49f354d30ec567add9cfafee`. The append lock is shared by the claim and every converted recorder. The prior repair proof exercises normal lock release and the ledger suite covers a held hook-state lock. Both pass while an exited append-lock owner can suppress a stop and stale-file recovery can let two processes claim ownership. The source search found one append-lock implementation and two production entry paths, through the guarded bind-and-claim and the shared file recorder. F2–F5 have green evidence on this head.

### Handed to A

- **F7** requires a product change and a process-level regression. Reuse the converted-ledger harness and real SubagentStop command. End an append-lock owner before release, then show that a stop in a different session publishes its fact inside the existing 8 s deadline. The diagnostic in the preceding review records the control, deadline, and missing fact. Preserve the existing hold-on-hook-state-lock coverage.
- **F8 and remaining F1** require a product change and a regression for two contenders. Where stale recovery is retained, pause the first contender after its stale observation, let the real SubagentStart writer acquire the replacement, and resume the claimant. A start that publishes before the claim must leave the dispatch unbound and unclaimed. If the repair removes stale-file reaping, prove the replacement mechanism preserves the same ordering under contention and owner exit. Keep the existing F6 case proving that a concurrent stop retains its evidence. The preceding review records the actual two-owner interleaving and persisted stale claim.

## check.review round 3 — 2026-11-24

Base `e01fc9d3f14f8101930502c1ecd30c6a9b6837e1`, prior reviewed head `da4538c79ae7aa3c49f354d30ec567add9cfafee`, reviewed head `fac3416ccbcd34e14a872fc8f0dbc167e3c09d9d`. Verdict `fix`.

The range-diff shows the owner-exit regression and kernel-lock repair. The reviewed merge base is unchanged. The tracked main tip has since advanced to `7a69026d4`. See `check ls-b-r3-range: 0 implementation/check-ls-b-r3-range-1795560511394-273336.log`.

### F1 remains open under live contention

The owner-exit case from F7 is fixed on Linux and the stale-file reaper from F8 is gone. The claim still holds the append lock while waiting up to 5 s for the hook-state lock (`.claude/hooks/infrastructure/hook-state-tracking.ts:915`, `hook-state-core.ts:773,813–817`). The resumed worker's SubagentStart has a 3 s deadline (`.claude/settings.json:238–239`) and must take the same append lock before recording the start. A live claimant can therefore block the very event it needs to see.

In a temporary converted ledger, I held the hook-state lock in one process and waited for a real bind-and-claim to acquire the append lock. The configured SubagentStart for the same worker hit its 3 s deadline. When I released hook state, the claimant returned `bound-claimed` and persisted the claim with only the old `start` in the ledger. This is the F1 outcome through a missed event and leaves the wait problem from F7 open while the owner is alive. It also conflicts with the design's exclusion of new waits. A proof needs the real hook to record the resumed start during state-lock contention and the claimant to refuse a superseded position. See `check ls-b-r3-live-owner: 0 implementation/check-ls-b-r3-live-owner-1795560635514-292260.log`.

### F9 | The new library path breaks the macOS hook path

`agent-ledger.ts:138–149` unconditionally opens `libc.so.6` before the guarded callback. That call now precedes every converted start and stop (`hook-state-tracking.ts:1763–1776`) and every bind-and-claim (`:915`). The framework setup lists Bun 1.3.4+ (`.claude/docs/getting-started.md:5–11`) and the existing hooks have a Darwin settings path (`effort-settings.ts:30–32`). A standard macOS install supplies C runtime symbols through libSystem. Bun's own FFI suite selects `/usr/lib/libSystem.B.dylib` on Darwin and probes `libc.so.6` on Linux. From the loader contract, the new open fails before the callbacks on stock macOS. SubagentStart catches the error and exits without a start, and SubagentStop propagates it before the stop fact. This is a new regression in the #865 producer path. The macOS finding is traced from the source and loader contract. [Bun's FFI test](https://github.com/oven-sh/bun/blob/bun-v1.4.5/test/js/bun/ffi/ffi.test.js#L1071-L1076) [Apple's C runtime documentation](https://developer.apple.com/library/archive/documentation/Porting/Conceptual/PortingUnix/compiling/compiling.html)

The real start and stop hooks both passed on Alpine 3.23 with Bun 1.4.5 musl, and both heads produced `[start,stop]`. The platform finding is scoped to macOS. See `check ls-b-r3-musl-final: 0 implementation/check-ls-b-r3-musl-final-1795560812173-307900.log`.

### Verification

- The F7 owner-exit test failed on the prior lock with the 8 s timeout and passed on the repair. The converted-ledger regression reported 362 passing tests, and all four corrected criterion commands passed again on this head (12, 1, 1 and 1). See `implementation/check-ls-f7-repro-red2-1795559958607-4068031.log`, `implementation/check-ls-f7-green-1795559986102-4068926.log`, and `check ls-b-r3-current-proofs: 0 implementation/check-ls-b-r3-current-proofs-1795560642110-292256.log`.
- The `cheap` receipt `e83300d9-8685-4005-b122-dd8b95df8f45` is green and matches the reviewed SHA and tree. The F6 stop-evidence case and F2–F5 still pass.
- `c8127ecb5` cites F7 in both trailers covering the edited ledger test and the new owner-exit fixture. Both paths satisfy the test-path rule. The product commit changes only `agent-ledger.ts`.
- Checked the hook area, invoke contract and reference index. The setup and Darwin hook behavior are covered by F9 above. The worktree was clean, and `git diff --check` passed.

## check.repair round 4 — 2026-11-24

Head `fac3416ccbcd34e14a872fc8f0dbc167e3c09d9d`. The kernel lock resolved the F7 owner-exit case on Linux and eliminated F8's stale reaper. I checked every `withLedgerAppendLock` caller and the native loader. The live wait crosses the guarded claim and shared converted recorder. Both reach the same unconditional library load. The existing held-state-lock test runs recorders without a waiting claimant, and the owner-exit test runs after the owner has ended. Those tests pass on this head while the live claimant can suppress SubagentStart. The Linux and Alpine hook proofs also pass with the Darwin loader issue present. Both open items need a product change and proof at the affected boundary.

### Handed to A

- **F1 and the remaining F7 wait** need the live-contention regression and its fix together. Hold the hook-state lock in an independent process and start the guarded claimant. While that claimant waits, run the configured SubagentStart for the same worker. Require the new start to publish inside the existing 3 s deadline. Release the state lock and require refusal with the attempt still unbound and unclaimed. The proof must preserve F6's stop evidence and the passed owner-exit case. Reuse the existing converted-ledger fixture, hook runner and state-lock holder. The reproduced timeout and persisted claim are in `check ls-b-r3-live-owner: 0 implementation/check-ls-b-r3-live-owner-1795560635514-292260.log`.
- **F9** needs the native loader correction and a platform-specific proof together. Verify that the Darwin path can resolve the system locking symbol and reach the converted start and stop callbacks. The existing Linux and Alpine proofs exercise their host loaders and should stay green. The preceding review links the native runtime contracts and the successful Alpine control.

## check.review round 4 — 2026-11-25

Prior base `e01fc9d3f14f8101930502c1ecd30c6a9b6837e1`, prior reviewed head `fac3416ccbcd34e14a872fc8f0dbc167e3c09d9d`. Rebased base `1d019a39dc002b15d1e7fa823624f59ccce8fea7`, reviewed head `2f7a0b924240485409d62f6f4b97bff55174de1e`. Verdict `fix`.

The range-diff matched all 13 prior patches across the rebase and identified the three repair commits. The last commit carries the product-path trailer on the same tree as `a9003a9dcd`. See `check ls-b-r4-range: 0 implementation/check-ls-b-r4-range-1795561729060-772092.log`.

### F10 | The new lock order lets cleanup delete a pinned ledger during backup recovery

The repaired claimant acquires hook state before the append lock (`.claude/hooks/infrastructure/hook-state-core.ts:1135–1145`, `hook-state-tracking.ts:919–962`). In the opposite direction, the configured SubagentStop appends a fact while holding the append lock. A first fact in a new session can win the cleanup turn, which calls `readHookState(true)` to protect sessions named by dispatches (`hook-state-tracking.ts:1772,2053–2065`, `agent-ledger.ts:568–588,617–640`). With unreadable primary state and a valid backup, that read calls `writeHookState` and waits for the state lock (`hook-state-core.ts:886–901,1083–1097`). If the claimant owns hook state while it waits for the append lock, the recovery write times out. The read returns empty state and the sweep can delete a quiet ledger still named by a valid dispatch. This lock cycle is introduced by the round-4 order change and breaks the prerequisite that the ledger evidence used for criterion 2 survives a concurrent hook and claim.

I ran the real SubagentStop with a recoverable backup naming a live dispatch and its quiet ledger. With no concurrent claimant the hook recovered state and kept the event. In the repeated run I paused cleanup at its first state read, let the real bind-and-claim acquire hook state, and resumed cleanup. Backup recovery timed out, the ledger event was deleted, and the state still contained the dispatch that pinned it. Both hooks published their own stop and exited 0. The claimant refused because cleanup had erased its judged event. See `check ls-b-r4-backup-lock: 0 implementation/check-ls-b-r4-backup-lock-1795561836543-795107.log`.

Fix the lock cycle and ensure cleanup keeps ledgers named in recoverable state. The existing healthy-state contention proof should continue to show a real resumed start publishing within its deadline and invalidating the claim.

### Verification

- The earlier F1/F7 live-wait reproduction is resolved in healthy state. I synchronized on the claimant's failed state-lock acquisition and ran the configured SubagentStart with its exact 3 s deadline. The second start published in 18 ms while state was still held. The claimant then rejected and left the attempt unbound and unclaimed. See `check ls-b-r4-live-deadline: 0 implementation/check-ls-b-r4-live-deadline-1795561871925-798645.log`. This supplements the committed test's 4 s allowance.
- F9 uses the same system library path as Bun on Darwin. The retained selector and host flock test passes. The native symbol probe ran on Linux. F6's preserved suspension and F7/F8's kernel owner-exit behavior are still covered.
- All four corrected criterion commands passed on `2f7a0b9242` with 13, 1, 1 and 1 tests. The retained suites reported 65 and 362 passes. The green `cheap` receipt `7347ff3d-a65a-45e6-a0a0-226150abd256` matches the final code tree `42d284b4b5e8544d30305e7769886eeba99b67de` and the rebased base. See `check ls-b-r4-current-proofs: 0 implementation/check-ls-b-r4-current-proofs-1795561841411-795112.log`.
- `905432b675` cites the real contention and platform findings in the trailers for both edited test files and the claimant fixture. `2f7a0b9242` adds the required trailer for the previously frozen product path. The clean range-diff excludes main's patches from repair review.
- Checked the ledger description, setup and invoke contract. F10 conflicts with the ledger's state-lock independence on the backup recovery path. `git diff --check` passed and the worktree was clean.

## check.repair round 5 — 2026-11-25

Head `2f7a0b924240485409d62f6f4b97bff55174de1e`. The existing cleanup case holds the state lock with a readable primary state. The backup recovery path runs only when the primary is unreadable, and the current contention regression also uses healthy state. I traced all cleanup-turn callers through the same ledger sweep and state reader. Those existing tests pass on the head that deleted the pinned ledger in the F10 probe.

### Handed to A

- **F10** needs the product repair and a regression for backup recovery under contention. Extend the existing ledger fixture using a real SubagentStop, the claimant driver, an unreadable primary, and a valid backup naming a quiet ledger. Run the claim while the stop's cleanup holds the append lock and is about to read hook state. Require the stop and claimant to finish without a lock cycle, and verify that the pinned dispatch and its ledger facts survive. Show the regression fail on this head and pass on the repaired head. Keep the healthy-state F1 deadline and F6 stop-evidence cases green. The existing control and failing interleaving are recorded in `check ls-b-r4-backup-lock: 0 implementation/check-ls-b-r4-backup-lock-1795561836543-795107.log`.

## check.review round 5 — 2026-11-25

Base `1d019a39dc002b15d1e7fa823624f59ccce8fea7`, prior reviewed head `2f7a0b924240485409d62f6f4b97bff55174de1e`, reviewed head `ba61d42755a696a8d6aa29f091e224d632645971`. Verdict `fix`.

The range-diff matched all 16 earlier patches and identified the F10 regression, state-reader change and trailer-only commit. The tracked main tip has since advanced to `6f9bc0712d`; the reviewed branch base is unchanged. See `check ls-b-r5-range: 0 implementation/check-ls-b-r5-range-1795563841467-1298085.log`.

### F11 | Removing restoration from every state read breaks ordinary recovery

The F10 repair removes backup restoration from the shared `readHookState` API (`.claude/hooks/infrastructure/hook-state-core.ts:886–900`). All callers now receive the backup snapshot while the primary remains unreadable. The ordinary legacy contract is already covered by `.claude/hooks/tests/declared-output-window.test.ts:666–674`, which expects empty state when restoration cannot acquire the state lock. With the prior reader that unchanged test passes. On this head the same test fails because the read returns the backup's notice. The test is part of `hooks:selftest`. See `check ls-b-r5-prior-contract: 0 implementation/check-ls-b-r5-prior-contract-1795563886869-1301976.log` and `check ls-b-r5-backup-contract: 1 implementation/check-ls-b-r5-backup-contract-1795563881859-1301972.log`.

The change also affects a real reader of the restored file. The satellite homepage skill calls `record-design-step.ts` after a dispatch returns (`.claude/skills/design-satellite-homepage/SKILL.md:51`). The command reads the primary file for attempt timing (`scripts/record-design-step.ts:96–113`). I ran an ordinary successful backup read followed by that command, with the same corrupt primary, valid backup and matching effort record on both versions. The prior reader restored the primary, and the command wrote the row with the 420 ms elapsed time. On the repaired head the same read returned the backup but left the primary corrupt. The design command exited 1 on JSON parsing and wrote no row. See `check ls-b-r5-design-reader: 0 implementation/check-ls-b-r5-design-reader-1795563910846-1305814.log`.

Scope the read-only behavior to the ledger cleanup path that holds the append lock, or preserve the same two ordinary recovery outcomes by another means. Retain the F10 interleaving proof and the existing declared-output-window recovery assertion.

### Verification

- F10 closes on the exercised interleaving. I reran the synchronized real SubagentStop and guarded claim against a recoverable backup. The stop published, backup recovery did not wait out the state lock, and both the pinned dispatch and its ledger evidence survived. The claimant returned `bound-claimed` on the still-current event. See `check ls-b-r5-backup-interleave: 0 implementation/check-ls-b-r5-backup-interleave-1795563932783-1306876.log`. A's retained regression failed on the prior head at 5068 ms and passes on the repaired head.
- All four corrected criterion commands passed on `ba61d42755` with 14, 1, 1 and 1 tests. The configured `cheap` receipt `27bce368-ccb4-48e5-b918-4d51594d1d5f` is green at `1d25d93c85` and matches the final tree `4258563f5152ed1f4866ed82b55f719e9fcb97ea`. The legacy state test above is outside `cheap`. See `check ls-b-r5-current-proofs: 0 implementation/check-ls-b-r5-current-proofs-1795563892086-1301980.log`.
- The three test-path trailers in `13f5b1e0e9` cite F10 and cover the replay test and both process preloads. `ba61d42755` supplies the lifecycle gate trailers and has no tree change.
- Checked the ledger area description and the design-step command's workflow contract. `git diff --check` passed and the worktree was clean.

## check.repair round 6 — 2026-11-25

Repaired **F11** in `20ee3afa0000ca5197b86e8ea8edffbdd795c2d4`. Ordinary `readHookState` restores recoverable primary state and retains its existing empty-state behavior if restoration cannot lock. Ledger cleanup and conversion-hint lookup use the existing disk reader directly. Both can run while a lock is held, so they read a valid backup without trying to write hook state. The two ledger callers share the same parser and recovery evidence as the ordinary reader.

- The unchanged declared-output-window suite passed all 32 tests, including the recovery contract that failed on `ba61d42755`. See `check ls-b-r5-backup-contract: 1 implementation/check-ls-b-r5-backup-contract-1795563881859-1301972.log` and `check ls-b-f11-contract-green: 0 implementation/check-ls-b-f11-contract-green-1795564076075-1326180.log`.
- The real design-step command wrote its 420 ms timing row after an ordinary state read restored the corrupt primary. The same command failed before F11 was repaired. See `check ls-b-r5-design-reader: 0 implementation/check-ls-b-r5-design-reader-1795563910846-1305814.log` and `check ls-b-f11-design-green: 0 implementation/check-ls-b-f11-design-green-1795564097381-1331023.log`.
- The unchanged ledger and replay suites passed 66 tests, including the F10 interleaving and missing-hint recovery. I repeated the synchronized SubagentStop probe. The claim and stop both completed, and the pinned dispatch and ledger survived. I also removed the conversion hint with a corrupt primary and a valid backup. The guarded claim recovered the correct ledger mode, recreated the hint and completed. See `check ls-b-f11-ledger-green: 0 implementation/check-ls-b-f11-ledger-green-1795564090006-1326176.log`, `check ls-b-f11-backup-interleave: 0 implementation/check-ls-b-f11-backup-interleave-1795564097614-1331025.log`, and `check ls-b-f11-cold-hint: 0 implementation/check-ls-b-f11-cold-hint-1795564097376-1331024.log`.
- All four corrected criterion commands passed on the committed head with 14, 1, 1 and 1 tests. Existing tests provide the acceptance proof for this product-only repair. See `check ls-b-f11-final-proofs: 0 implementation/check-ls-b-f11-final-proofs-1795564138439-1332463.log`.
- `akrogon verify` passed the configured `cheap` check on committed head `20ee3afa0000ca5197b86e8ea8edffbdd795c2d4`. Receipt `a9a945d1-90dd-40b4-85f2-a6bc7e09ba51`, tree `c30215c06d8bb4ca958c60851377b4d1899aa9dd`. See `implementation/check-cheap-1795564147959-1332623.log`. The worktree is clean and `git diff --check` passed.
