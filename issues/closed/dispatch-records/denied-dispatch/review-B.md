# Review B: denied-dispatch

Date: 2026-10-17
Base: `916a0e59b5f0fe6819f6a55d217bc443bb12a777`
Reviewed head: `2e8835d1c5dce6579e198af1380862c77976a20d`
Verdict: **fix**

Initial blind review. Debate is disabled, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. No code was changed or committed.

## Fixes

### F1: The next caller overrides a known main caller's transcript identity

Location: `.claude/hooks/infrastructure/hook-state-tracking.ts:731`, `callingTranscriptPath`.

Real source: a main-session Skill call denied by the host, followed by a Skill call from a subagent of the same session. Admission stores the original main `caller_transcript_path` and leaves `caller_agent_id` absent (`pretool-skill.ts:439`). On the subagent's admission, `runAdmission` passes that new caller's agent id into reconciliation (`pretool-skill.ts:272`). `firstNonEmpty(record.caller_agent_id, input.agentId)` then derives a subagent transcript even though the record already identifies its original main transcript. The main denial exists only in that main transcript. This is the supported main/nested host layout documented in design R1 and captured by probes p5/p14.

Consequence today: the denied record, window and slot claim remain held at the next admission. A retry on that occupied slot is refused and its claim still counts toward the cap. This violates brief criterion 1 and the design's original-calling-transcript contract. Plan D7's per-field fallback produces this defect and needs narrowing within the existing design: use the incoming caller context only for legacy records lacking stored caller context. An absent original agent id in a record with a stored transcript means main caller.

Evidence: `check review-B-caller-context: 1 implementation/check-review-B-caller-context-1792268091964-2323101.log`. The proof imports the real reconcile, uses the unmodified recorded p5 denial and its session/tool id, and constructs the exact main-caller record shape admission writes. With the next caller's agent id it prints `retired:0` and `originalMainDispatchStillHeld:true`. Repeating against the same state with the main caller prints `retired:1`. The command and retained output are available in the run record. Add the smallest admission regression for this caller transition and repair the context selection.

### F2: Criterion 6's completion-only conflict has no regression test

Location: `.claude/hooks/tests/phase-advance-decisions.test.ts:2208`.

Brief criterion 6 explicitly requires a stamped record with a completion to remain a reported conflict. The test named “receipt, claim or completion” only supplies `{forked:true, agent_id:...}`, `{claimed_at:...}` and `{forked:false}`. Its helper explicitly seeds `completed_at: undefined`. No denial case supplies a completion timestamp. Consequently removing the `completed_at` corroboration at `hook-state-tracking.ts:742` would leave all those assertions green while retiring a record that criterion 6 requires preserving.

This is a missing explicitly required outcome, not an extra edge case. Add a completed_at-only stamped record to a proof using the existing reconcile/state harness. Assert it remains present, appears in the conflict report, and creates no not-started attempt. Do not require an unfinished-record refusal for a completed record. The implementation currently contains the guard, so no product change is requested for F2. The repair split assigns this missing criterion case to A if B cannot add it under the reproduction-only rule.

## Verification

- Current implementation evidence was read back with `akrogon log`: `check implement-proof-isolate: 0 implementation/check-implement-proof-isolate-1792267956750-2235683.log` has 103 pass, 0 fail across all three planned files. This run follows the latest test/helper change in `2e8835d1c`. Isolation adds no filter or skipped tests. The initial red logs contain 4 slot failures, 5 advance failures and 1 attempt failure before product implementation.
- Required cheap-check evidence was read back: `check cheap: 0 implementation/check-cheap-1792268041204-2271472.log`, the retained configured check from implementation's verify. No code change or unexplained check failure requires repeating the full set. The report's assertion that cheap itself runs hooks:selftest is inaccurate: package.json runs that suite in framework:verify:fast. The separate current 103-test run supplies the relevant planned proof, so this wording does not invalidate evidence.
- `check review-B-diff: 0 implementation/check-review-B-diff-1792268068683-2298524.log` records clean worktree, head, full product diff and commit messages. Read back through `akrogon log`.
- `check review-B-fixture-provenance: 0 implementation/check-review-B-fixture-provenance-1792268107299-2349735.log` verifies every fixture line for p5, p8 and p14-subagent occurs verbatim in the corresponding recorded compressed transcript. Read back through `akrogon log`.
- Coverage readers use live skill_dispatches, not attempt_records. Retirement preserves not-started evidence with no completed_at, and the existing uncovered-unit test verifies that denial supplies no coverage. Session scoping, the five accepted kinds and the keep-side cases are implemented and exercised. F1 and F2 are the remaining gaps.

