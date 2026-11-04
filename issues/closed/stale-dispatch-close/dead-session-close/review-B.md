# Review B: dead-session-close

Date: 2026-11-03. Phase: check.review. Verdict: **fix**.

Base: `77206757568c265027fca044f970fc0e40d700df`.
Reviewed head: `ab2c97db0204ce23e6fe727f4c51eb935644d301`.

Reviewed the whole diff against brief, design, plan (including implementation notes), report, affected documentation and live ledger readers. No peer review was read. No product or test files were changed and no commits were made.

## Fixes

### F1: normal confirmation binds the old proof to a newly admitted attempt

Location: `.claude/hooks/infrastructure/hook-state-tracking.ts:1566-1579`, called by `.claude/workflow/scripts/stop-excluded-worker.ts:276-293`.

Real source: an operator runs normal stop confirmation for a completed killed attempt A, while a retry of the same handoff is admitted during the command's stillness interval. Admission legitimately replaces completed A. `confirmDispatchTermination` retains A's dispatch and attestation across the await, then calls `recordTermination` without an attempt binding. The changed writer copies the identity of the live record B inside its mutation, attaching A's proof to B.

Consequence today: a live, unfinished B is reported as termination-confirmed and passes the attempt-aware termination readers. This breaks the design's requirement that a retry never inherits an earlier attempt's termination and criterion 3's confirmation/excusal barrier. Changing the readers alone cannot protect them from a falsely bound writer.

CLI reproduction used real admission, failure, finalization and fork-receipt writers over temporary hook state: finish A with `killed run:` evidence, start its normal CLI confirmation with `--still-ms 1500`, wait 500 ms, admit B at the same key, then await confirmation and invoke the CLI for B. Observed A confirmation exit 0, B still unfinished, stored `attempt.session_id = session-b`, and B's CLI exit 0 saying `termination already confirmed for task-a`.

Evidence, read back with `akrogon log`:

`check b-close-races: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/dead-session-close/implementation/check-b-close-races-1793714769467-4139649.log`

The nonzero status deliberately marks the reproduced unsafe result. That log's separate initial pruning probe used direct workspace state and expired the dispatch too, so it is not F2 evidence.

Repair: bind confirmation to the dispatch whose attestation/stillness was checked and reject a changed live attempt when publishing. Add a regression at this normal CLI boundary. Existing same-handoff coverage runs B only after A's confirmation has finished and misses this interleaving.

### F2: a pruned unbound lifecycle ledger bypasses the shell-holder proof

Location: `.claude/workflow/scripts/stop-excluded-worker.ts:479` and the pruning contract it consumes at `.claude/hooks/infrastructure/hook-state-tracking.ts:565-569`.

Real source: the explicitly supported unclaimed suspended worker has `unbound_agent_id` and a launched background shell. After an hour without ledger events, a routine admission/claim invokes pruning. Blueprint dispatches in the active or unresolved phase remain retained, but lifecycle retention follows only `agent_id` and `caller_agent_id`, dropping this unbound worker's entry. The new close converts that missing ledger into `launched_shells = []`.

Consequence today: the close writes a killed completion and confirmed termination while the launched shell's output is still held open. The directory scan deliberately ignores ordinary file handles beneath the directory, and sampling an unchanged held output is insufficient. This violates criteria 1-2 and the design's required proof for every launched shell. It is outside the declared descriptor-less-writer residual risk: this process retains its descriptor.

Reproduction used blueprint workspace state and the real `openDeclaredOutputWindow`, `stampDispatchForked`, `recordShellLaunch`, `recordAgentStop` and `claimDispatch` writers. With the dispatch/stop older than `DECLARED_OUTPUT_WINDOW_TTL_MS`, pruning kept the dispatch and removed its lifecycle entry. A real child `sleep` retained fd 9 on `live-shell.output`. The real CLI then returned exit 0 and `record closed as killed run` while that child remained alive.

Evidence, read back with `akrogon log`:

`check b-unbound-prune: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/dead-session-close/implementation/check-b-unbound-prune-1793714822432-4177164.log`

The nonzero status deliberately marks the unsafe close. Repair the evidence-retention/consumption path so an unbound worker's known shells cannot disappear from the proof burden. Add the retained-unclaimed-record/pruned-ledger CLI regression. Current unclaimed coverage seeds a fresh ledger, so it misses this path.

