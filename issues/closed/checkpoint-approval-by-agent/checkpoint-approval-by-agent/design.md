# Design: checkpoint-approval-by-agent

## Binding decisions, verbatim

### Seed decision (issues/chart/hook-guards/forks/seed-796.md)

## Operator decision (Ivan Juras, 2026-11-21)

- Checkpoint approval no longer depends on a fixed letter or word. The deterministic approval ceremony (the `A` / `APPROVE` match and the A/B/C/D option menu it serves) is removed.
- Any word of approval counts. It is enough that the agent recognizes the operator approved.
- Approval is still required at every checkpoint. Only the ceremony goes.
- This applies across the framework.

Not in scope: changing this on the Buffalo Exterminators project. It is for future projects.

seed decision from Tamdoma/tamdoma-framework#796, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Checkpoint approval by the agent (issues/chart/hook-guards/forks/approval-record.md)

A's picks under full autopilot, 2026-11-22: 1a, 2a, 3a.

- 1a: the satellite route already proves an agent-run script naming the gate; a skill adds a dispatch per checkpoint (speed, price) and a model call per prompt is paid and still a guess. Signposts 4a (hooks keep safety only) and the lock ("enough that the agent recognizes the operator approved"). Rejected 1b, 1c.
- 2a: one rule definition every caller passes (signpost 3a); the hook's SKIP path keeps working without its own copy. Rejected 2b (two copies of one rule). This was A's map position (script) changed after B's rebuttal; C agrees.
- 3a: SKIP and RESUME are deliberate own-line operator commands outside the lock, and `blueprint-call.md` plus `manual-phase-close.test.ts` depend on them; moving them widens scope with no misfire on record. Rejected 3b (B withdrew it). A's map `--stop` script action dropped: `stopped` keeps its satellite writer and nothing else needs a stop action.
- Binding decisions: the guard list in 2a; the outcome record fields; the prompt stamp excludes task notifications; recorded replays get a new driver step; menus outside the match stay. No standing dissent.

#### 2026-11-22 correction after the final-shape check (../slots/final-shape-B.md, ../slots/final-shape-C.md)

A's corrections under autopilot, one batch. Supersedes the guard placement and the `--words` argument in 2a.

- The deliverable check runs in `approveCheckpoint` and `skipCheckpoint` before the locked transition, never inside `withProgression`: `recordDeliverableOutcome` takes the same non-reentrant state lock (B X1, C 1). Every caller still passes it, since all enter through `resolveCheckpointGate`.
- The phase and `approval_skill` guards read state only and sit inside `resolveGateTransition`. The phase check applies when the caller names a phase (the approve script, `approveSatelliteGate`); SKIP names none and keeps its own target derivation, `unrunCheckpointSkipTarget` included (B X2, C 2). The `approval_skill` refusal passes only a caller that names the owning skill: `admin-satellite-approve/scripts/resolve-gate.ts` `approveSatelliteGate` passes phase `network-human-gate` and owner `admin-satellite-approve`, and `admin-satellite-reject/scripts/resolve-gate.ts`'s approve branch passes the owner (C 2).
- The hook stores the operator prompt's text with the stamp under the stamp's own key (not the host `prompt_id`); the approve script takes only `--phase` and copies the words from the stamp into the outcome record. No `--words` argument (B X3).
- The stamp is consumed inside `resolveGateTransition`'s one mutation, only when the transition resolves; a refusal leaves it unused (C 3).

#### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot, one batch. Supersedes the separate stamp field, "after gate.createdAt" and "single use" checks, and "the phase check applies when the caller names a phase" above.

- The stamp lives on the open gate (`CheckpointGateState`): the hook writes the latest operator prompt's key, time and text onto the gate only while it awaits approval, and stores nothing for a task notification or with no gate awaiting. The gate is deleted on resolve and created fresh per phase, so "after the gate opened", single use and consume-on-resolve hold by construction, with no `HookStateData` field and no state write when no gate awaits (B A10).
- The stamp is a non-exiting side effect in `dispatchPrompt`, right after `handleTaskNotification` and before `handleCompactBoundary`; compact, `RESUME`, SKIP, parallel override and the completion-notice drain still run on every prompt (C).
- Approve always names its phase; only skip names none. Both satellite scripts pass phase `network-human-gate` and the owner name, and fail on a result that is not `resolved` instead of writing network state (B A7, C2).
- `origin` per caller: the approve script's name for the script, `user-command` for SKIP, the owner skill name for the satellite scripts (B A6).
- The deliverable check reaches the resolver without a new import cycle (`hook-state-checkpoint.ts` to `deliverable-verification.ts` to `log-facts.ts` to `hook-state` is one); how is open for the plan (B C1).
- The approve script prints the grouped held list the hook prints today on a resolved approve (`renderHeldPrint`), and the `approval_skill` refusal names the owning skill (B A3, A5).

