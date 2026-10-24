# Slot B review

Date: 2026-10-20
Phase: check.review (initial, blind)
Base: da7b10fd55d7bda680e2c254bc726812ae964cf3
Reviewed head: ff266ff57c0dd620fcc8c99f7663bcdc0e675810
Verdict: fix

Read brief, design, full plan, implementation report, ponytail guidance and live implementation. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. Working tree was clean. The two commits after the reported proof head 0157d888c change commit messages only, so those proofs remain current for their tested inputs.

## Fixes

### F1: A recorded handback bypasses unknown offer evidence

Location: `.claude/hooks/infrastructure/hook-state-tracking.ts:1195`, plus `.claude/hooks/tests/subagent-stop-handler.test.ts:607`.

The entire unknown-evidence check is inside `if (entry?.handback === undefined)`. Once the ledger has a handback, an absent, malformed or foreign-attributed transcript can produce a terminal stop even though `resolveHandbackOffer` returned unknown. The live handler records that terminal event and completes the dispatch, and a held stop retains that terminal verdict. Suspended replay calls the same rule and has the same bypass.

Criterion 6 explicitly requires missing, unparseable or unattributable evidence to suspend the stop and replay to identify unreadable handback evidence. The binding design also says unknown stays suspended, without a handback exception. A successful handback does not establish that the transcript is readable or correctly attributed. The realistic entry point is the host's SubagentStop after a delivered handback when its transcript cannot be read or parsed.

Trace: `check review-B-arrival-trace: 0 implementation/check-review-B-arrival-trace-1792449382900-2871067.log` shows the conditional. Re-ran the implementation's own `delivery-pinned-error` case through the real handler: `check review-B-unreadable-handback: 0 implementation/check-review-B-unreadable-handback-1792449382779-2870927.log`. It passes assertions that a corrupt transcript plus a ledger handback returns completed, sets completed_at, closes the window and releases the slot. This is positive evidence of the wrong behavior, not evidence that criterion 6 passes.

Repair: require a known offer resolution independently of handback presence, then require a handback only for offered. Correct the existing corrupt-transcript expectation to the locked unknown/suspended contract and cover the unparseable/missing/foreign cases with a handback present at the handler/replay boundary. The expectation correction belongs to A under the repair exception. The Test-Change citation for this fixture addition does not justify overriding criterion 6.

### F2: Known offer states bypass the existing terminal arrival wait

Location: `.claude/hooks/posttool/subagentstop-skill.ts:81-89,134` (deleted terminal-path wait).

The only remaining call to `waitForForkComplete` runs when offer state is unknown. A well-formed transcript with earlier offer evidence, or no offer evidence, resolves offered/not-offered even when its final assistant message or successful handback result has not flushed yet. A bound terminal stop then calls completeDispatch immediately. `buildForkEvidence` sees incomplete-transcript and the completer defers progression/releases the slot, although the closing entry could arrive within the normal wait budget. This is the existing live host transcript-flush race, documented in the reader and held-stop drain, not a new input format. The held-stop drain still waits, so the same stop also behaves differently depending on receipt ordering.

Plan D4 explicitly preserves the existing terminal-path wait and adds an unknown-only retry before judgment. The implementation deletes that preserved wait. Brief criterion 1 and binding design retain arrival checking for the not-offered branch. A known offer state proves obligation, not transcript arrival.

Trace: `check review-B-product: 0 implementation/check-review-B-product-1792449348111-2854737.log` shows the deletion; `check review-B-boundaries: 0 implementation/check-review-B-boundaries-1792449360446-2860055.log` shows the arrival reader/poller and unchanged drain wait; `check review-B-arrival-trace: 0 implementation/check-review-B-arrival-trace-1792449382900-2871067.log` shows the remaining unknown-only call and existing lagging-transcript case. `skill-completion.ts:364` creates deferred progression for unverified effort. The existing effort-e case leaves the transcript permanently incomplete and cannot detect removal of the wait.

Repair: restore the terminal-path arrival wait before completeDispatch, retaining the earlier unknown retry and zero-wait suspended path. Add a boundary regression where a well-formed known-state transcript receives its closing entry from another process within the wait budget and verifies in that stop. Correct the report's claim that known terminal stops deliberately do not wait, which contradicts plan D4.

## Verification

Reviewed kept logs with `akrogon log`:

