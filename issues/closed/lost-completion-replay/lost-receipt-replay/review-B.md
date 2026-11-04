# Review B: lost-receipt-replay

Date: 2026-11-02
Phase: check.review
Base: `77d0836490f841a920ef43354aa61ca44815a096`
Reviewed head: `7d6493b9b681305d950595ec5d7c1e5241ce8891`
Verdict: **fix**

## Findings

### B-F1 — Expired direct attempts are replaced during the exact-attempt bind

Location: `.claude/hooks/infrastructure/hook-state-tracking.ts:945` through the call to `bindDispatchAgentInState` and the subsequent claim.

Realistic source: an operator runs the exact replay selector for an admitted direct-mode fork whose receipt write was lost, more than 60 minutes after admission. `pretool-skill.ts` calls `openDeclaredOutputAuthority` for direct handoffs too, preserving the tool id, transcript, pin, baseline and work identity. `readHookState(true)` does not expire that record, so the CLI can select it. Expiry is lazy and is evaluated by the bind helper on the next mutation. No invalid receipt or malformed state is needed.

Trace: the new mutation checks the old record's identity at lines 921–924, then calls `bindDispatchAgentInState`. That helper treats the direct record as expired (`skillDispatchExpired`, lines 480–491), sets `existing` to undefined (lines 758–760), and takes its creation branch (lines 831–852). The new mutation accepts the replacement as `bound`, claims it, and returns success. The CLI mirrors only agent/task/fork/claim fields onto the old snapshot and completes using that snapshot.

Consequence today: replay silently changes `opened_at` and destroys the live record's `log_path`, `expected_pin`, baseline, work identity and transcript positions. It marks the replacement passed using the old attempt's proof. The saved selector no longer identifies the live record, and the completion loses its admission evidence (`frozen_error: baseline-missing` in the reproduction). This breaks design decision 4 and plan D1/D7's exact-attempt and admission-pin contracts.

Concrete CLI reproduction: copied the existing test harness into a temporary file outside the worktree, used real PreToolUse admission with a direct-mode handoff, appended the host-format fork receipt, and used the real stop hook to create the held terminal stop. Wrote a valid no-unit facts log (`units: []`). Advanced only the admission age past the TTL by subtracting 3,600,001 ms from `opened_at`, then ran the exact CLI selector. This models elapsed time without waiting an hour. The assertion that the attempt identity remains unchanged failed:

```text
CLI exit: 0; recheck-completion: step 'test-lrr-haiku' completed
before.opened_at: 1793648411443
after.opened_at:  1793652011532
after.log_path: ""
after.frozen_error: baseline-missing
after.completion_outcome: passed
```

Evidence: `check review-b-expired-attempt: 1 implementation/check-review-b-expired-attempt-1793652011549-261639.log`, read back with `akrogon log`. Earlier scratch runs reached the same identity replacement but had invalid log facts. The cited final run has valid facts and reaches passed completion. The temporary test and its sandbox were removed. No product file was edited.

Required repair: the checked mutation must bind the exact record it validated or refuse without replacing/claiming it. Keep the shared receipt bind rule, while preventing its expired-record creation behavior from retargeting replay. Add a reproduction test that fails on this head and passes after repair.

### B-F2 — Criterion 2's after-read competing-completer outcome has no proof

Location: `.claude/hooks/tests/lost-receipt-replay.test.ts:689`–724 and the criterion 2 proof mapping in `plan.md` / `implementation/report.md`.

Blocking criterion: brief criterion 2 explicitly requires another completer's claim or completion landing after the read to stand unchanged, with recheck adding nothing. The new mutation implements a guard for this at `hook-state-tracking.ts:926`–929, but no planned test exercises that state transition.

The sequential test completes before the next CLI starts. Its concurrent pair launches two recheck CLIs, whose reads, judgments and claims serialize inside `withLeaseLock` (`recheck-completion.ts:837` onward). The loser re-resolves an already passed record and refuses at eligibility. Neither leg puts a claim/completion between a judged read and `bindAndClaimDispatchAttempt`. The test asserts a passed outcome, not preservation of the other completer's claim/completion. The unchanged promotion concurrency test uses the same serialized CLI pattern. Thus these tests do not catch removal of the new race guard, despite the report claiming the criterion is proved.

