# Review B: fork-terminal-stop

Date: 2026-10-17. Phase: check.review. Verdict: **ready**.

Base: `916a0e59b5f0fe6819f6a55d217bc443bb12a777`
Reviewed head: `7d046d48f51d0123bc0ce6f40b1d8041d7ee944e`

## Findings

No Fixes, Nits or operator actions. Reviewed independently without reading A's review. No leaf positions-B.md or rebuttal-B.md exists.

The implementation satisfies the nine brief outcomes: auto handback gating, own-shell gating, recursive child lifecycle checks, non-auto completion, held-stop drain, latest suspension evidence, transcript arrival completeness, handback report refusal and idempotent dispatch completion. The ledger evaluates each stop under the state lock. A child's stop does not complete its parent. A later start invalidates that child's previous terminal event for subsequent parent stops. Suspended dispatches do not enter completeDispatch. Both completion paths supply the successful handback's input report, and refused handbacks do not overwrite it.

Reviewed TaskStop and reconciliation argument updates against the explicit exclusions. Neither adds terminal authority to SubagentStop. Reviewed strict-state preservation and the ledger pruning call. No dependencies, runner configuration, planned tests or checks were skipped or disabled.

## Verification

- E1: `check forkstop-plan-tests: 0 implementation/check-forkstop-plan-tests-1792268470744-3182409.log`. Reran the plan's complete criterion command on the reviewed head: 12 pass, 0 fail. Read the log back with akrogon log. Covers p6/p10/p11/p12, missing child listing, both drain outcomes, actual transcript endings, cut transcript, model refusal, HALT report and later stop. Existing effort-mismatch handler cases also pass in E2.
- E2: `check review-B-selftest: 0 implementation/check-review-B-selftest-1792268509581-3163393.log`. Reran the report's checkout-guard command with `PATH="$PWD/node_modules/.bin:$PATH"` to select the installed project Bun. 3810 pass, 0 fail across 273 files, including the runtime-pin case. Read the log back. This resolves the report's supplemental run failure under global Bun revision c6da4a4d3. This is an environment correction, not a known-red exemption or an inconsistent result under identical runtime conditions.
- E3: `akrogon verify` exited 0 and reused receipt `a4549ecb-b8d1-4f77-97ba-dae4464657de`, tree `9db511d71603c07a5fe0a1a29f2fadc39dc16564`. Read its kept cheap log, `implementation/check-cheap-1792268380400-3050680.log`, with akrogon log. The final trailer-only commit changes no tree content after that receipt. The printed required cheap check is green. No merge_checks were run.
- E4: `check review-B-fixture-integrity: 0 implementation/check-review-B-fixture-integrity-1792268470923-3183576.log`. All eight committed transcript fixtures are byte-identical to the decompressed authoritative probe recordings. Read the kept log. Read EVIDENCE.md and traced the receipt fields against the recorded p12 Agent launch. Synthetic completion transcripts and synthetic payload mutations are labelled in the criterion tests.
- E5: Read plan-stage log `implementation/check-forkstop-plan-tests-1792267386690-824127.log` with akrogon log: 11 fail, 1 pass before implementation. Missing lifecycle scripts and the old completeness proxy cause the failures. The pre-existing p11/p12 end_turn acceptance case was already green and is re-proven in E1 under the new implementation.
- E6: `check review-B-final-state: 0 implementation/check-review-B-final-state-1792268521007-3246699.log`. Reviewed head unchanged, worktree clean, and no package/lockfile/test-runner configuration change. Setup used the configured frozen installation under the install lock before dependency-using proofs (`check review-B-setup: 0 implementation/check-review-B-setup-1792268461189-3163233.log`).

## Documentation and paths

Opened docs/reference-index.md, .claude/hooks/AREA.md, .claude/hooks/README.md and .claude/workflow/orchestrator.md. The changed AREA ledger description matches the shared rule and its consumers. No additional documented operator behavior changes are needed for this internal completion change.

`check review-B-proof-audit: 0 implementation/check-review-B-proof-audit-1792268497350-3223990.log` lists AREA paths from the repository root, resolving the explicitly contextual infrastructure and test-harness references. Read the log back. Every source/config/doc path exists. `.spec/orchestrator/.hook-state.json` is absent in this clean checkout, as expected for runtime-generated state. `<module>.test.ts` is a naming pattern, not a missing file. No dead-pointer consequence was found.