- Planned fork proof: `implementation/check-skill-fork-terminal-tests-1792449237550-2711004.log`, 19 pass, 0 fail. Covers the recorded p6/p10/p11/p12 boundaries, signal variants, attribution, frozen held-stop evidence and missing-path case. Does not cover F1 with a handback or F2's delayed closing entry.
- Planned replay proof: `implementation/check-skill-phase-advance-replay-tests-1792449245250-2730300.log`, 37 pass, 0 fail. Covers the three replay branches, final-message reconstruction and HALT/failed-report vetoes. Unknown-evidence cases lack a ledger handback.
- Red proofs: `implementation/check-skill-fork-terminal-tests-1792447620695-1542321.log` (7 fail) and `implementation/check-skill-phase-advance-replay-tests-1792447660912-1574139.log` (4 fail). Include the auto p11 regression, offered-without-handback, unknown evidence and replay message cases. Some individual baseline legs already pass, as allowed in the plan.
- Required cheap check: `implementation/check-cheap-1792449281853-2742284.log`; implementation records green akrogon verify at 0157d888c. No code or proof-input changes followed that head. No need to repeat the full check set during this review.
- Review dependency setup: `check review-B-setup: 0 implementation/check-review-B-setup-1792449382404-2870803.log`, under the install lock. The focused F1 diagnostic ran afterward. It deliberately selects an existing case to inspect its behavior and does not replace a planned proof or required check.

No planned proof command was corrected or skipped. Existing green evidence remains current, but it does not establish the two missing outcomes above. No live model operation or grant is required.

## Docs and paths

Opened `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, `.claude/docs/validation.md` and `docs/reference-index.md`. The changed ledger bullet describes the new offer-evidence input correctly. Checked every path named in AREA in one command from the repository root, resolving the two local infrastructure basenames: `check review-B-area-paths: 0 implementation/check-review-B-area-paths-1792449368235-2864242.log`. All exist, including See also targets. No dead-pointer finding. The unchanged SubagentStop file header still describes auto-mode obligation, but it is not a separate blocking finding.

## Test-Change trailers

Listed from base..HEAD and judged using `/home/ivan/Work/infra/akrogon/src/test-files.ts`:

1. d929b09d: `Test-Change: added failing tests for the handback offer-evidence rule, retargeted p11 to the not-offered recording contract, and replaced synthetic worker transcripts with the committed recordings`. Source: criteria 1-6 and design's recording/fixture adaptation. The later per-file citations clarify this broad trailer.
2. 0157d888c: `.claude/hooks/tests/checkpoint-skip.test.ts recordHandback added to defaultStopEvidence so offered workers hold the ledger handback their transcript shows`. Source: fixture's successful handback tail and offered-worker contract. Existing checkpoint assertions remain.
3. 0157d888c: `.claude/hooks/tests/fork-terminal-stop.test.ts recorded transcripts replace synthetic ones, replayed under real session ids; new criterion tests for the offer-evidence rule`. Source: criteria 1-6 and locked fixture adaptation. Context-delivery expectation change is explained by plan D8 and the actual pre-fingerprint recordings.
4. 0157d888c: `.claude/hooks/tests/foundation-split-acceptance.test.ts recordHandback before the worker stop so the offered transcript's handback sits on the ledger`. Source: real receipt contract and fixture handback tail. Existing acceptance assertions remain.
5. 0157d888c: `.claude/hooks/tests/phase-advance-replays.test.ts synthPinnedTranscript ending variants, offer/event fields on seeded stops, new replay legs; defaultStopEvidence emits not-offered transcripts`. Source: criteria 1, 6, 7 and not-offered final-message contract. Existing replay veto regressions remain.
6. 0157d888c: `.claude/hooks/tests/session-lease-replay.test.ts recordHandback in stop() matching the verified fork transcript's handback tail`. Source: verified transcript fixture's delivered handback. Lease assertions remain.
7. 0157d888c: `.claude/hooks/tests/subagent-stop-completion.test.ts runHandbackReceipt lifecycle receipt emitted before each offered worker stop`. Source: recorded host receipt shape and offered-worker contract. Exercises real lifecycle adapter.
8. 0157d888c: `.claude/hooks/tests/subagent-stop-handler.test.ts recordHandback before stops with delivered-handback transcripts; empty transcripts for not-offered unreadable variants`. Fixture alignment generally follows the new obligation contract, and missing-path replacements are supported by criterion 6. The corrupt-transcript case's addition conflicts with the unknown-evidence contract and is included in F1.
9. ff266ff: `.claude/hooks/infrastructure/effort-evidence.ts rebased onto da7b10fd5; main edited the file since the frozen record, merged content is the leaf resolver applied on the new base`. This is a product file, not a test file under the actual path rule. The trailer provides no extra test-change authority and causes no behavioral defect.

No lessons were removed. No operator actions. No reusable Nit is held for this pass.

## check.repair — 2026-10-20

Read both initial reviews for `ff266ff57c0dd620fcc8c99f7663bcdc0e675810`. A has no Fixes. B's F1 and F2 are the full repair set. Final repaired head: `60ca346293f200e0f6928132e8c15f777347a9f0`; repository base unchanged at `da7b10fd55d7bda680e2c254bc726812ae964cf3`. No refresh/rebase and no design or plan changes.

