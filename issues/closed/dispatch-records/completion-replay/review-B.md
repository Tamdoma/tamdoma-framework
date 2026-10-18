# Slot B review: completion-replay

Date: 2026-10-17
Base: `fabb2d1bed3e57b2d58f9ebb597f219176c9b0e9`
Reviewed head: `45c0c842e6089d93bef703fccf5b59753d87f73f`
Verdict: **fix**

## Findings

### F1 — Fix: terminal authority is not enforced across replay kinds

Locations: `.claude/hooks/scripts/recheck-completion.ts:257` (`replayDeferred`) and `:378` (`replayKilled`).

Real source: the host resumes workers after their own handback or stop. Recorded p12 rows 27/28 and 34/36 and p11 rows 9/16/17 document these sequences in `issues/chart/dispatch-records/probes/EVIDENCE.md`. `subagentstart-lifecycle.ts` forwards these starts to `recordAgentStart`; `handleSubagentStop` records every subsequent stop before checking the dispatch. Previously completed/deferred records remain available, and the operator/parent runs the printed replay selector on them. This can happen while the newly resumed worker is still running or has stopped waiting on children.

`replayDeferred` treats the existence of any worker stop as enough, bypassing both the latest-stop rule and the later-start guard. `replayKilled` checks for starts after the last stop, but never checks that stop's terminal outcome or re-evaluates its live children/shells. Consequently replay can clear a deferral for a running worker or turn a killed record into `passed` on a suspended latest stop.

Proof: the first two cases in the appendix spawn the real replay. A deferred record with `stop(terminal), start` loses its deferral and exits 0. A killed record with `stop(terminal), start, stop(suspended)` and a nonterminal named child becomes `passed` and exits 0. These are synthetic state fixtures for the recorded host event shapes, not new recordings. The first case uses the unchanged p6 child transcript.

Contract: brief's terminal-evidence requirement and design amendment R1 require current terminal evidence before **any** completion or clear. Plan D4 specifies re-judging the latest stop and checking later starts. Apply that authority to every replay kind, preserving the before-stop child bound, rather than trusting `hasStops`.

### F2 — Fix: deferred replay drops the handback veto and can advance past HALT

Location: `.claude/hooks/scripts/recheck-completion.ts:301`.

Real source: a worker's successful `SubagentHandback` can carry `HALT: MISSING_INPUT ...` or `status: failed`. The real receipt/transcript contract stores its input message, not the host acknowledgement (design R4, p12 rows 32/33). `handleSubagentStop` passes that message to the first `completeDispatch`. That completer can retain both a worker failure and an effort deferral while transcript evidence is incomplete: `putDeferredProgression` at `skill-completion.ts:336` does not exclude a HALT failure. The parent later runs the replay once that transcript has landed.

Deferred replay reads the legacy handback only to decide eligibility, then discards it. Its completer call supplies only `toolOutput: 'Log: ...'`, so the completer never sees the worker's HALT/failed report. The null dispatch also skips fork context delivery, contrary to the requirement to rebuild the first completion's checks.

Proof: appendix case 3 seeds a deferred record with an existing `HALT: MISSING_INPUT units` failure and a matching complete synthetic transcript whose successful handback carries that same message. Replaying nonparallel phase `a1` exits 0 and actually advances it to `a2`. The failure is not merely misreported. The synthetic transcript is labelled and uses the existing pinned-transcript helper.

Contract: brief What (rebuild every first-completion check), design items 8.3/R4 (pass the same handback report to the shared completer), and the documented worker failure contract. Plan D8's null-dispatch drain does not satisfy that binding requirement. Keep the report as worker evidence and preserve the fork context when replaying the selected record. Beware that `toolOutput` takes precedence over `terminalEvidence` inside the completer.

### F3 — Fix: failed replay verification reports completion and exits 0

Locations: `.claude/hooks/scripts/recheck-completion.ts:301-308`, `:578`.

Real source: a worker writes a success log but omits a declared output. Initial completion with unverified effort defers progression before deliverable verification. Once transcript evidence arrives, the replay runs deliverable verification for the first time. Missing declared outputs are an ordinary failure checked by the existing verifier and documented in `verification.md`.

