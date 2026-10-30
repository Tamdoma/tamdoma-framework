# Final-shape check, slot C: hook-work Taken (defects only)

Checked 2026-10-29 against HEAD 4561e7959c source.

## D1. Q3: gate results cannot be "bound to the attempt" today, and the worker cannot supply the recheck selector.

Evidence (source, HEAD): `GateRun` in `.claude/hooks/infrastructure/hook-state-core.ts` is `{skill, gateId, phase, at, artifacts, build?, entered_at?, unit_ids?}` and `recordGateRun` keys `state.gate_runs` by `gateRunKey(skill, gateId, phase, unit_ids)`. No session, window key or `opened_at` exists on the record, so `completeDispatch` cannot tell which attempt a run belongs to; a retry or a same-skill, same-phase attempt would read a predecessor's set. Separately, the recheck selector is the triple (session, window, opened_at) from `recheck-completion.ts`, and a worker inside a dispatch holds only its handoff path. `opened_at` is stamped by admission after the handoff was written, so no worker can pass that selector.

Replacement sentence: "The gate-runner command takes the handoff path, resolves the live dispatch record by window key, refuses if that record is missing or already claimed, and stamps every run it writes with that record's session and `opened_at` (new `GateRun` fields); `completeDispatch` consumes only runs carrying its own attempt's session and `opened_at` with a current build binding."

## D2. Q3: one runner command as the worker's last step exceeds the worker's own execution ceiling.

Evidence: dev-build-astro declares 18 blocking gates whose `timeout_ms` values sum to 740 s (computed from `.claude/skills/dev-build-astro/verification-gates.json`, 2026-10-29). A worker runs commands through Bash, whose per-call timeout the host caps below that worst case. Taken's single last-step command can be killed mid-suite by the same class of limit this chart removes from hooks, leaving a partial set with no resume rule.

Replacement sentence: "The gate-runner is resumable: each invocation runs only gates with no current attempt-bound run and records each gate as it finishes, so the worker repeats the command until it reports the complete set, and a killed invocation loses at most the gate in flight."

## D3. Q2: `findInlineInterval` cannot read backward from the end.

Evidence (source, HEAD, `.claude/hooks/infrastructure/effort-evidence.ts`): `findInlineInterval` scans forward from the entry whose `tool_result` carries `startToolUseId`, collects the following assistant entries in transcript order, and stops at the first later Skill tool use or operator prompt. Its consumer `buildInlineEvidence` judges effort from those ordered interval entries. Reading backward from the end finds the last boundary in the file, not the first boundary after the start, and cannot yield the ordered interval without reconstructing the forward scan. The Taken line groups it with two genuinely backward-readable functions; for this one the mechanism is wrong, not just unbounded.

Replacement sentence: "`findInlineInterval` starts from a byte position stored on the pending-inline entry when it is opened and parses forward from there to the first closing boundary, so its cost is the interval's size, not the transcript's."

## D4. Q2: the baseline line changes nothing, so its own reason claim fails for baseline.

Evidence (source, HEAD): `captureStepBaseline` in `step-baseline.ts` already sets `roots: resolveStepOutputs(handoff)`, and `resolveStepOutputs` already prefers `work.items[].output_path` over `deliverable_dir`. Taken's "roots narrowed only through the existing `resolveStepOutputs` work-item selection" therefore describes current behaviour. For a dispatch whose contract legitimately roots at `deliverable_dir` (the reported network-root case, #479 profile: `readBaselineBytes` 2.0 s, unverified intake with CPU profile, about 2026-10-28), every admission still hashes all dirty bytes under that root, growing with network size. Taken's reason sentence claims each growing read is removed at its cause. For baseline it is not.

Replacement sentence: "Baseline keeps SHA-256 of dirty bytes under `resolveStepOutputs` roots unchanged in this chart; its cost stays proportional to the dirty set under a `deliverable_dir` root and is recorded as a named residual watched by the Q2 timing warning, not claimed as removed."

## D5. Q1: the phase-close consumer of the outside-lock reader is missing from the mechanism.

Evidence (source, HEAD): `advance-phase.ts` calls `reconcileDeniedDispatchesInState(state)` inside its close mutation (comment: "Denied dispatches retire here, in this mutation"), and its conflicts feed the refusals computed immediately below in the same pass over the same state object. Taken says one reader serves phase-close conflicts and that reading happens outside the state lock with results applied inside, but `reconcileDeniedDispatchesInState` is the inside-the-mutation half only; it takes state and reads transcripts itself. Serving advance-phase with an outside-lock reader requires splitting that function into a collect step advance-phase runs before its mutation and an apply step inside it, which no Taken line names.

Replacement sentence: "The reader splits into collect (transcript bytes, no lock) and apply (inside the caller's mutation, re-validated per record); admission and `advance-phase` both call collect before their mutations, and `reconcileDeniedDispatchesInState` keeps only the apply half."