F2 repaired: `99d13a9e23743e6d64216910c81600b3ad428cd9` commits the one reproduction test first, with a per-file Test-Change trailer citing the live host closing-entry flush race and plan D4/criteria 1-2. `60ca346293f200e0f6928132e8c15f777347a9f0` restores the terminal-path wait before completeDispatch (originally `d7c4356cc62eff4aecb75b29bf205d71f47c55ab`, amended only to add a citation). The shared arrival helper and unchanged held-stop drain already provide this behavior, so no new helper or dependency is needed. The implementation report's contradictory known-limitation line is corrected.

The synthetic handler-boundary case appends its final assistant entry from a separate process after 300ms, within a 2000ms arrival budget. It fails before the fix with expected verified / received unverified and passes afterward with verified evidence and no deferred progression. The child process's exit is awaited and checked; the existing test afterAll cleans its temporary transcript root.

Kept proof lines (paths relative to this leaf, each log read back through akrogon log):

- `check repair-B-setup: 0 implementation/check-repair-B-setup-1792449498849-2910151.log` — configured install under the lock, before dependency-using proofs.
- `check repair-B-F2-red: 1 implementation/check-repair-B-F2-red-1792449499326-2910217.log` — reproduction on unrepaired product.
- `check repair-B-F2-green: 0 implementation/check-repair-B-F2-green-1792449511319-2912598.log` — identical reproduction after repair.
- `check repair-B-fork-terminal: 0 implementation/check-repair-B-fork-terminal-1792449539162-2914133.log` — planned full fork proof, 19 pass.
- `check repair-B-phase-replays: 0 implementation/check-repair-B-phase-replays-1792449528471-2914139.log` — planned full replay proof, 37 pass.
- `check repair-B-stop-handler: 0 implementation/check-repair-B-stop-handler-1792449534428-2914131.log` — full changed test file, 24 pass.
- `check repair-B-final-diff: 0 implementation/check-repair-B-final-diff-1792449558147-2948120.log` — clean worktree and only the F2 reproduction plus restored wait committed after the reviewed head.

Both planned commands were written before B's repair and pass on its committed head. All done-criterion command groups were rerun because they exercise the changed handler; no proof-command correction, skip or filter was used for those full proofs. The focused red/green command is additional bug evidence only. The earlier `repair-B-patterns` inspection exited 1 because its final rg found no AGENTS.md files; it was not a test or configured check failure. No operator actions or reusable Nits are held. No merge_checks were run.

Required `akrogon verify` completed green on `d7c4356cc62eff4aecb75b29bf205d71f47c55ab`: leaf receipt `3e070ace-7802-4512-bd4a-9f5f8bcfd849`, setup 0, cheap exit 0, end `2026-10-19T22:39:33.631Z`. The receipt names `implementation/check-cheap-1792449573630-2930939.log`, read back with akrogon log. Confirmed the receipt's head/scope/completion/exits with `check repair-B-verify-result: 0 implementation/check-repair-B-verify-result-1792449635592-3027393.log` (also read back). Final diff is clean and passes git diff --check. F2 is repaired and verified; F1 remains open for A, so this pass requests check.fix rather than merge.

The first phase attempt refused because the frozen-file guard also requires a Test-Change citation for product file `.claude/hooks/posttool/subagentstop-skill.ts`. Amended only the fix commit message, citing B-F2, live stop/closing-entry ordering and plan D4: `check repair-B-F2-citation: 0 implementation/check-repair-B-F2-citation-1792449659664-3042579.log` (read back). Final head is `60ca34629` and its tree remains `6f4c1366ee7a816546f8e2bf86a909d388912035`. `akrogon verify` on that head exited 0 and reused receipt `3e070ace-7802-4512-bd4a-9f5f8bcfd849` for the identical tree. No proof inputs changed after their green runs.

## Handed to A

- F1: repair the unknown-offer bypass even when a ledger handback exists and update `subagent-stop-handler.test.ts`'s corrupt-transcript completion/release expectation to criterion 6's suspended result; exception: correction of an existing test expectation. Use the existing handler/replay runners to cover missing, unparseable and foreign-attributed evidence with a recorded handback. No missing proof machinery or new live action is involved.

## check.review re-check — 2026-10-20

Verdict: **ready**.

Prior reviewed base/head: `da7b10fd55d7bda680e2c254bc726812ae964cf3` / `ff266ff57c0dd620fcc8c99f7663bcdc0e675810`.
Handed-off base/reviewed head: `19818e28b6057914028b84262b69d1527ba8e926` / `bf63db0292fd66a23591b75dae3754b50191bcb4`.