`replayDeferred` ignores the shared completer's return value and unconditionally returns `verified`. `reportVerified` checks only selected pending signals and other records, omitting that verification failure. With no other work, it prints `step 'hp1' completed` and exits 0 even though the completer refused completion.

Proof: appendix case 4 uses the unchanged p6 child transcript and a valid success log, with a declared `/.temp/missing-output` directory absent. The same run prints `deliverable-verification-failed ... Output not found` on stderr and `step 'hp1' completed` on stdout, exit 0.

Contract: brief criterion 2 requires separating successful attempt verification with other work pending from failed verification. Propagate and classify the selected attempt's actual completer result before reporting other blockers or completion.

## Verification evidence

- Implementation's final full-file proof was read with `akrogon log`: `check replay-plan-tests: 0 implementation/check-replay-plan-tests-1792272254125-1909163.log`, **106 pass, 0 fail**, including all 16 replay cases and 4 new decision cases. It follows the final test/helper changes on the reviewed head. This broader invocation covers the planned cases without relying on the plan's shorthand filters.
- Required check receipt exists on the reviewed head: implementation reports `akrogon verify`, `verify cheap: 0`, log `implementation/check-cheap-1792272335500-1965286.log`, which was read back. The logged required checks are green. No check configuration or planned test is disabled by the diff. No redundant full-suite rerun was needed.
- Plan-stage red evidence was read: `check replay-plan-tests: 1 implementation/check-replay-plan-tests-1792270467832-672088.log`, 15 failing replay cases before implementation. Current green evidence is later than the fixture corrections.
- Focused review proof: `check review-b-terminal-and-report-final: 1 implementation/check-review-b-terminal-and-report-final-1792272496741-2024905.log`, read back with `akrogon log`: **4 fail, 0 pass**, proving F1 twice, F2 and F3 on the reviewed head. These failures have direct causes in changed code, so the unrelated-red retry/known-red rule does not apply.
- Earlier exploratory review logs are superseded by this final focused run. Its fixtures use `writeLogFor` for log-only records so `units: null` cannot mask the result. The four cases and their observations are retained below. Temporary proof files were removed after recording evidence.
- Code worktree was clean at review start. No code or tests were edited or committed during review.

## Test-Change trailers

Target is the recorded base above. `src/test-files.ts` was read from the registered akrogon source, `/home/ivan/Work/infra/akrogon/src/test-files.ts`, because this framework repository does not contain that file. Both changed files match its test-directory and filename rules.

1. `46e436015919d2a77e0061637bdc169b21bffb95`: `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts` cites new criterion 1–8 cases, recorded fixtures and synthetic pinned evidence under R3. Accepted as additions. Existing tests remain.
2. Same commit: `Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts` cites new criterion-6 selector-bearing refusal cases. Accepted as additions testing literal runnable commands.
3. `45c0c842e6089d93bef703fccf5b59753d87f73f`: `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts` cites fixture output materialization, valid log-only facts, phase/skill agreement, retained transcript input, the parallel phase DONE collision, and the existing promotion-recheck completion contract. The implementation-only test diff was inspected. These corrections affect the newly added cases, preserve the old regressions, and match real admission/completion inputs. Accepted. They do not cover F1–F3.

## Documentation and scope

Read the hook/workflow area entries, reference index, unchanged verification page, and invoke-contract page describing this behavior. The additive selector documentation is consistent with the CLI. No AREA.md, index, dependency, runner configuration or lesson removal is in the diff. The DONE collision remains blocking, and exact selectors are checked under the lease lock. No debate artifacts exist for this leaf. No peer review was read.

## Nits

None.

## Operator actions

None. All findings concern local product code and existing proof machinery.

## Reproduction appendix

The following four additional cases were appended to a temporary copy of the reviewed `.claude/hooks/tests/phase-advance-replays.test.ts`. Run from the repository root so `SOURCE_ROOT = process.cwd()` remains correct. For a copy under `$TMPDIR`, replace its `./harness/paged-prompt` import with the absolute source path, and its `require('../infrastructure/` prefixes with the absolute source infrastructure prefix. Run through `akrogon run-check --name review-b-terminal-and-report-final -- bun test <temporary-copy>.test.ts -t review-B`. All existing helpers and before/after hooks remain unchanged. This is representative synthetic state using real replay/completer code, not modified recording evidence.