The lock has no `Done when:`. Done-criteria 1, 2 and 7 are the door's reading of its clauses, labelled as such.

## Pitfalls and exclusions

Pitfalls avoided (the fork's, as corrected above): approval for the wrong gate (phase must equal the open gate); agent approval with no operator turn (stamp on the gate, main-session caller); one "approve" walking several checkpoints (the stamp dies with its gate); the satellite reject 0.3.0 path (passes the owner); an approval no one can audit (outcome keeps the operator's words, the stamp key and a truthful `origin`).

Exclusions: `effort-from-transcript` owns #822; menus no word match serves (`parallel.md` "Completion Checkpoint", compliance metrics, the `CONFIRM` prose) stay; the Buffalo project is not changed.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md, interpreted for this leaf: whether a reply is an approval is the orchestrator model's choice, recorded by the script call and the operator's words in the outcome record, and takes no test or keyword check. Scripts decide only one-right-answer facts: the gate exists and is open, the phase matches, the gate holds a stamp, the stamp is not from a task notification, the caller is not forked, the deliverable check passes. Each refusal in criterion 3 is a consequential negative written at charting. Criterion 1 is a bug fix and shows red on main first. Tests run hooks on temp project roots through the existing harness (`tests/harness/temp-project-root.ts`), never with cwd at the live worktree (learnings/LESSONS.md, 2026-09-12). Recorded replays get a new driver step and are never hand-patched. One real operator-prompt payload and one real task-notification payload are captured by a stdin dump in the implementer's own session and committed as fixtures; every existing UserPromptSubmit payload is hand-made. No paid call, no live run.

## Leaf architecture

- Owned code: `.claude/hooks/userprompt/userprompt-controls.ts` (`checkpointDecision` deleted, `handleCheckpoint` replaced by the stamp, `dispatchPrompt` ordering as above; `handleCheckpointOverride` drops its own `approval_skill` and deliverable copies now held by the resolver), `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`resolveCheckpointGate`, `approveCheckpoint`, `skipCheckpoint`, `resolveGateTransition`, the `actionMap`, the "approve or stop, SKIP is refused" message), `.claude/hooks/infrastructure/hook-state-core.ts` (`CheckpointGateState` stamp, `CheckpointOutcome.origin` values, `review` and `changes` removed), new `.claude/workflow/scripts/approve-checkpoint.ts`, `.claude/hooks/pretool/pretool-bash-lease.ts`, `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts` (block message), `.claude/workflow/scripts/run-satellite-live-replay.ts` (`PENDING_GATE_STATUSES`), `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`, `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts`.
- Owned prose: `.claude/workflow/orchestrator/interaction-checkpoints.md`, `.claude/docs/phase-lifecycle.md`, `.claude/schemas/blueprint.schema.yaml` (the `approval_skill` description), `.claude/workflow/templates/state-template.md` (status values), `.claude/skills/admin-satellite-approve/SKILL.md` step 5.
- Owned tests: every test that sends an approve word to the hook, calls `resolveCheckpointGate` with `approve`, or seeds a deleted status, wherever it lives (known: `checkpoint-skip`, `checkpoint-approval-skill`, `userprompt-deliverable-gate`, `userprompt-controls`, `resolve-gate`, `phase-advance-replays`, `session-lease-replay`, `promotion-recheck`, `.claude/skills/test-audit-live-site/test/blueprint-checkpoint.test.ts`, `.claude/skills/admin-satellite-discard/test/intent-approve.test.ts`).
- Interface: `bun .claude/workflow/scripts/approve-checkpoint.ts --phase <phase>`; exit 0 on approval, non-zero with one refusal line otherwise.
- State consumers of the gate and outcomes: `checkpoint-gate.ts` (absent or approved allows), `advance-phase.ts`, `run-satellite-live-replay.ts`, `admin-satellite-approve` `isCheckpointPending`, `gates.ts`. Open for the plan: confirm no other reader of `reviewing` or `changes_requested`, and how the stamp tells a task notification apart (the `<task-notification>` prefix and `batchCompletionLine` are the known signals; the captured fixture decides).
- Dependencies: none. File overlap with `walk-gates-carry-phase` (reads `hook-state-checkpoint.ts` record sweeps) is not a dependency.