## Test-Change trailers

Inspected the path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts` and trailers in base..HEAD (`check review-B-context: 0 implementation/check-review-B-context-1792268416694-3135847.log`). The initial test commit adds new files and needs no existing-file trailer. The implementation commit carries this combined trailer:

```text
Test-Change: .claude/hooks/tests/subagent-stop-handler.test.ts .claude/hooks/tests/subagent-stop-completion.test.ts .claude/hooks/tests/session-lease-replay.test.ts .claude/hooks/tests/checkpoint-skip.test.ts .claude/hooks/tests/foundation-split-acceptance.test.ts .claude/hooks/tests/phase-advance-replays.test.ts .claude/hooks/tests/effort-evidence.test.ts .claude/hooks/tests/effort-evidence-reconcile.test.ts .claude/hooks/tests/effort-failures.test.ts: design.md completeness criterion now reads the handback-result tail or last-message equality instead of stop_reason=end_turn; fixtures representing finished runs carry the recorded closing exchange and count assertions follow it
```

The final commit records these per-file citations:

```text
Test-Change: .claude/hooks/tests/checkpoint-skip.test.ts fork transcript gains the recorded handback tail so the finished run stays complete under the arrival-equality rule
Test-Change: .claude/hooks/tests/effort-evidence-reconcile.test.ts completed forks append the handback tail; seeded lag records carry lastAssistantMessage null matching legacy records
Test-Change: .claude/hooks/tests/effort-evidence.test.ts fork input carries the recorded last message; the closer appends the held message text
Test-Change: .claude/hooks/tests/effort-failures.test.ts fork evidence carries the recorded last message; the syncfork case passes null so its tool_use tail stays unverified
Test-Change: .claude/hooks/tests/fork-terminal-stop.test.ts p12 expectations correct: unbound child and grandchild stops are held, not suspended, while their verdicts land on the ledger
Test-Change: .claude/hooks/tests/foundation-split-acceptance.test.ts fork transcript gains the recorded handback tail so the finished run stays complete under the arrival-equality rule
Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts end_turn fork transcripts gain the handback tail and the completed append writes the closing exchange; the tool_use fixture stays open
Test-Change: .claude/hooks/tests/session-lease-replay.test.ts verified fork transcript gains the recorded handback tail
Test-Change: .claude/hooks/tests/subagent-stop-completion.test.ts verified fork transcripts gain the handback tail; the model-mismatch call carries it with the fixture model
Test-Change: .claude/hooks/tests/subagent-stop-handler.test.ts verified and mismatch fork transcripts gain the handback tail; assistant-entry count and efforts assertions follow the extra entries
```

The arrival-fixture changes are supported by brief criterion 7, design Q1.5/R3 and the unmodified p6/p10 handback tails. Corresponding entry counts and effort arrays reflect the added assistant handback call. The p12 expectation correction is supported by design Q1.2/Q1.3 and plan D5: unbound stops are held while their independently evaluated outcomes enter the ledger. It does not weaken the worker's suspension/completion assertions. Model/effort refusal and incomplete-transcript assertions remain. E1 and E2 run after every changed test/helper on this head.

## check.repair — 2026-10-17

Input head: `7d046d48f51d0123bc0ce6f40b1d8041d7ee944e`. Repaired head: `23a0f43ec30b62dc513cbd97bca2fd0293fc6825`.

Read both reviews. A's F1 is valid and supersedes B's initial ready judgment: B missed that `received_at` describes the later hold write, not the stop's ledger position. The initial tests did not exercise the interleaving or equal timestamps.

### F1 repaired

The host stop/resume pattern in p12 can precede the caller's delayed Skill receipt. A resume between the stop and hold writes, or sharing a millisecond with the hold, was invisible to `event.at > held.received_at`. This let the real receipt drain claim and complete a resumed worker, violating plan D6 and design R1.

- Test commit `27a9595e6`: one regression at the existing real PostToolUse Skill receipt boundary, using the p10 terminal sequence plus explicitly synthetic timing for the observed p12 resume pattern. Both timing cases must leave the dispatch unclaimed and incomplete with no effort completion evidence. The commit carries a per-file Test-Change trailer citing review-A F1 and the host source. No existing expectation changed.
- Fix commit `23a0f43ec`: record the stop's event-array index inside the existing state mutation, carry it in PendingSkillStop, and inspect starts after that exact position during the drain. Missing event identity cannot authorize completion. No new clock, state store or lifecycle action. Timestamps remain observability fields.
- Searched every `noStartAfterStop` caller and `event.at >` / `held.received_at` comparison (`check repair-B-preflight: 0 implementation/check-repair-B-preflight-1792268593971-3294936.log`): only the receipt drain uses this supersession predicate. Its remaining received_at use is suspension evidence, not completion authority. Child terminality already uses ledger order. No other instance of F1 found.

### Current evidence

- `check repair-B-F1-red: 1 implementation/check-repair-B-F1-red-1792268608476-3303713.log`: on the unfixed product, the regression expected an unclaimed dispatch but observed claimed_at populated. Read back with akrogon log.
- `check repair-B-F1-green: 0 implementation/check-repair-B-F1-green-1792268629244-3315609.log`: the identical regression passes both timing cases after repair. Read back with akrogon log.
- `check forkstop-plan-tests: 0 implementation/check-forkstop-plan-tests-1792268629632-3315823.log`: the plan's full criterion command passes 13/13, including all 12 original proofs written by A. Every criterion was rerun because the shared ledger writer and drain changed. Read back with akrogon log. No source/helper/test changed after this run.
- `akrogon verify`: green on committed head `23a0f43ec30b62dc513cbd97bca2fd0293fc6825`; `verify cheap: 0 implementation/check-cheap-1792268662599-3318645.log`. Read back with akrogon log. Required checks and typechecks pass. No merge_checks run.
- `check repair-B-F1-diff: 0 implementation/check-repair-B-F1-diff-1792268633463-3318233.log`: no whitespace errors. Worktree clean after the two repair commits. Test scratch is removed by the existing afterAll cleanup.

No Handed to A items or operator actions. A's N1–N3 remain deferred and were not expanded into this repair. B holds no additional reusable Nit. Recorded the event-identity review lesson in the registered checkout's learnings/LESSONS.md and learnings/history/2026-10-17-held-stop-event-order.md, left uncommitted for the operator per the lesson rule. This is a judgment lesson, not a new unresolved fixed-pattern defect.

Repair disposition: F1 resolved, request merge.

## merge — 2026-10-17

Attempt: `c6f3c9f9-3ccd-4776-82e2-43731edbee07`. Applied stack, built on `96edc7a12f6df5e56cc28ecaf29257bc13189f80`, tested top `bfa6c4fbb5d696d7949f5aa4cef5da0a4332d1d7`. Members: gate-input-sources (`4c8f045cfcfb42d3bd3a01fe184932783b760531`) and manual-phase-close (the top). Holder's pre-stack reviewed head: `23a0f43ec30b62dc513cbd97bca2fd0293fc6825`.

The worktree started clean at the assigned top. No fetch, rebase, code edit or commit by B in this stack pass. Read the holder's brief, design, plan, implementation report and both reviews. F1 is repaired as recorded above. Read both completion-owner ISSUE.md indexes and every leaf brief under dispatch-records and walk-resume before the merge call (`check merge-B-completion-context: 0 implementation/check-merge-B-completion-context-1792269185730-3653275.log`).

`akrogon verify --attempt c6f3c9f9-3ccd-4776-82e2-43731edbee07` exited 0 on the assigned top. Result: `verify verify: 0 implementation/check-verify-1792269949510-3635801.log`; `verify merge bfa6c4fbb5d696d7949f5aa4cef5da0a4332d1d7: green`. Read the kept log back with akrogon log. The configured merge check ran framework:verify, including the cheap checks it covers, hooks and browser suites. No advisory failures. No stopped run or known-red exemption used. The storefront evidence tests account for the long run, with individual browser cases taking about 52 seconds and the paired-capture case about 103 seconds.

The initial attempt to locate an owner brief.md/epic.yaml found neither because these groups use ISSUE.md indexes. The subsequent completion-context read used those real indexes and their leaf briefs. Early progress inspection followed a different run's temporary log; process/fd inspection then identified this attempt's own output and confirmed its passing storefront progression. Neither diagnostic affected the verified head or the merge receipt.