```typescript
test('review-B: deferred replay must retain deferral after worker resumes', () => {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const rec = seedDeferredRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: P6_SESSION, agent_id: P6_CHILD_AGENT, transcript_path: fixtureTranscript('transcript-p6-child') });
  writeLogFor(rec.handoff);
  setHookField((s: any) => {
    s.agent_lifecycle = { [P6_SESSION + ':' + P6_CHILD_AGENT]: {
      session_id: P6_SESSION, agent_id: P6_CHILD_AGENT, launched_agents: [], launched_shells: [],
      events: [{ kind: 'stop', at: rec.opened + 10, outcome: 'terminal' }, { kind: 'start', at: rec.opened + 20 }],
      updated_at: rec.opened + 20
    } };
  });
  const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
  console.log('deferred-resumed', r.status, r.stdout, r.stderr, 'deferrals', Object.keys(hookState().deferred_progressions ?? {}).length);
  expect(Object.keys(hookState().deferred_progressions ?? {}).length).toBe(1);
}, 90000);

test('review-B: killed replay must retain block on latest suspended stop', () => {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const rec = seedKilledRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: 'sess-killed', agent_id: 'agent-killed', transcript_path: synthPinnedTranscript('agent-killed', 'sess-killed') });
  setHookField((s: any) => {
    s.agent_lifecycle = { 'sess-killed:agent-killed': {
      session_id: 'sess-killed', agent_id: 'agent-killed', launched_agents: ['child-live'], launched_shells: [],
      handback: { tool_use_id: 'tu-hb', message: 'done report', at: rec.opened + 10 },
      events: [{ kind: 'stop', at: rec.opened + 11, outcome: 'terminal' }, { kind: 'start', at: rec.opened + 12 }, { kind: 'stop', at: rec.opened + 13, outcome: 'suspended' }],
      updated_at: rec.opened + 13
    } };
  });
  const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
  console.log('killed-suspended', r.status, r.stdout, r.stderr, 'outcome', dispatches()[rec.key]?.completion_outcome);
  expect(dispatches()[rec.key].completion_outcome).toBe('blocked');
}, 90000);

test('review-B: deferred replay must preserve HALT handback', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const rec = seedDeferredRecord('test-pa-worker', 'a1', 'test-adv-basic',
    { session_id: 'sess-halt', agent_id: 'agent-halt', transcript_path: synthPinnedTranscript('agent-halt', 'sess-halt', { handbackMessage: 'HALT: MISSING_INPUT units' }) });
  writeLogFor(rec.handoff);
  setHookField((s: any) => { s.skill_dispatches[rec.key].failure_evidence = 'HALT: MISSING_INPUT units'; });
  const r = runRecheck(selectorArgs('a1', dispatches()[rec.key]));
  console.log('deferred-halt', r.status, r.stdout, r.stderr, 'deferrals', Object.keys(hookState().deferred_progressions ?? {}).length);
  console.log('phase after HALT replay', readState().phase);
  expect(readState().phase).toBe('a1');
}, 90000);

test('review-B: deferred replay must report failed deliverable verification', () => {
  resetAll();
  blueprintState('test-adv-haiku', 'hp1', 0);
  const rec = seedDeferredRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
    { session_id: P6_SESSION, agent_id: P6_CHILD_AGENT, transcript_path: fixtureTranscript('transcript-p6-child') });
  writeLogFor(rec.handoff);
  rec.handoff.outputs.deliverable_dir = '/.temp/missing-output';
  writeHandoff(rec.abs, rec.handoff);
  const r = runRecheck(selectorArgs('hp1', dispatches()[rec.key]));
  console.log('deferred-deliverable', r.status, r.stdout, r.stderr);
  expect(r.status).toBe(1);
}, 90000);

```


## 2026-10-17 check.repair (slot B)

