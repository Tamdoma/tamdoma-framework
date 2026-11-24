# Checkpoint approval by the agent (#796)

## Question

1. Who records a checkpoint approval once the word match is gone? (1a) The orchestrator agent, having recognized the operator approved, runs one script naming the gate (`approve-checkpoint.ts --phase <id> --words "<operator's words>"`), which calls the existing `resolveCheckpointGate`; the UserPromptSubmit hook only stamps each operator prompt. (1b) A skill wrapping the same script: a dispatch per checkpoint. (1c) The hook asks a model to classify the prompt: a paid call per prompt.
2. Where do the one-right-answer guards live? (2a) In `hook-state-checkpoint.ts` `resolveGateTransition`, so approve, the hook's SKIP and both satellite scripts pass one copy: the named phase is the open gate, the `approval_skill` refusal (the owning skill passes its own name), the deliverable check. The approve script adds two of its own: an operator prompt (not a task notification) stamped after the gate opened and not yet used, and a main-session caller (`pretool-bash-lease.ts`, as for `select-mockup.ts`). (2b) The approval-skill and deliverable checks copied into the new script, the hook keeping its copy for SKIP.
3. What else leaves the hook? (3a) Only the approval ceremony: `checkpointDecision`, the approve/review/changes/stop words, the `reviewing` and `changes_requested` states and the `review`/`changes` actions, the A/B/C/D menus served by the match. `CHECKPOINT OVERRIDE: SKIP`, `RESUME` and the `stopped` state with its satellite writer stay. (3b) Also move SKIP and RESUME into the script.

### Carries