## Documentation and scope

Opened docs/reference-index.md, .claude/hooks/AREA.md, .claude/workflow/AREA.md, .claude/hooks/README.md and .claude/docs/phase-lifecycle.md. No existing documented behavior changed. No AREA.md or lessons file is changed in this diff. Excluded terminal, retry-ownership and typed-entry work remains outside scope.

## Test-Change trailers

The trailers below are from base..HEAD and cover all changes to existing test files matched by src/test-files.ts. The initial additions cite the brief's outcomes. The nested fixture correction cites the existing derivation and p14 layout, which agree with the shared derivation and the provenance check. The final slot corrections agree with the real helper rewriting its transcript, distinct call identities, and the required fresh output window on admitted retry. No pre-existing assertion was weakened or removed.

- `Test-Change: .claude/hooks/tests/slot-dispatch.test.ts expectation corrections, no existing expectation changed: distinct tool_use_id per claim and the denial appended after the final transcript write so the stamp survives claimViaPretool's rewrite; the retry window asserted re-opened (fresh opened_at) since an admitted dispatch must hold a window, citing worker F1/F2 evidence against the real claimViaPretool helper.`
- `Test-Change: .claude/hooks/tests/slot-dispatch.test.ts expectation correction, citing the real derivation .claude/hooks/posttool/posttool-taskstop-skill.ts:102-107 and probe p14 hook log: the agent transcript resolves <dirname(transcript_path)>/<session_id>/subagents/agent-<id>.jsonl, and my fixture copied it one directory short.`
- `Test-Change: .claude/hooks/tests/slot-dispatch.test.ts brief criteria 1, 3, 4, 7: a host-denied Skill call must release the slot claim, output window and unfinished record at the next admission; nested denial retires through the agent transcript and resolveDispatchByToolUse scopes to the calling session.`
- `Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts brief criteria 2, 3, 5, 6, 7: phase close must retire a stamped denial before the unfinished-record refusal, cover none of its units, keep conflicts reported, and keep interrupted/cancelled/unstamped/claimed records.`
- `Test-Change: .claude/hooks/tests/close-attempt-records.test.ts brief criterion 3: the retired attempt preserves not-started evidence with the denial kind and releases only that attempt's window and claim.`

## Operator actions

None.

## Nits

None held.


## 2026-10-17 check.repair

Starting reviewed head: `2e8835d1c5dce6579e198af1380862c77976a20d`.
Repaired head: `83c149eb84ecd864133a7f9224c17e332a0e9cbc`.
Read both initial reviews: A has no Fixes. B F1 is repaired. B F2 is handed to A below. No operator actions or new live actions are needed.

### F1 repaired