## Verification and proof audit

- Read back the implementation's `check-dead-close-proof-1793714398781-3812074.log`: 172 pass, 0 fail across the four planned files. Its combined `bun test --isolate` invocation runs the union of the plan's c1/c3/c4 commands with the same cases and no filtering. It ran after the last changes to all tests and their product dependencies. No planned test or runner configuration was disabled or narrowed.
- Read back planning's `check-dead-close-red-1793712964886-3565191.log`: 16 new cases failed and 144 existing cases passed before implementation. The current green proof covers those cases. F1 and F2 demonstrate missing reachable cases despite that green proof.
- Read back `check-cheap-1793714438133-3839318.log`; the implementation report records `akrogon verify` green on the reviewed head. Reused that completed verification rather than rerunning the unchanged full suite. No merge checks were run by this seat.
- Each dependency-using review proof first ran the configured frozen install under `akrogon-install.lock`. No models, outside services, grants or credentials were needed. Both proof fixtures and temporary scripts were deleted, and each spawned holder was stopped by its own process handle and awaited.
- Final worktree inspection showed no changes and the same reviewed head. Inspection-only command failures were missing source/reference lookups, not product test failures; their paths were corrected before review completion. No abandoned run-check capture remained.

## Test-Change trailers

The `<base>..HEAD` log contains these trailers in `5155ebac985897fdfd1edfbaf38496fa5b73de08`, following test commit `3b41a38d72b55fb10827ef191ede464129b88fad`:

1. `Test-Change: .claude/hooks/tests/close-attempt-records.test.ts plan.md criterion 3 — bound-termination preservation and recordTermination binding cases added`
2. `Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts plan.md criteria 1 and 3 — close-then-advance and retry-not-excused cases added`
3. `Test-Change: .claude/hooks/tests/stop-excluded-worker.test.ts plan.md criteria 1-4 — session-ended close success, refusal, identity and flag cases added`

All three paths match the installed akrogon `src/test-files.ts` rule. Their cited criteria justify the additions and fixture environment change. Existing assertions and cases were not deleted or weakened.

## Documentation and live surface

Opened `docs/reference-index.md`, the hooks/workflow AREA pages, hooks README, validation docs, and phase-lifecycle docs. The changed hooks AREA line describes the intended attempt binding, but F1 shows a writer can bind the wrong attempt. No additional documentation Fix is needed apart from correcting that behavior. The cited directory-membership lesson history accurately describes the old fixed-list gap; this diff re-lists directories at each sample.

One root-relative listing covered every source/doc path named by the changed AREA, resolving its abbreviated module references to their actual infrastructure/scripts paths. All exist. `.spec/` and `.spec/orchestrator/.hook-state.json` are absent in this checkout and identify generated consumer state, not missing repository sources.

Listing and final source/head evidence, read back with `akrogon log`:

`check b-final-inspection: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/dead-session-close/implementation/check-b-final-inspection-1793714879898-9155.log`

Live `/tmp/claude-1000/<project-slug>/<session>/tasks/*.output` paths confirmed the task-directory layout used by the new CLI. Holder proofs used real processes, not mocked `/proc` reads.

## Nits and operator actions

None. Both findings are locally repairable product defects. Requested destination: `check.repair`, verdict `fix`.

## 2026-11-03 check.repair

Started from reviewed head `ab2c97db0204ce23e6fe727f4c51eb935644d301`. Repaired head: `b2cbd2232d3e3119a949a77802e57a58a08b2f7c`. Read both initial reviews. All three Fixes are repaired locally, with one reproduction test per Fix and separate test/product commits. No brief, design, existing test expectation or proof command was changed. Added the required implementation-note line for the evidence-retention and normal-confirmation steps the design requires.

### A-F1: nested caller project slug

Test commit `265cc8ee2b8fb8b8fe688a8eba5a023f63bd4319`; fix commit `8a408c04f6f407db01ecd5f3c4f2f51d6d789b17`. The task-directory lookup now takes the project component from a Claude projects path, including agent-lane transcripts, while retaining the existing handling of other transcript paths. The real CLI reproduction derives its nested caller path with the existing `deriveAgentTranscriptPath` helper.

- `check repair-a-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/dead-session-close/implementation/check-repair-a-f1-red-1793715037508-143695.log`
- `check repair-a-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/dead-session-close/implementation/check-repair-a-f1-green-1793715046161-151389.log`