The real competing source is `completeDispatchResult` on a live stop: it calls `claimDispatch` before progression obtains the lease. The new exact-attempt mutation's separate hook-state lock is what must protect the earlier CLI read against that claim. This is a material verification gap for a named done outcome, not a request for extra generic concurrency coverage.

Required proof: use the existing state harness and exported mutation/claim helpers to observe an unclaimed attempt, land another completer's claim and then completion in separate cases, and replay the observed identity. Assert refusal and unchanged winning timestamps/outcome, pending-stop data and completion effects. Show the case red when that guard is deliberately broken. No runner or fixture machinery is missing. This is a missing criterion case for the existing tooling, so the repair pass should hand it to A under the skill's missing-case rule.

## Verification

- Read brief, design, plan, report and skill references before reviewing the diff. Reviewed all four changed files and their live admission, bind, prune, stop, lease and completion consumers. No peer review was read or requested.
- Read the configured reference index, hooks area/README, invoke contract and orchestrator verification page. No documented behavior changed. No `AREA.md`, index, lesson, runner configuration, existing test or fixture is changed in this diff.
- Confirmed the unique authoritative leaf and clean worktree at the reviewed head. Setup succeeded through the configured install lock.
- Read back the planned red proof: `implementation/check-lrr-red-1793651284701-200141.log` reports 0 pass / 12 fail for the removed refusal and passed-sibling selection. Tests were committed before product code.
- Read back current new-test proof: `implementation/check-lrr-tests-1793651808250-249304.log` reports 12 pass / 0 fail on the final head. The test file and its helpers/fixtures have not changed since that run.
- Criterion 3's original 104-test proof preceded the final bind-helper edit. Re-ran its exact planned command on the reviewed head: `check review-b-replays: 0 implementation/check-review-b-replays-1793651946911-254704.log`, 104 pass / 0 fail, 812 assertions. Read back with `akrogon log`.
- Inspected the current-head verify receipt: run `2eae5187-e250-475e-893d-51cd78e239d9`, tree `f1c1fabcb6d6013d07a2951a0c11026f0fb30840`, setup 0 and `cheap` exit 0. Read its `implementation/check-cheap-1793651779023-239002.log` with `akrogon log`. The earlier ES2022 error was fixed by the final backward scan. No proof command was substituted, filtered or disabled. No need to repeat the configured check set.
- B-F1 is a reproduced defect caused by the new bind-and-claim call. Its red ad-hoc proof is not an unrelated/base-red failure. B-F2 is a named-outcome proof gap. No operator action or reusable Nit remains.

Supporting kept traces:

- `check review-b-context: 0 implementation/check-review-b-context-1793651833837-251774.log`
- `check review-b-diff: 0 implementation/check-review-b-diff-1793651837656-251970.log`
- `check review-b-race-contract: 0 implementation/check-review-b-race-contract-1793651948544-259551.log`
- `check review-b-receipt-row: 0 implementation/check-review-b-receipt-row-1793651901260-254347.log`
- `check review-b-final-scope: 0 implementation/check-review-b-final-scope-1793652034687-262749.log`

Paths above are relative to this leaf. Read-only lookup commands that reported nonexistent guessed paths or no search matches were corrected by following the existing index/source paths. Those are not test/check failures.

## Test-Change trailers

Target: `77d0836490f841a920ef43354aa61ca44815a096`.

`28037dc091f0ef864e17420cb98d197963a507ab`:

```text
Test-Change: .claude/hooks/tests/lost-receipt-replay.test.ts New file: lost-receipt replay proofs for criteria 1 and 2 (Tamdoma/tamdoma-framework#522).
```

Judgment: valid source and path. It is a new file covering the issue's admitted never-bound worker and required refusals. The file matches `src/test-files.ts` via the `tests` segment and `.test.ts` suffix. No existing test expectation, fixture or assertion was changed or deleted. The remaining commits contain no Test-Change trailers and touch no test paths.


## 2026-11-02 check.repair

