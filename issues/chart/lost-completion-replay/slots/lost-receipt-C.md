# C notes: lost-receipt (forks/lost-receipt.md)

## Q1 — closing a never-bound forked attempt from proven terminal evidence

### Pick

Extend the existing fork replay to admit an unclaimed record that carries worker identity, using the same route the suspended path already cut: resolve the worker's agent id, re-judge the latest ledger stop through the shared `rejudgeLatestWorkerStop`, claim the record inside the replay's mutation, and drain through `completeDispatchResult` with fork effort evidence. Concretely:

1. In `recheck-completion.ts`, the unclaimed refusal at the `completion` kind becomes conditional: refuse only when the record carries no usable worker identity and no held stop. When the record has `agent_id`, `unbound_agent_id`, or a `pending_skill_stops` entry that resolves to it, route to `replayForkCompletion` (or a `suspended`-style path when a held/stored suspended stop exists).
2. The replay promotes `unbound_agent_id`/`unbound_task_id` to `agent_id`/`task_id` inside the same mutation that sets `claimed_at` (mirroring `replaySuspended`'s "claim so the recheck path's claim check stands"). `bindDispatchAgent` already documents these fields as "real harness ids a later stop promotes"; the replay is that later promoter when no stop can arrive again.
3. Terminal proof is exactly the shared re-judge: a stop stored terminal with no later `start` is trusted; a stored suspended stop re-judges its snapshot; a still-running worker (start after latest stop) refuses with `worker ... still running`. A record with identity but no stop event and no held stop refuses — nothing proves it finished.
4. For the reported shape (posttool threw before `bindDispatchAgent`, so no ids on the record at all) identity comes from `pending_skill_stops` and `agent_lifecycle`: the replay scans `pending_skill_stops` for the record's session whose stop fell inside the dispatch's window, and scans `agent_lifecycle` for entries in the record's session that this record is the sole unclaimed dispatch for. Any ambiguity (two unclaimed records, two candidate agents) refuses with both named — a wrong bind completes the wrong worker's evidence under the wrong handoff, so guessing is worse than refusing.

Cost: candidate resolution gains one ambiguity branch. The completer path is unchanged; everything it already does (claim guard, `evaluateAttempt` for the unit-outcomes row, gates, progression, `verified_units`) runs once.

### Rejected options

- **Claim-free completion** (treat "no claim" as completable directly): the completer's `recheck` mode requires `claimed_at` set, and the claim is the single-completer guarantee. Removing it to save one line invites two completers on one record. The suspended route already showed the right shape: claim inside the replay, then complete.
- **Replay from the parent transcript's tool_result receipt** (re-parse the Skill call's recorded response for `agentId`): the receipt's `agentId` survival in the parent transcript is unverified (see Q-X3 below) and the transcript read is the expensive whole-file kind the hook-work fork just finished removing. In-state sources cover the reported case; transcript parsing stays the fallback the ledger can't see, not the mechanism.
- **Hand-edit / synthetic `agent_lifecycle` or `claimed_at` write outside the replay**: the pruned-child fork already rejected synthetic ledger entries (3b); the same reasoning applies. The replay's claim is a real claim by the real completer, not fabricated evidence.
- **`--step` widening to pick the unclaimed record over a passed sibling without a selector**: `candidatesForStep` includes the passed b1 record and `eligibility` refuses it with `completion already passed` — which is the reported behavior. Skipping already-passed records in `candidatesForStep` is a one-line improvement worth taking (it makes bare `--step` reach the unclaimed candidate when it's the only live one), but the selector path stays the exact-attempt contract; don't make `--step` guess among multiple live candidates.

### Evidence

- better-than-training · `recheck-completion.ts` `main`, `candidatesForStep`, `resolveSelector`, `replayKind`, `eligibility`, `replaySuspended`, `replayForkCompletion`, `rejudgeLatestWorkerStop` · read 2026-11-02 · the refusal `record ... has no claim and no blocking verdict` fires at `kind === 'completion' && dispatch.claimed_at === undefined`; `--step` alone picks the passed sibling because `candidatesForStep` keeps claimed records and `eligibility` then refuses `completion already passed` — both reported outputs reproduced from code.
- better-than-training · `hook-state-tracking.ts` `bindDispatchAgent`, `stampDispatchForked`, `holdPendingStop`, `drainPendingStop`, `resolveDispatchByAgent`, `recordAgentStop`, `prunePendingSkillStops` (TTL = `DECLARED_OUTPUT_WINDOW_TTL_MS` = 3,600,000 ms) · read 2026-11-02 · `bindDispatchAgent`, `stampDispatchForked`, `drainPendingStop` are three separate `mutateHookStateStrict` calls in posttool-skill's receipt path; a throw in the first persists nothing, which is exactly the reported "no agent bind, no claim" shape.
- better-than-training · `hook-state-core.ts` `SkillDispatch` (`unbound_agent_id`, `unbound_task_id` fields and comment), `PendingSkillStop`, `AgentLifecycleEntry`, `mutateHookStateStrict` · read 2026-11-02 · worker identity survives a lost bind in `pending_skill_stops` (keyed session+agent, 1 h TTL) and `agent_lifecycle` (keyed session+agent); both are written by the SubagentStop hook's own strict mutations, which ran in the reported incident window.
- better-than-training · `subagentstop-skill.ts` `handleSubagentStop` · read 2026-11-02 · a stop for an unbound agent records `recordAgentStop` then `holdPendingStop` — so the ledger entry and pending stop both carry the agent id the lost receipt never bound.
- better-than-training · `posttool-skill.ts` `main` · read 2026-11-02 · the bind block runs inside one try whose catch emits and exits 0; a `mutateHookStateStrict` throw (hook-state-core.ts:1023) is swallowed after logging — silent to the record, visible only in hook stderr.
- better-than-training · `skill-completion.ts` `completeDispatchResult` · read 2026-11-02 · `evaluateAttempt(argsPath, logPath)` runs inside the completer for handoff skills with `inputs.manifest_path`, so the replayed completion writes the `network-variety` unit-outcomes row (idempotent per attempt_id, LESSONS 2026-10-18); `advance-phase.ts:493` then clears the `missing unit outputs` veto and the unfinished-records veto lifts with `completed_at`.
- better-than-training · `settings.json` hooks · read 2026-11-02 · posttool-skill 8 s, subagentstop-skill 8 s; `LOCK_TIMEOUT = 5000` per the dispatch-close lock — no timeout change proposed.

### Pitfalls and what removes each

- **P1: completing a still-running worker.** Removed by the shared re-judge: `noStartAfterStop` refuses when a `start` follows the latest stop, and a stop stored terminal already judged live tasks at record time (dispatch-close lock). A record whose stop never landed refuses rather than completes.
- **P2: binding the wrong agent when two unclaimed records share a session.** Removed by the ambiguity refusal above — never pick; name both and exit 1.
- **P3: `pending_skill_stops` pruned (1 h TTL) before the operator replays.** Removed by falling back to `agent_lifecycle`, whose retention is rooted by surviving dispatch records (`pruneAgentLifecycle` retains entries referenced by kept records — though for this record the agent was never written onto it, so retention is only the generic TTL; the ledger entry itself survives 1 h too). If both are gone, refuse naming what to inspect — not invent identity.
- **P4: replay claims a record whose worker then writes a late stop and double-completes.** Removed by the claim: once `claimed_at` is set, `completeDispatchResult`'s `ctx.recheck !== true` path requires winning `claimDispatch`, which fails on a claimed record — the late stop's `completeDispatch` no-ops.
- **P5: expected_pin missing because `bindDispatchAgent` never stamped it.** The fork completion route builds effort evidence with `dispatch.expected_pin`; without the pin the pin-aware effort check degrades. Removed by carrying `getSkillEffortPin(skillName)` into the replay's bind mutation, the same source posttool uses.

### Questions the fork does not ask

- Q-X1. When the receipt bind throws, should `posttool-skill` persist `unbound_agent_id`/`unbound_task_id` in a first, cheap mutation *before* the fallible bind attempt? This turns every future lost bind into a record that already carries its worker's identity, removing the P3 scan-and-refuse path entirely — and the field comment ("ids a later stop promotes") already describes that lifecycle. This is the single change that makes Q1's identity problem stop existing.
- Q-X2. Should `resolveDispatchByAgent` (or the stop path) match `unbound_agent_id` too, so a SubagentStop arriving after a lost bind completes the dispatch inline — self-healing without any operator replay? It removes the failure class for stops that arrive after the receipt hook died, at the cost of one more match condition on a hot path.
- Q-X3. Does the Skill call's `tool_result` in the parent transcript actually carry the receipt's `agentId`? If yes, replay has a third identity source for the pruned-state case; if no, Q-X1's early persist is the only durable fix. Worth one fixture read before the leaf plans a transcript parser nobody needs.
- Q-X4. Should `--step` alone, when the only non-passed candidate is unclaimed-but-identifiable, print its `replayCommand` selector instead of a bare refusal? The candidate printer already exists (`resolveAttempt` multi-candidate branch); reusing it turns every future "no claim" refusal into a copy-pasteable recovery line.

## Q2 — change the live hook path, or rely on replay alone

### Pick

Change the live path — but by removing duplicated mutations and reordering existing writes, not by adding a retry. Two changes, both deletions-of-failure-class rather than additions:

1. **Persist receipt identity before the fallible bind.** In `posttool-skill.ts` `main`, run `stampDispatchForked(windowKey, true, { agent_id, task_id })` as the first mutation of the receipt branch — before `bindDispatchAgent` and the lease-owner dance. The field already exists for exactly this ("receipt identity kept when the bind was refused or lost"). If the bind then throws, the record still names the worker; the lost-bind class degrades from "nothing survived" to "ids survived, completion didn't" — which Q1's replay, Q-X2's stop matching, or even the existing held-stop drain can close without forensics.
2. **Fold the three receipt-path mutations into fewer lock acquisitions.** `bindDispatchAgent` + `stampDispatchForked` + `drainPendingStop` are three separate `mutateHookStateStrict` calls on one receipt. Merge stamp-into-bind (one mutation writes bound identity and `forked: true` together, with `unbound_*` set only on rejection) — one acquisition instead of two, and drain stays its own since it must return the held stop. The failure window for "lost between bind and stamp" disappears rather than shrinking.

Do not add a bounded retry around the posttool block: `mutateHookStateStrict` already retries lock acquisition for 5 s internally; an outer retry re-runs the whole read-mutate-write and doubles worst-case hook time inside an 8 s budget. The elegant move is fewer acquisitions, each one durable on its own.

### Rejected options

- **Replay alone, no live-path change**: leaves the loss rate where it is; every occurrence costs an operator selector invocation and a forensic scan. The intake's own expected behavior names self-healing ("or the completion retries"), and the operator words favor removing the break over patching around it.
- **Bounded retry in posttool-skill**: duplicates the internal retry, spends the 8 s budget twice, and still loses if the second acquisition fails — a guard, not a removal.
- **Merge `recordAgentStop`+`holdPendingStop` in the SubagentStop hook into one mutation**: tempting for symmetry, but out of this fork's blast radius — the pending stop did land in the reported case (or the ledger entry did); the receipt path is where the write was lost. Worth a note to the leaf, not a Q2 commitment.
- **Raise `LOCK_TIMEOUT` or shrink state**: both explicitly locked off (dispatch-close Taken; SubagentStop 8 s ceiling; no measured lock-hold trace).
- **Complete the dispatch from posttool-skill itself when a held stop exists**: already implemented (`drainPendingStop` + `completeDispatch` on the bound record); the gap is purely that the bind died first. Nothing to add — just make the bind's inputs durable earlier.

### Evidence

- better-than-training · `posttool-skill.ts` `main` receipt branch · read 2026-11-02 · order is bind → `stampDispatchForked` → `drainPendingStop`; all inside one try; a throw before any mutation persists zero fields.
- better-than-training · `hook-state-tracking.ts` `stampDispatchForked` + `SkillDispatch.unbound_*` comment · read 2026-11-02 · monotonic stamp, stores real harness ids "a later stop promotes" — written for this exact loss case, currently reachable only on a *rejected* bind, not a *thrown* one.
- better-than-training · `hook-state-core.ts` `acquireLock`/`mutateHookStateStrict` (lines 706-778, 1017-1031) · read 2026-11-02 · the 5 s acquisition loop with 50 ms retries and stale-lock reclamation already exists; strict mutation throws, it does not retry the mutation.
- better-than-training · `subagentstop-skill.ts` `handleSubagentStop` + `settings.json` · read 2026-11-02 · stop path: `recordAgentStop` and `holdPendingStop` are two mutations inside an 8 s hook; each is independently durable.
- better-than-training · INTAKE.md observation + fork carries · read 2026-11-02 · reported hook stderr `[hook-state] Failed to acquire lock within timeout` then `Strict mutation lock acquisition failed - state not persisted`, coincident with three SubagentStops on a ~9.8 MB state file.

### Pitfalls and what removes each

- **P1: stamping `forked: true` + unbound ids before the bind lets a later `bindDispatchAgent` rejection strand real ids that a replay then trusts.** Removed by the existing semantics: `unbound_*` are "real harness ids," promotion to `agent_id` happens on any later successful bind or replay bind — the stamp is additive, never authoritative alone; a replay still requires the ledger terminal stop.
- **P2: folding stamp into bind changes `BindResult` semantics for the 'rejected' branch.** Removed by keeping rejection behavior identical — `unbound_*` written inside the same mutation on `rejected`, which the caller currently does in a second mutation; the only delta is atomicity.
- **P3: earlier stamp means `isNeverForked` flips false for a record whose bind then throws — is that a new false "a worker exists" signal?** No: a worker *was* forked; the receipt proves it. `forked: true` is more accurate than the absent stamp today's failure leaves, and the advance-phase termination barrier correctly keeps waiting until terminal evidence exists.
- **P4: an extra early mutation adds a lock acquisition if implemented as a separate call.** Removed by ordering, not adding: write unbound ids inside `bindDispatchAgent`'s mutation itself as the first step (unbound ids committed even on the rejected path), so the receipt branch stays at the same acquisition count while no order of subsequent failure loses identity.

### Questions the fork does not ask

- Q-Y1. Should the same "identity first" ordering apply to `recordAgentStop`/`holdPendingStop` — one mutation instead of two? Lower value (the stop already lands on the ledger before the hold) but the same class; leaf reviewer should decide whether to include it or keep the diff receipt-only.
- Q-Y2. Is there a second lost-write hole in the receipt path the intake didn't hit: `waitForForkComplete` runs *between* `drainPendingStop` and `completeDispatch`, and `completeDispatch` itself does claim+evidence+evaluateAttempt inside further mutations? A throw there leaves a bound-but-unclaimed record — which today's `suspended`/fork replay already covers, so no new mechanism needed, but the leaf's tests should exercise it.
- Q-Y3. Does `captureSkillResponse` (env-gated `TAMDOMA_CAPTURE_SKILL_RESPONSE`) belong in a debug bundle for these incidents, or is the unbound-ids persist sufficient evidence going forward?