Before: `TASK_DIR_MISSING` under `subagents/`. After: close succeeds with killed evidence.

### B-F1: confirmation across a replaced attempt

Test commit `ec2b5aee23afcf27c632f08be660df712918f1fb`; fix commit `3c0cff16c5b24c3abfb428f273369684a74d88e0`. Normal confirmation supplies the checked dispatch's attempt identity. `recordTermination` checks that explicit identity under its mutation lock and returns false on replacement, before changing the ledger. The CLI maps rejection to `STOP_EXCLUDED_ATTEMPT_REPLACED`.

The caller search found only this production `recordTermination` caller. Existing direct test writers retain their current binding semantics, and the session-ended writer already guards its own mutation. The regression starts the real normal CLI, admits B while A is waiting, then checks rejection, byte-identical state and B's exit-3 running result.

- `check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/dead-session-close/implementation/check-repair-b-f1-red-1793715102751-209869.log`
- `check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/dead-session-close/implementation/check-repair-b-f1-green-1793715131594-219046.log`

Before: A's confirmation succeeded across B's admission. After: no termination is published and B remains unconfirmed.

### B-F2: retained unclaimed shell evidence

Test commit `d7b039a5d49d4d5775c7bdd30df2769f31d71b7a`; fix commit `782be12a15bd50631a4d4b02af49248012e833c8`; fixture chronology refinement `b2cbd2232d3e3119a949a77802e57a58a08b2f7c` ages the dispatch as well as its ledger, and all criterion proofs were rerun afterwards.

Lifecycle retention now follows `unbound_agent_id` alongside bound and caller identities. A missing worker lifecycle ledger refuses with `STOP_EXCLUDED_WORKER_UNRESOLVED` instead of implying zero launched shells, covering state whose evidence was already pruned. The one regression uses the real pruning/recording APIs, proves refusal and byte-identical state while a real child holds the shell output, proves refusal for an already missing ledger, and succeeds after restoring evidence and releasing the holder. No-shell and never-forked existing cases still pass.

- `check repair-b-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/dead-session-close/implementation/check-repair-b-f2-red-1793715150916-229867.log`
- `check repair-b-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/dead-session-close/implementation/check-repair-b-f2-green-1793715213467-265304.log`

Before: the CLI closed while the shell output was held. After: it refuses the held output, and refuses absent evidence without writing.

### Current-head verification

All cited logs above and below were read back through `akrogon log`. Targeted expected-red runs reproduce the leaf's defects, so no unrelated-red retry or base filing applies. The planned proofs below were written before this repair pass and run unchanged, with the configured locked install performed first. Their test invocations contain no filtering.

- `check dead-close-c1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/dead-session-close/implementation/check-dead-close-c1-1793715405130-384879.log` — 150 pass. Includes criterion 2's refusal/no-shell cases in the same file.
- `check dead-close-c3: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/dead-session-close/implementation/check-dead-close-c3-1793715383316-357592.log` — 163 pass.
- `check dead-close-c4: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/dead-session-close/implementation/check-dead-close-c4-1793715404381-384874.log` — 43 pass.
- `check repair-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/dead-session-close/implementation/check-repair-typecheck-1793715269353-281692.log` — hooks typecheck. The subsequent change was one fixture timestamp line, not product code.
- `check repair-related: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/dead-session-close/implementation/check-repair-related-1793715290480-284496.log` — 52 pass across lifecycle-prune, unit-outcome-spine and retirement-retry, covering the changed ledger writers' existing consumers.

All test commits carry `Test-Change` trailers citing their review finding and real input source. The repair adds only the three reproduction cases. No existing test was removed or weakened. Each holder/confirmation child is awaited and cleaned up by its process handle, and fixture cleanup is owned by the existing test teardown. No temporary helpers or live resources were retained. The worktree is clean and the repair diff has no whitespace errors.

Handed to A: none. Operator actions: none. No reusable Nit is retained by B. A's nonblocking observations did not require a product change in this repair.

The first merge request refused with `No green leaf verify receipt` and requested `akrogon verify` on this commit. Ran that command explicitly: `verify leaf b2cbd2232d3e3119a949a77802e57a58a08b2f7c: green`, exit 0. This ran the configured leaf checks only, with no merge checks. Retrying the merge request with its completed green receipt.