Started from reviewed head `45c0c842e6089d93bef703fccf5b59753d87f73f`; repaired head `0652a499ed785f937241a91c3665b0d61ea88ca0`, base unchanged at `fabb2d1bed3e57b2d58f9ebb597f219176c9b0e9`. Both initial reviews were read. No locked brief/design text, existing test expectations, recorded transcripts, docs or check configuration was changed. One dated implementation note was appended to the plan for its missing binding steps.

### Repairs

| Finding | Reproduction commit | Fix commit | Result |
|---|---|---|---|
| B F1 / A F1 | `6ff40ab1d` | `c2b7887b6` | Deferred and killed ledger paths share a latest-stop terminal check and `noStartAfterStop`; a worker with a ledger but no stop cannot fall back to legacy evidence. The recorded terminal outcome preserves the live rule's before-stop child judgment. The suspended path keeps its bounded shared evaluator. |
| B F2, handback veto | `74c4358cb` | `c6846ee7d` | Deferred replay retains the worker report from the ledger or legacy transcript and passes it alongside the log reference. HALT no longer advances a nonparallel phase. Fork-context portion remains H1 below. |
| B F3 | `184d6cfb3` | `12c21712b` | The shared completer exposes its existing typed `CompletionResult`; the original string API wraps it without changing other callers. Deferred replay classifies that result instead of declaring verification successful unconditionally. |
| A F2 | `c1e9a3989` | `0652a499e` | All completion-path reports classify the selected attempt's typed failure before looking at other work. A blocked attempt cannot be labelled verified because another dispatch waits. |

Each behavior repair has its own red reproduction commit and following fix commit. The four added tests are the only tests written by B. Each test commit carries a `Test-Change` trailer identifying the finding's real worker/report/output source. The red F1 run exercises both reachable ledger shapes in one reproduction. An earlier malformed scratch version of that reproduction was corrected before its red proof and commit; it is not evidence.

### Red/green evidence

All listed logs were read with `akrogon log`. Paths are relative to this leaf.

- F1: `check repair-f1-red-current: 1 implementation/check-repair-f1-red-current-1792272743040-2087928.log`; `check repair-f1-green: 0 implementation/check-repair-f1-green-1792272762384-2108339.log`.
- F2 handback: `check repair-f2-red: 1 implementation/check-repair-f2-red-1792272769224-2109119.log`; `check repair-f2-green: 0 implementation/check-repair-f2-green-1792272782223-2110209.log`.
- F3: `check repair-f3-red: 1 implementation/check-repair-f3-red-1792272804015-2112641.log`; `check repair-f3-green: 0 implementation/check-repair-f3-green-1792272813138-2113300.log`.
- A F2: `check repair-a-f2-red: 1 implementation/check-repair-a-f2-red-1792272829309-2114581.log`; `check repair-a-f2-green: 0 implementation/check-repair-a-f2-green-1792272839254-2115241.log`.

### Final verification

- `check repair-planned-replays: 1 implementation/check-repair-planned-replays-1792272856565-2115935.log`: `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/phase-advance-decisions.test.ts`, **109 pass, 1 fail**. All four reproduction tests pass on the final head. The planned original deferred-success/mismatch/launch, suspended, selector, killed and collision proofs and all 81 decision cases pass on that head. The sole failure is the existing criterion-2 success fixture described in H2. This is not an unrelated-red or flaky run, so no retry/known-red exemption is claimed. No planned test was skipped or changed.
- `check repair-promotion-and-effort: 0 implementation/check-repair-promotion-and-effort-1792272865998-2118272.log`: `bun test --isolate ./.claude/hooks/tests/promotion-recheck.test.ts ./.claude/hooks/tests/effort-evidence-reconcile.test.ts ./.claude/hooks/tests/fork-terminal-stop.test.ts`, **39 pass, 0 fail**. These unchanged tests cover promotion recovery, shared completer callers and the recorded terminal-stop contract.
- `check repair-typecheck: 0 implementation/check-repair-typecheck-1792272852328-2116468.log`: `bun run hooks:typecheck`.
- `akrogon verify` on committed head `0652a499ed785f937241a91c3665b0d61ea88ca0`: `verify leaf 0652a499ed785f937241a91c3665b0d61ea88ca0: green`; cheap check log `implementation/check-cheap-1792272893326-2118845.log` was read back. Required checks are green, but that receipt does not cover or excuse the red criterion-2 proof.
- `check repair-b-final-diff: 0 implementation/check-repair-b-final-diff-1792272907116-2127563.log`: clean worktree, expected eight commits, and `git diff --check` passed. No temporary scripts or fixture resources were retained.