Computed the required range-diff myself: `git range-diff da7b10fd55d7bda680e2c254bc726812ae964cf3..ff266ff57c0dd620fcc8c99f7663bcdc0e675810 19818e28b..bf63db029`, kept as `check recheck-B-range: 0 implementation/check-recheck-B-range-1792450298552-3457105.log` and read back. All five original leaf commits compare equal. Four added commits are the B-F2 test/fix and A-F1 test/fix. Reviewed those four commits, including A's duplicate-stop handling; main's satellite/provider/Formspark changes are outside the repair scope. The B-F2 hooks changes compare byte-identical before and after the rebase.

F1 resolved by `f7a4dcdca` and `bf63db029`: unknown/missing offer resolution suspends independently of ledger handback presence. The corrected handler cases retain the slot/window and leave completed_at unset for absent paths, missing files, non-object transcript lines and foreign offer signals. The replay cases include a ledger handback and still report unreadable evidence. These expectation corrections follow criterion 6 and the binding unknown/suspended decision. The duplicate-stop branch preserves an already-terminal worker's obligation without a later start, while shell/child checks remain outside that branch. Existing duplicate-stop and resumed-child regressions pass.

F2 remains resolved by rebased commits `495bceff9` / `02a3a9072`: terminal completion waits for transcript arrival, and the delayed closing-entry reproduction passes in the latest handler run. The earlier Handed to A item is now closed. No new repair-introduced Fixes or Nits are held.

### Current evidence

Read the following kept logs with akrogon log:

- `implementation/check-fix-F1-red-handler-1792449969929-3212244.log`: all four F1 handler variants fail on the unfixed product, expected suspended but completed.
- `implementation/check-fix-F1-red-replays-1792449972507-3218221.log`: the handback-present unreadable replay fails before repair.
- `implementation/check-fix-F1-post-rebase-1792450243539-3399495.log`: 27 handler tests pass on the handed-off head, including F1 variants, the duplicate-stop contract and B-F2 arrival reproduction.
- `implementation/check-fix-F1-green-replays-1792450105786-3271903.log`: planned full replay command, 37 pass.
- `implementation/check-fix-F1-fork-terminal-1792450127911-3274784.log`: planned full fork-terminal command, 19 pass.
- `implementation/check-hooks-selftest-1792450218244-3287519.log`: 4385 pass, 0 fail.

The full planned fork/replay runs follow the final product/test changes. Their inputs did not change in the rebase: the new main commits touch no hook implementation, harness, fixture, package configuration or lockfile. Verified the changed paths and rebase history in `check recheck-B-proof-inputs: 0 implementation/check-recheck-B-proof-inputs-1792450324782-3485928.log`, read back. No proof-command correction, filter or skipped planned check is needed. No additional test rerun is justified by this read-only re-check.

Required verification has a completed green leaf receipt on the exact reviewed head: `2fba7f67-d88e-4f28-9956-ba494f1ce330`, tree `68e853ebd222840dbf3906bb3ab143094623493f`, setup 0 and cheap exit 0, ended `2026-10-19T22:51:17.341Z`. Read `implementation/check-cheap-1792450277339-3427493.log` and confirmed the receipt with `check recheck-B-receipt: 0 implementation/check-recheck-B-receipt-1792450343715-3499596.log`, also read back. No known-red exception is involved.

### Repair Test-Change trailers and docs

Original trailers retain their initial judgments because range-diff shows their commits unchanged. Additional trailers:

1. `495bceff9`: `.claude/hooks/tests/subagent-stop-handler.test.ts` cites B-F2's real SubagentStop/closing-entry flush race and plan D4/criteria 1-2. Adds the one delayed-arrival reproduction without changing an old expectation.
2. `02a3a9072`: `.claude/hooks/posttool/subagentstop-skill.ts` cites the same race and plan D4. Product-file citation required by the frozen-file guard, outside src/test-files.ts's test-path rule.
3. `f7a4dcdca`: `.claude/hooks/tests/subagent-stop-handler.test.ts` cites B-F1/criterion 6 for the suspended-contract variants. The removed completion/release expectation contradicted the locked unreadable-evidence outcome.
4. `f7a4dcdca`: `.claude/hooks/tests/phase-advance-replays.test.ts` cites B-F1 to add a ledger handback while retaining the unresolved expectation. This reproduces the original bypass through the actual CLI.
5. `bf63db029`: `.claude/hooks/infrastructure/hook-state-tracking.ts` cites B-F1's independent known-resolution requirement. Product-file citation, not a test change under the path rule.

Opened the existing hooks AREA and README. No documented behavior or AREA path changes in the repair diff, so the original live path-listing evidence remains applicable. No lessons were removed, no reusable Nit is held, and no operator action is open. `check recheck-B-clean: 0 implementation/check-recheck-B-clean-1792450360425-3507526.log` confirms a clean worktree, passing diff whitespace checks and the reviewed head; read back. Request merge with verdict ready.