- Reproduction commit: `61d304e4ddc3f6868ec06e98f3c7674434a20fb2`. Adds one real-pretool regression for a main-session denial followed by a subagent retry of the same handoff. Its Test-Change trailer cites F1's realistic source and brief criterion 1. No existing assertion or fixture was changed.
- Product commit: `83c149eb84ecd864133a7f9224c17e332a0e9cbc`. The shared callingTranscriptPath reader uses the stored caller identity together: a stored transcript with no caller agent denotes the original main caller. Incoming caller context remains available for records without a stored transcript. The repair changes no locked design decision.
- Root search: caller_agent_id/caller_transcript_path and firstNonEmpty references in hook-state-tracking.ts show this is the sole caller-context resolver. Both admission and phase close reach it through reconcileDeniedDispatchesInState. The original implementation combined the stored transcript and incoming agent independently, which lost the meaning of an absent original main-caller agent id. This is the first repair round for F1.
- Red: `check repair-B-F1-red-current: 1 implementation/check-repair-B-F1-red-current-1792268342416-3037071.log`, 20 pass and the new case fails because the slot remains occupied, retry status 2 instead of 0. This run includes the final committed reproduction test. The earlier exploratory red is retained separately in check-repair-B-F1-red-1792268333457-3017743.log.
- Green, same command after the fix: `check repair-B-F1-green: 0 implementation/check-repair-B-F1-green-1792268353294-3055420.log`, 21 pass. Both commands run setup under the installation lock and then `bun test ./.claude/hooks/tests/slot-dispatch.test.ts`.
- Planned proof not authored by B: `check repair-B-planned-proofs: 0 implementation/check-repair-B-planned-proofs-1792268356172-3057708.log`, 104 pass across the three planned files using `bun test --isolate`. This reruns every criterion proof affected by the shared transcript resolver and includes the original main/nested admission, cap, phase-close, preservation and conflict cases from A.
- Final diff: `check repair-B-final-diff: 0 implementation/check-repair-B-final-diff-1792268364347-3069308.log`. Clean worktree, diff whitespace check passes, only the reproduction and caller-selection fix changed. All cited repair logs were read back through akrogon log. Test harness cleanup removes its temporary state/transcripts on completion, including the failing test run. No temporary helper or external fixture was created.
- Plan implementation notes now identify the caller-identity requirement from design decision 2.3 and amendment R1 without changing any other plan text.

### Handed to A

- F2: criterion 6 lacks only the completion-only conflict case. Existing tools: reconcileDeniedDispatchesInState, the phase-advance-decisions.test.ts state harness and its denial fixtures. Add a record carrying only completed_at as corroboration, assert it stays live, is reported as a conflict and creates no not-started attempt, then demonstrate the test catches removal of that guard. The check.repair rule says a criterion whose proof lacks only a case that existing machinery can run goes under Handed to A. B adds only F1's reproduction test in this repair.

### Remaining nits and operator actions

None held by B. A's previously recorded N1 remains documented in A's review and lesson. No new reusable Nit is introduced here.

### Required verification result

`akrogon verify` on committed head `83c149eb84ecd864133a7f9224c17e332a0e9cbc` is green. `verify cheap: 0 implementation/check-cheap-1792268393361-3064921.log`; read back with akrogon log. This was checks only, with no merge_checks. Requesting check.fix for the single Handed to A item F2.


## 2026-10-17 check.review after check.fix

Prior reviewed base: `916a0e59b5f0fe6819f6a55d217bc443bb12a777`.
Prior reviewed head: `2e8835d1c5dce6579e198af1380862c77976a20d`.
B repair handoff head: `83c149eb84ecd864133a7f9224c17e332a0e9cbc`.
Reviewed head: `7a97e4eeabf1df42096792c3d857a8135506d9c9`.
Verdict: **ready**.

Reviewed only the repair commits since the prior review. B's F1 commits remain as recorded above. A's only additional change is the completion-only conflict test in 7a97e4eea. No refresh/rebase is recorded or present, and this was not a red-merge return, so no range-diff or rejected-merge rerun is required.

### Findings confirmed

- F1 resolved: the shared caller selector still preserves the original main caller identity; the real-pretool regression passes in the current 105-test proof.
- F2 resolved: the new case seeds completed_at without forked, agent_id, task_id or claimed_at corroboration, invokes the real in-state reconcile under the existing strict mutation, asserts the exact conflict key/kind and zero retirements, keeps the live record, and verifies no attempt was preserved. No old test expectation was changed. This covers the missing criterion 6 outcome.

No new Fixes, Nits or operator actions. No documented behavior changed and no AREA.md or lesson line is changed in the repair. B holds no reusable Nit requiring a lesson entry.

### Evidence