### Handed to A

- **H1 — remaining B F2, deferred fork-context restoration:** completing this part of design item 8.3 requires correcting the legacy proof expectation/fixture contract. The planned `replay: deferred record verified through the replay, deferral cleared, close passes` binds a handoff skill to the unchanged p6 child transcript and expects success. `check repair-deferred-context-conflict: 0 implementation/check-repair-deferred-context-conflict-1792272782343-2110291.log` runs the real `checkContextDelivery` on that transcript and reports `context-delivery incomplete (expected 10, found 0)`. Passing that transcript into the handoff completer's context check contradicts the current successful-proof expectation. The handback portion is repaired, but the deferred completer still has no dispatch/fork context. A must resolve the expectation against the locked design and restore that context without editing recorded evidence. Exception: correction of a test expectation (and a locked decision if A finds one is necessary). Existing `phase-advance-replays.test.ts` runner, `synthPinnedTranscript`/`forkPromptEntry`, and `checkContextDelivery` provide all required machinery.
- **H2 — criterion 2's successful-but-waiting proof:** correct the original `replay: report separates verified-but-waiting from failed verification` fixture. It calls `writeFactsLog(rec.handoff)` with no units, generating bare `units:` (YAML null), then asserts successful verification. The real log reader rejects that as `LOG_FACTS_UNRESOLVED`; previously B F3 masked the failure. The final planned run proves this exact rejection. Existing `writeLogFor` can supply a valid log-only success fixture, or A can supply valid per-unit facts. Keep the failed-verification refusal and the original criterion outcome. Exception: correction of an existing proof/test expectation, reserved to A; this is a case correction using existing helpers, not missing machinery. Rerun the full planned files after correction.

H1 and H2 remain blocking. There are no operator actions, new grants or missing runners. B's own review held no Nits. A's cosmetic Nits do not change these handoffs. Phase requested: `check.fix` for A.


## 2026-10-17 check.review re-check after A check.fix

Prior B repair handoff: `0652a499ed785f937241a91c3665b0d61ea88ca0`.
Reviewed head: `2c1d226c37ea189d43b6f5288fb6475e3dc622c5`.
Base remains `fabb2d1bed3e57b2d58f9ebb597f219176c9b0e9`.
Verdict: **fix**.

Scope: A's one repair commit `2c1d226c3` only, against the B handoff. The report records no check.fix branch refresh, so no range-diff is needed. The earlier implementation refresh is unrelated to this repair pass. Read the brief, design, full plan and implementation notes, current implementation report, skill and references, prior B findings and handoffs. The code worktree is clean. No code, tests or recordings were edited or committed in this review.

### Handoff disposition

- **H2 resolved:** the success fixture now uses a valid log-only log and a separate unfinished dispatch. Both corrections follow real completion contracts, and its current green run proves the intended successful-but-waiting branch.
- **H1 / F2 only partly resolved:** the first deferred replay now carries the dispatch and fork evidence into the shared completer, so context delivery and the handback veto run. However, the same exact attempt loses those checks on its next replay. F2 remains open as described below.
- **F1, F3 and A F2:** earlier repairs remain in place; the green current suite includes their existing reproductions. No new finding is opened against an untouched pre-repair surface.

### F2 remains Fix — a second replay bypasses the worker failure that the repaired first replay detected

Changed entry point: `replayDeferred` in `.claude/hooks/scripts/recheck-completion.ts:313-336`. The repair now completes the selected record with fork evidence after consuming its deferred progression. If delivery fails or the successful handback says HALT, it leaves the record completed and blocked, without a deferral.

On the next invocation of the **same selector**, `replayKind` routes that record to `completion` rather than `deferred`: it has no deferred progression, is already completed, and its failure no longer starts `killed run:`. The generic call at `recheck-completion.ts:557` supplies neither fork evidence nor the handback report. `completeDispatchResult` therefore skips effort and context delivery and has no HALT evidence. It sets `completion_outcome` to `passed` and the CLI exits 0. The old failure text can still remain on the record, making the reported pass contradict its evidence.