- Lock: seed-796.md `## Taken` (the match and menu removed, any word of approval counts when the agent recognizes it, approval still required at every checkpoint, across the framework; not in scope: the Buffalo project).
- Signposts 4a and 3a; standing design "A script decides only what has one right answer" (whether a reply is an approval is the model's choice).
- slots/forks-merged.md K1, K2; slots/forks-rebuttal-B.md, forks-rebuttal-C.md.

## Findings

Research: better-than-training · `.claude/hooks/userprompt/userprompt-controls.ts` `checkpointDecision`, `handleCheckpoint`, `handleCheckpointOverride`; `hook-state-checkpoint.ts` `resolveCheckpointGate`, `resolveGateTransition`; `admin-satellite-approve/scripts/resolve-gate.ts` `approveSatelliteGate`; `admin-satellite-reject/scripts/resolve-gate.ts`; `enforcement/rules/checkpoint-gate.ts`, read 2026-11-22 (A, B, C) · the satellite gate is already approved by an agent-run script calling `resolveCheckpointGate`, and the `approval_skill` and deliverable refusals exist only in the hook, so any importer resolves any gate (B) · made 2a the recommendation over a second copy in the script.

Research: better-than-training · Claude Code hooks reference `code.claude.com/docs/en/hooks.md` "Common input fields", "UserPromptSubmit", read 2026-11-22 through the claude-code-guide agent (B, C) · UserPromptSubmit also fires for task notifications, scheduled tasks and other-session messages, and only task notifications are distinguishable · the prompt stamp proves an operator-shaped prompt arrived, not that a human approved; that call stays the agent's, as the lock says.

- `reviewing` and `changes_requested` have no reader that differs from `awaiting_user`; `stopped` is read by `checkpoint-gate.ts`, `handleResume`, the skip refusal and `admin-satellite-approve`, and written by `admin-satellite-reject` (B, C).
- No last-prompt record exists; the gate has `createdAt` (A, B, C). No real UserPromptSubmit payload fixture is committed (B).
- Recorded replays feed `APPROVE` to the hook (`phase-advance-replays.test.ts`, `session-lease-replay.test.ts`, `promotion-recheck.test.ts`) and need a new driver step, never a patched recording (B P7).
- `interaction-checkpoints.md` and the code already disagree on accepted words (A, C). Menus no word match serves (`parallel.md` "Completion Checkpoint", compliance metrics, the `CONFIRM` prose) are outside the lock (B Q1, C).

Pitfalls avoided:
- Approval for the wrong gate: the phase argument must equal the open gate (one copy, in the resolver).
- Agent approves with no operator turn: the unused prompt stamp after the gate opened, and the main-session caller check.
- One "approve" walking several manual checkpoints in a row: the stamp is single use.
- Satellite reject's 0.3.0 approve path refused once the approval-skill check sits in the resolver (B P9, C): it passes the owning skill's name.
- An approval no one can audit: the outcome record keeps the operator's words (non-blank, function check only) and the consumed prompt's id with an `origin` naming the script.

```text
1a / 2a
operator: "looks good, ship it"
   |
UserPromptSubmit hook --> stamp prompt (id, time)
   |
agent recognizes approval
   |
bun approve-checkpoint.ts --phase site-client-review --words "looks good, ship it"
   |  main session? unused stamp after gate opened?
   v
resolveGateTransition: phase == open gate? approval_skill? deliverables?
   |
state.md advances, outcome records words + prompt id
```

## Taken

A's picks under full autopilot, 2026-11-22: 1a, 2a, 3a.

- 1a: the satellite route already proves an agent-run script naming the gate; a skill adds a dispatch per checkpoint (speed, price) and a model call per prompt is paid and still a guess. Signposts 4a (hooks keep safety only) and the lock ("enough that the agent recognizes the operator approved"). Rejected 1b, 1c.
- 2a: one rule definition every caller passes (signpost 3a); the hook's SKIP path keeps working without its own copy. Rejected 2b (two copies of one rule). This was A's map position (script) changed after B's rebuttal; C agrees.
- 3a: SKIP and RESUME are deliberate own-line operator commands outside the lock, and `blueprint-call.md` plus `manual-phase-close.test.ts` depend on them; moving them widens scope with no misfire on record. Rejected 3b (B withdrew it). A's map `--stop` script action dropped: `stopped` keeps its satellite writer and nothing else needs a stop action.
- Binding decisions: the guard list in 2a; the outcome record fields; the prompt stamp excludes task notifications; recorded replays get a new driver step; menus outside the match stay. No standing dissent.

### 2026-11-22 correction after the final-shape check (../slots/final-shape-B.md, ../slots/final-shape-C.md)

A's corrections under autopilot, one batch. Supersedes the guard placement and the `--words` argument in 2a.

- The deliverable check runs in `approveCheckpoint` and `skipCheckpoint` before the locked transition, never inside `withProgression`: `recordDeliverableOutcome` takes the same non-reentrant state lock (B X1, C 1). Every caller still passes it, since all enter through `resolveCheckpointGate`.
- The phase and `approval_skill` guards read state only and sit inside `resolveGateTransition`. The phase check applies when the caller names a phase (the approve script, `approveSatelliteGate`); SKIP names none and keeps its own target derivation, `unrunCheckpointSkipTarget` included (B X2, C 2). The `approval_skill` refusal passes only a caller that names the owning skill: `admin-satellite-approve/scripts/resolve-gate.ts` `approveSatelliteGate` passes phase `network-human-gate` and owner `admin-satellite-approve`, and `admin-satellite-reject/scripts/resolve-gate.ts`'s approve branch passes the owner (C 2).
- The hook stores the operator prompt's text with the stamp under the stamp's own key (not the host `prompt_id`); the approve script takes only `--phase` and copies the words from the stamp into the outcome record. No `--words` argument (B X3).
- The stamp is consumed inside `resolveGateTransition`'s one mutation, only when the transition resolves; a refusal leaves it unused (C 3).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot, one batch. Supersedes the separate stamp field, "after gate.createdAt" and "single use" checks, and "the phase check applies when the caller names a phase" above.

- The stamp lives on the open gate (`CheckpointGateState`): the hook writes the latest operator prompt's key, time and text onto the gate only while it awaits approval, and stores nothing for a task notification or with no gate awaiting. The gate is deleted on resolve and created fresh per phase, so "after the gate opened", single use and consume-on-resolve hold by construction, with no `HookStateData` field and no state write when no gate awaits (B A10).
- The stamp is a non-exiting side effect in `dispatchPrompt`, right after `handleTaskNotification` and before `handleCompactBoundary`; compact, `RESUME`, SKIP, parallel override and the completion-notice drain still run on every prompt (C).
- Approve always names its phase; only skip names none. Both satellite scripts pass phase `network-human-gate` and the owner name, and fail on a result that is not `resolved` instead of writing network state (B A7, C2).
- `origin` per caller: the approve script's name for the script, `user-command` for SKIP, the owner skill name for the satellite scripts (B A6).
- The deliverable check reaches the resolver without a new import cycle (`hook-state-checkpoint.ts` to `deliverable-verification.ts` to `log-facts.ts` to `hook-state` is one); how is open for the plan (B C1).
- The approve script prints the grouped held list the hook prints today on a resolved approve (`renderHeldPrint`), and the `approval_skill` refusal names the owning skill (B A3, A5).