- `check recheck-B-repair-diff: 0 implementation/check-recheck-B-repair-diff-1792268535144-3257729.log`: clean worktree, exact current head, whitespace check, repair commit messages and A's full test diff. Read back with akrogon log.
- `check fix-A-F2-proof: 0 implementation/check-fix-A-F2-proof-1792268483991-3204419.log`: 105 pass, 0 fail across all three planned files, with no filters. Includes the final completed-conflict case and F1 regression. This proof follows the final test change; no helper, fixture, runner or product code changed afterward.
- `verify cheap: 0 implementation/check-cheap-1792268518630-3215218.log`: current check.fix verification evidence, read back. No change or missing required check warrants repeating the full set.
- The earlier check-fix-A-F2-completed-conflict-1792268460245-3162166.log exercises an earlier, broader test that expected a completed record to survive ordinary phase cleanup. It is not evidence that the final case catches removal of the completion guard, so B supplied that missing proof directly.
- `check recheck-B-F2-guard-current: 0 implementation/check-recheck-B-F2-guard-current-1792268568642-3275358.log`: detached temporary checkout of the reviewed head, setup under the install lock, remove only completed_at from denialConflict, then run only the final completion-only case. The case fails at the conflict assertion (expected key/kind, received empty conflicts), exit 1, as required. The wrapper succeeds only on that expected red status. The temporary checkout is removed in finally and its parent directory's absence is checked. Read back with akrogon log. The earlier empty check-recheck-B-F2-guard-proof log ran no Python input and is not proof.

### Repair Test-Change trailers

- `Test-Change: .claude/hooks/tests/slot-dispatch.test.ts review-B F1: main-session host denial followed by a subagent Skill retry passes the new caller agent id into reconciliation and leaves the original slot occupied; add a real pretool regression for brief criterion 1.` Accepted: cites F1's traced source and criterion 1, demonstrated red before and green after the product repair.
- `Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts review-B F2, citing brief criterion 6 (a stamped record with a completion stays live and reported): adds the completion-only case the existing conflict test lacked, asserting the record is kept, appears in the reconcile conflict report, and creates no not-started attempt; verified red by removing the completed_at corroboration.` Accepted: the new test asserts precisely the criterion 6 outcome, and B's retained deliberate-break proof substantiates the trailer's red claim for the final case.

The initial trailers remain listed and judged in the initial review above. No code was changed or committed in the reviewed worktree during this re-check. Requesting merge with verdict ready.


## 2026-10-17 merge, solo attempt 6976074d-727f-47b0-a738-fb7b098e9b71

Rebase target origin/main: `bfa6c4fbb5d696d7949f5aa4cef5da0a4332d1d7`.
Prior reviewed base: `916a0e59b5f0fe6819f6a55d217bc443bb12a777`.
Prior reviewed head: `7a97e4eeabf1df42096792c3d857a8135506d9c9`.
Resolved head: `fabb2d1bed3e57b2d58f9ebb597f219176c9b0e9`.

Fetched origin successfully. The solo rebase conflicted only in hook-state.ts's type export list. Resolution keeps origin/main's AgentLifecycle types and AgentStopInput/AgentStopVerdict/RecordedStop exports together with this leaf's DenialKind/DeniedDispatchInput/DeniedDispatchReport exports. No test expectation changed.

`check merge-B-range-diff: 0 implementation/check-merge-B-range-diff-1792270051516-37475.log` records `git range-diff 916a0e59b5f0fe6819f6a55d217bc443bb12a777..7a97e4eeabf1df42096792c3d857a8135506d9c9 bfa6c4fbb5d696d7949f5aa4cef5da0a4332d1d7..HEAD`. Eight commits are unchanged and the core commit differs only by retaining both export sets. Worktree clean and diff check passes. Read back with akrogon log before verification.

`check merge-B-retired-lessons: 0 implementation/check-merge-B-retired-lessons-1792270051655-37676.log` runs the installed lessons.ts re-removal helper after rebase and prints none. Read back with akrogon log. No removal commit is needed. No external live actions, fixtures or operator-only permissions are involved.

### Merge verification

`akrogon verify --attempt 6976074d-727f-47b0-a738-fb7b098e9b71` is green on `fabb2d1bed3e57b2d58f9ebb597f219176c9b0e9`. `verify verify: 0 implementation/check-verify-1792270886927-40402.log`, read back with akrogon log. This is the configured framework:verify merge check, including the covered cheap check and the full hooks/browser/integration suites. No advisory failures are configured, no code repair was needed, and no retry was needed. The parent dispatch-records ISSUE.md and all five leaf briefs were gathered before completion.