Real source: a parent/operator repeats the refusal's exact replay command for a deferred worker after its transcript lands. Worker `SubagentHandback.input.message` is a real report source, including `HALT: MISSING_INPUT ...`; its correlation and initial completion path were traced in the original F2 (design R4, recorded p12 receipt contract, `handleSubagentStop` -> `completeDispatchResult`). The first replay now correctly discovers this veto, but a retry of the same attempt drops it. A pre-ledger deferred transcript lacking paged delivery follows the same new first-refusal/second-pass transition. No manual state editing, alternate selector, time passage or new log is required between invocations.

Current-head proof: `check recheck-b-repeat-refusal: 1 implementation/check-recheck-b-repeat-refusal-1792273603593-2511113.log`, read back using `akrogon log`. The temporary proof reused the existing harness and real CLI. For each of a missing-context transcript (unchanged p6 child recording) and a labelled synthetic successful HALT handback, it seeded one deferred record with a valid success log and invoked the identical selector twice without intervening edits. Expected statuses `[1, 1, 1, 1]`; actual `[1, 0, 1, 0]`. Both second invocations printed completion and left `completion_outcome: passed`. This is a direct remaining instance of F2's dropped handback/context checks, not a new acceptance criterion or an unrelated-red check.

Contract/consequence: the parent is told a worker verified while its same handback still refuses or its context is incomplete. The original brief requires rebuilding the first completion's checks; design 8.3/R4 requires retaining fork context and the worker report. Restoring them for only the first invocation does not close F2/H1. Repair the lifecycle across replay kinds, including retries after refusal, and keep the checks active on every reachable replay of that fork. A missing-context failure must not be turned into a pass simply by invoking the same command again.

### Verification and test-change judgment

- `check recheck-b-repair-diff: 0 implementation/check-recheck-b-repair-diff-1792273565695-2494930.log`, read back: clean worktree, exact head and one-commit repair diff. No AREA.md, docs/index, runner configuration, lockfile or lesson removal is in the repair. The unchanged invoke and verification contract pages were read; no new documented behavior changes in this repair.
- `check replay-plan-tests: 0 implementation/check-replay-plan-tests-1792273408419-2397543.log`, read back: **29 pass, 0 fail**, including the updated success/report tests and all four B reproduction tests.
- `check replay-green-tests: 0 implementation/check-replay-green-tests-1792273412414-2401206.log`, read back: **120 pass, 0 fail** across decision, promotion, effort-reconcile and terminal-stop files. These current proofs follow the changed fixture/helper content. No planned test is skipped, disabled or filtered out of these full-file runs.
- The implementation reports a green required `akrogon verify` on `2c1d226c3`; `implementation/check-cheap-1792273494903-2455259.log` was read back and is green. It does not cover repeated deferred refusal, so no redundant full-suite run was needed to confirm F2's focused failure.
- `2c1d226c37ea189d43b6f5288fb6475e3dc622c5` carries `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts` citing design 8.3's required paged context and the real supersession of same-phase effort failures. The synthetic transcript replacement is labelled, keeps recorded fixtures unchanged, and corrects the earlier proof mismatch under H1. The plain log correction fixes the observed invalid `units: null`; the unfinished record supplies a real nonsuperseded waiter. Accepted as the authorized H1/H2 corrections, with no weakened runtime assertion. Earlier trailers were judged in prior entries and are unchanged. The path matches the registered akrogon `src/test-files.ts` rule, read again in this pass.
- No retry or known-red exemption applies: the focused failure is caused by the repaired deferred-completion transition and directly confirms the still-open F2. No tests, processes or external resources were stopped. No operator action or new grant is needed.

Nits: none held by B. Requested next phase: `check.repair`, with **F2/H1 the only remaining Fix**. H2 and the earlier repaired findings stay resolved.

### Repeated-refusal reproduction