Input head: `7d6493b9b681305d950595ec5d7c1e5241ce8891`.
Repaired head: `87e119f8df7f365fb686419b62d7a9514f803a97`.
Read both initial review files. A has no Fixes. B-F1 is repaired. B-F2 remains for A as a missing criterion case.

### B-F1 repaired

- Reproduction commit: `244ca727ad79297298f0b0dd5088250dc4feb3a3`. Adds exactly one test to the existing CLI harness. It uses real direct admission, a host-format caller receipt, a real held worker stop and a valid no-unit facts log. Advancing only the recorded admission age models a replay after the TTL. The test covers never-bound and bound-unclaimed records, asserting refusal and equality of the entire hook state, including the admission and pending stops. No old expectation or fixture changed.
- Product fix commit: `87e119f8df7f365fb686419b62d7a9514f803a97`. The exact-attempt mutation invokes the existing expiry predicate before calling the shared binder or pruning. An expired attempt refuses unchanged. This prevents both the never-bound replacement and the bound-record deletion path. Shared live receipt binding remains unchanged.
- Searched all calls to `bindAndClaimDispatchAttempt` and `bindDispatchAgentInState`. Replay has one checked-mutation caller. The other bind-helper callers are the live receipt/wrapper paths, which intentionally retain their existing create/re-dispatch semantics. No repeated repair round or other replay bind site exists.
- Added one dated implementation note to `plan.md`, referencing design Q1.4's exact-attempt and admission-pin requirement. No other plan text or design was edited.

Red proof before the product repair, on the reviewed product code plus the reproduction test:

`check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1793652181631-268779.log`

The existing 12 tests passed. B-F1 alone failed because the expired selector returned exit 0 and printed completion instead of refusing. The test was committed red before the product change.

Green proof after the product repair:

`check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1793652219908-270729.log`

All 13 tests passed, including both expiry branches, with 94 assertions. This is the exact planned file command, `bun test --isolate ./.claude/hooks/tests/lost-receipt-replay.test.ts`. The original criterion 1 and criterion 2 tests written by A pass on the repaired product, independently of B's reproduction. No test/helper/input changed after this green run.

Criterion 3 rerun after the changed hook-state input:

`check repair-b-replays: 0 implementation/check-repair-b-replays-1793652260684-272008.log`

The exact planned command over phase-advance-replays, pruned-child-replay, promotion-recheck and fork-terminal-stop passed 104 tests with 812 assertions. All three proof logs were read back with `akrogon log`.

`check repair-b-final-state: 0 implementation/check-repair-b-final-state-1793652251754-276566.log` confirms the two commits, clean code worktree and clean whitespace check. Test-Change trailer on `244ca727a` cites B-F1's real admitted direct dispatch and replay after 60 minutes, with the exact changed test path. The product commit changes three lines and no test paths. No temporary scripts, live fixtures, paid operations, new permissions or operator actions were needed.

Configured verification is deferred to the later merge move. This pass hands a missing proof case to A and therefore requests `check.fix`, which runs no `akrogon verify` or merge checks under the check.repair rule. The earlier green receipt covers the old head only and is not presented as proof for this repaired head.

### Handed to A

- **B-F2:** Brief criterion 2's after-read competing-completer outcome lacks cases. Under the check.repair missing-case exception, use the existing Bun state harness and exported claim/completion/bind-and-claim helpers to land another completer's claim or completion after an observed read, then prove recheck adds nothing and preserves that winner. Record a deliberate guard break turning the proof red. The existing runner/helpers can execute these cases, so no proof machinery is missing. Update the plan/report's proof mapping and current evidence without changing existing expected outcomes.

Disposition: B-F1 fixed, B-F2 handed to A. No operator action or reusable Nit remains.


## 2026-11-02 check.review recheck after check.fix

Prior reviewed base: `77d0836490f841a920ef43354aa61ca44815a096`.
Prior reviewed head: `7d6493b9b681305d950595ec5d7c1e5241ce8891`.
B repair handoff: `87e119f8df7f365fb686419b62d7a9514f803a97`.
Reviewed head: `0b6eeb61671547331a9dcf51123818abcdb9c1c0`.
Verdict: **ready**.