Append the following to a temporary copy of the current replay test harness under `$TMPDIR`, replacing its relative paged-prompt import and infrastructure requires with their absolute source paths as in the original reproduction appendix. Run from the repository root through `akrogon run-check --name recheck-b-repeat-refusal -- bun test <temporary-copy>.test.ts -t 'recheck B'`. The review copy was deleted after keeping its log.

```typescript
test('recheck B: repeating a refused deferred replay keeps its worker checks', () => {
  const statuses: number[] = [];
  for (const mode of ['context', 'handback']) {
    resetAll();
    blueprintState('test-adv-haiku', 'hp1', 0);
    const transcript = mode === 'context'
      ? fixtureTranscript('transcript-p6-child')
      : synthPinnedTranscript(P6_CHILD_AGENT, P6_SESSION, { handbackMessage: 'HALT: MISSING_INPUT scope' });
    const rec = seedDeferredRecord('test-pa-haiku', 'hp1', 'test-adv-haiku',
      { session_id: P6_SESSION, agent_id: P6_CHILD_AGENT, transcript_path: transcript });
    writeLogFor(rec.handoff);
    const selector = selectorArgs('hp1', dispatches()[rec.key]);
    const first = runRecheck(selector);
    console.log(mode, 'first', first.status, first.stdout, dispatches()[rec.key].failure_evidence);
    const second = runRecheck(selector);
    console.log(mode, 'second', second.status, second.stdout, dispatches()[rec.key].completion_outcome, dispatches()[rec.key].failure_evidence);
    statuses.push(first.status, second.status);
  }
  expect(statuses).toEqual([1, 1, 1, 1]);
}, 90000);

```


## 2026-10-17 check.repair — F2 retry lifecycle

Reviewed/start head: `2c1d226c37ea189d43b6f5288fb6475e3dc622c5`.
Repaired head: `bacf7e74e5c939a5ef66f7f59f662aff51b8174c`.
Base unchanged: `fabb2d1bed3e57b2d58f9ebb597f219176c9b0e9`. No rebase or branch refresh.

**F2/H1 repaired.** Reproduction commit `6d8f01199` precedes fix commit `bacf7e74e`. The reproduction commit carries `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts` identifying the parent/operator's retry of a real context/handback refusal (design 8.3/R4). One new reproduction test is the only test written in this repair pass. It covers deferred, killed and suspended starting records, each with context and HALT failures, making three identical-selector invocations per case. All 18 invocations must stay blocked and report the same failure code. No existing assertion, fixture or recording was corrected.

### Why the previous repairs missed the defect

The earlier repairs verified each replay's first invocation. A refused invocation consumes the deferral and stamps a completed record, changing its next classification to generic completion. That generic path did not carry worker evidence. The initial repairs fixed checks within individual replay kinds, but did not follow the record's transition between kinds after refusal.

The fix removes that bypass for forks. Generic retries identified by a bound worker or persisted fork evidence now use the same `replayForkCompletion` function as killed records. Every call rebuilds current terminal evidence, fork effort/context and the worker's handback report. Missing fork transcript inputs refuse instead of supplying undefined evidence and skipping checks. Suspended replay likewise requires and supplies its worker transcript before claiming/completing the record.

### Search for the same defect

Inspected every `completeDispatchResult`, `effortEvidence`, `recheck: true` and replay-kind call in `recheck-completion.ts`. Deferred replay already supplies mandatory fork evidence. Suspended replay had an optional-input bypass, now removed. Killed replay supplied fork evidence only when a path was available, now explicitly refuses missing input. Generic completion was the retry bypass, now routes forks to that same shared implementation. Only nonfork completion remains on the generic synchronous path. Existing promotion checks prove its recovery behavior is preserved. No alternate fork retry or old `replayKilled` call remains in this script.

Trace: `check repair2-final-audit: 0 implementation/check-repair2-final-audit-1792273805683-2562772.log`, read back with `akrogon log`; includes this call-site search, the full fix diff, committed head, clean worktree and passing `git diff --check`.

### Red/green and final evidence

All cited logs were read back with `akrogon log`. Commands ran from the worktree with the configured dependency setup under its install lock.

- Same red/green command: `akrogon run-check --name <label> -- bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t 'repair F2 retry'`. Red: `check repair2-f2-red: 1 implementation/check-repair2-f2-red-1792273735003-2550571.log` on the pre-fix head. All six starting scenarios falsely passed on the second invocation. Green on the final fix: `check repair2-f2-green-final: 0 implementation/check-repair2-f2-green-final-1792273779462-2558352.log`. Each now keeps `[1, 1, 1]`, its failure code and blocked outcome.
- Planned proof files, including original tests B did not write: `check repair2-planned-replays: 0 implementation/check-repair2-planned-replays-1792273795741-2559605.log`, `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/phase-advance-decisions.test.ts`: **111 pass, 0 fail**. This current full-file run covers criteria 1–8 and every earlier reproduction, including A's corrected successful-but-waiting proof. No criterion proof retains the earlier red fixture.
- Affected integration contracts: `check repair2-related: 0 implementation/check-repair2-related-1792273788889-2559606.log`, `bun test --isolate ./.claude/hooks/tests/promotion-recheck.test.ts ./.claude/hooks/tests/effort-evidence-reconcile.test.ts ./.claude/hooks/tests/fork-terminal-stop.test.ts`: **39 pass, 0 fail**.
- Required checks: `akrogon verify` on committed head `bacf7e74e5c939a5ef66f7f59f662aff51b8174c`, `verify cheap: 0 implementation/check-cheap-1792273835667-2562627.log`, `verify leaf bacf7e74e5c939a5ef66f7f59f662aff51b8174c: green`. No merge check was run.

All done-criterion proof inputs affected by this repair were rerun. No check, test, gate or recording was removed or weakened. No temporary helpers, live resources or extra grants were used. The dated plan note records the design-required retry step. No brief/design or docs/index changes were made.

### Disposition

F2/H1 is closed. H2 and the earlier F1/F3/A-F2 repairs stay resolved. Handed to A: none. Operator actions: none. Nits held by B: none. Requested phase: `merge`.


## 2026-10-18 solo merge attempt c9c5431b-480d-4446-90dd-947f633f80b2

Fetched origin and rebased the clean branch onto `origin/main` = `b8d61283a32c5435b92bd7e9e383470a1c3e11bc`. Prior reviewed head: `bacf7e74e5c939a5ef66f7f59f662aff51b8174c`. Old base: `fabb2d1bed3e57b2d58f9ebb597f219176c9b0e9`. Resolved head: `f5dbe79cc8a24ff3101f1e77e47fe687036841e8`. No outstanding worktree changes or test-expectation corrections.

Resolved two conflicts, retaining both true sides: `advance-phase.ts` keeps main's state-aware `recordSuperseded(entry, records, state)` and this leaf's selector-bearing replay hint; `skill-completion.ts` keeps main's `doneUnits` parameter and terminal-snapshot/verified-unit finalization while returning this leaf's typed `CompletionResult`.

Range-diff command: `git range-diff fabb2d1bed3e57b2d58f9ebb597f219176c9b0e9..bacf7e74e5c939a5ef66f7f59f662aff51b8174c b8d61283a32c5435b92bd7e9e383470a1c3e11bc..f5dbe79cc8a24ff3101f1e77e47fe687036841e8`. `check merge-range-diff: 0 implementation/check-merge-range-diff-1792294783819-726158.log` records all 13 commits, with only the two conflict adaptations changing patch content. The installed lesson re-removal command returned `none`: `check merge-retired-lessons: 0 implementation/check-merge-retired-lessons-1792294783969-726255.log`. No retirement commit needed.

Merge verification: `akrogon verify --attempt c9c5431b-480d-4446-90dd-947f633f80b2` passed on `f5dbe79cc8a24ff3101f1e77e47fe687036841e8`: `verify verify: 0 implementation/check-verify-1792295523779-727898.log`, `verify merge f5dbe79cc8a24ff3101f1e77e47fe687036841e8: green`. The kept log was read with `akrogon log`. The full configured merge check covered cheap checks and the hook, build, rendering, replay, deployment and integration suites; no advisory check is configured. No expectation correction or extra code change was needed after rebase. Completion context gathered from `dispatch-records/ISSUE.md` and all five leaf briefs for the owner.