Reviewed only the repair diff since the prior reviewed head: B's expiry test/fix and A's new competing-completer test. The report records no rebase moves, and the history is a straight continuation, so no refresh range-diff is required. The A pass adds test coverage and changes no product code. No new defect was introduced.

### Earlier findings

- **B-F1 closed.** The expiry predicate runs before either the binder's creation path or pruning. The regression covers both never-bound and bound-unclaimed direct records and compares the entire state after refusal. It remains green in the current-head 14-test run.
- **B-F2 closed.** A's `0b6eeb616` snapshots the observed record/stop, lands a competing claim in one case and claim plus finalization in the bound case, then calls the real checked mutation with the stale observation. Both reject. The cases assert the winner's claim/completion/identity remains unchanged, retain the pending stop, and confirm the CLI refuses afterward. The claim-only case also checks that the unit outcome did not become complete. The test calls real state mutations and does not mock the unit under test. It covers the named after-read outcome that the original serialized CLI pair did not exercise.

The deliberate-break log is red at the first case's reason assertion: with the equality guard removed, the existing binder rejects the already-claimed never-bound record. That run does not reach the bound case. The committed bound case asserts the functional `rejected` result before checking the reason and verifies the winning timestamps/outcome, so it would catch the stale overwrite without relying on the binder's backstop. The green run reaches all 21 assertions. This is sufficient for the missing criterion case. No broader proof is claimed from the red log.

### Verification evidence

All cited logs were read back with `akrogon log`.

- `check c2k-red: 1 implementation/check-c2k-red-1793652445040-285467.log`: deliberate equality-guard break turns the new test red.
- `check c2k-green: 0 implementation/check-c2k-green-1793652451772-285697.log`: restored guard, 1 test and 21 assertions pass.
- `check lrr-tests: 0 implementation/check-lrr-tests-1793652469870-286215.log`: exact planned file command on `0b6eeb616`, 14 pass / 0 fail, 115 assertions. Includes B-F1 and both B-F2 cases. No relevant file or helper changed after this run.
- Criterion 3 retains `check repair-b-replays: 0 implementation/check-repair-b-replays-1793652260684-272008.log`: 104 pass / 0 fail. A changed only the separate lost-receipt test file, so these proof inputs remain unchanged since B's repair run.
- Current-head configured verify receipt: `52908f1c-8ef5-4a6c-8220-bd159c93b77b`, SHA `0b6eeb61671547331a9dcf51123818abcdb9c1c0`, tree `cae121a05afc163b08b762599da63a455765a4c0`, setup 0, cheap exit 0. Read `implementation/check-cheap-1793652513730-288074.log`, including completed hooks and skills typechecks. This receipt covers the current committed head, unlike the historical receipt still shown in the report's older table.
- `check recheck-b-context: 0 implementation/check-recheck-b-context-1793652538069-298610.log` and `check recheck-b-final-scope: 0 implementation/check-recheck-b-final-scope-1793652618073-300686.log`: authoritative leaf, clean worktree, repair diff/history, trailers and clean whitespace check.

No proof command was replaced, filtered or disabled. No old assertion or fixture was changed. The current-head evidence resolves the handoff, so no redundant checks were rerun. No documented behavior changed. No AREA/index, lesson, configuration or dependency changes occur in the repair. No open Fix, reusable Nit or operator action remains.

### Repair Test-Change trailers

`244ca727ad79297298f0b0dd5088250dc4feb3a3`:

```text
Test-Change: .claude/hooks/tests/lost-receipt-replay.test.ts B-F1: real direct PreToolUse admission plus lost receipt replay after 60 minutes must preserve the exact attempt and its admission evidence.
```

Valid: cites the reproduced real replay source for the added regression. No existing expectation changes.

`0b6eeb61671547331a9dcf51123818abcdb9c1c0`:

```text
Test-Change: .claude/hooks/tests/lost-receipt-replay.test.ts B-F2: missing case for brief criterion 2's competing-completer outcome ('When another completer claims or completes the record after the read, recheck adds nothing and that completer's claim and completion stand').
```

Valid: cites the exact named criterion outcome for the new cases. The path matches the installed `src/test-files.ts` rule. `87e119f8d` changes product code only and needs no trailer. Earlier trailers remain as judged in the initial review.
