# Territory map, hook-guards, slot B, 2026-11-22

Written blind. Main at 79ddb36cf2. `H` = `.claude/hooks`. Facts gathered by Haiku readers are spot-checked where a pick depends on them; unchecked ones are marked (low).

## 1. Seeds against main

| Seed | Mechanism on main | Status | Commit |
|---|---|---|---|
| #796 | `H/userprompt/userprompt-controls.ts` `checkpointDecision` still matches `A`, `APPROVE`, `B`, `C`, `D` on the whole prompt; `handleCheckpoint` applies it to whichever gate is open | unchanged | none since 1533d719d7 on that logic (19e866c4b3 only touched `deliverableRefusal`) |
| #822 | `H/posttool/posttool-taskstop-skill.ts` `effortLevelOf` passes the payload's `effort.level` as `hookEffortLevel`; `H/infrastructure/effort-guard.ts` `classifyEvidence` `hookOk` turns it into `mismatch`; `effort-evidence.ts` `mismatchReason` falls through to `hook-effort-mismatch` | unchanged | 38d6fe1131 (#688) fixed a different path |
| #830 | `H/infrastructure/step-commit.ts` `renderHeldPrint` groups by (reason, step, skill); both joins in `userprompt-controls.ts` and the one in `hook-state-tracking.ts` `takeCompletionNotices` call it | fixed | 053cbb7f3a |
| #831 | `H/infrastructure/verification-gates.ts` `gateInputs` drops directory inputs; dist gates bind the published build record through `gateRunCurrent` `buildCurrent` | fixed | bfa99cc5bd |

Release lag: neither fix commit is an ancestor of 1533d719d7. Buffalo's `step-commit.ts` has no `renderHeldPrint` and its `gateInputs` is the old five-parameter form that binds directories (Buffalo `.claude/installed-release` 33ddfafc53). Both seeds were filed against code older than the fix. Neither fix reaches Buffalo, and lock 6a says it stays that way.

Replays on the seeds' own evidence:

- F1 (#830, run today). Input: Buffalo's saved hook output `~/.claude/projects/-home-ivan-Work-personal-Net-Reach-Consulting-Buffalo-Exterminators/3b1c7061-…/tool-results/hook-9b36a5bb-…-UserPromptSubmit-93dda0be-2-additionalContext.txt`, 191 held lines, 49,362 bytes. Parsed back into entries and passed to main's `renderHeldPrint`: 5 lines, 534 bytes (4 group lines plus the reader line). #830 is fully closed by 053cbb7f3a. The closed leaf's own test used one uniform 318-path group (`H/tests/held-files.test.ts`), so this is the first real-shape proof.
- F2 (#831, named, not run). Smallest replay: load the 19 gates of `.claude/skills/dev-build-astro/verification-gates.json`, bind them to a committed copy of Buffalo handoff `871ba43a-….json`, record a passed run per gate, write one file under `website/src/data`, and assert every run is still `gateRunCurrent`. Needs no gate script to run and no model.
- F3 (#831 uncovered part, low). After the fix, gates that read source and take only directory arguments (`motion-coverage`, `composition-coverage`) bind no input beyond their script and config. Inside one attempt a source edit no longer voids their pass. This is the opposite fault and belongs to truthful-gates or the open `one-gate-path` leaf, not here. The seed's own complaint is closed.

## 2. #796 end to end

Who asks: the orchestrator, from `.claude/workflow/orchestrator/interaction-checkpoints.md` "Post-Phase Checkpoint Protocol" step 4 (two A/B/C/D menus).

Who arms the gate: `H/posttool/posttool-core.ts` `checkedProgression` on a checkpoint phase's completion, and `hook-state-checkpoint.ts` `armManualCheckpointGate` on entry to a manual checkpoint phase.

What the hook does with a reply (`handleCheckpoint`):

- approve: refuses on `gate.approval_skill`, refuses on `deliverableRefusal`, else `resolveCheckpointGate` → `approveCheckpoint` → `resolveGateTransition('approved')`, which advances `state.md`, deletes the gate, writes `checkpoint_outcomes[...]` with `origin: 'user-command'` and commits step outputs.
- review, changes, stop: `resolveCheckpointGate` sets `status` to `reviewing`, `changes_requested` or `stopped`.
- Every other prompt: nothing. The hook never blocks a prompt.

Consumers of each state:

| State | Writers | Readers that branch on it | Deletable |
|---|---|---|---|
| `awaiting_user` | `checkedProgression`, `armManualCheckpointGateForPhase` | `checkpoint-gate.ts` rule, `handleCheckpoint` | no |
| `reviewing` | `resolveCheckpointGate` action `review` only | none of its own; every reader treats it as pending | yes |
| `changes_requested` | action `changes` only | none of its own | yes |
| `stopped` | action `stop` from the hook, and `admin-satellite-reject/scripts/resolve-gate.ts` (two call sites, spot-checked) | `checkpoint-gate.ts` `checkpoint-stopped` (blocks every spawn), `handleResume`, `handleCheckpointOverride`, `resolveGateTransition` skip refusal, `admin-satellite-approve` `isCheckpointPending` | no, the satellite reject path writes it |
| `approved`, `skipped` | set and deleted in the same mutation | only on hand-written state | the gate value yes, the `checkpoint_outcomes` record no |

`approval_skill` (#515): set only on `network-human-gate` in `satellite-network-v2.md`. The refusal lives only in the hook. `resolveCheckpointGate` has no such check, so any script that imports it resolves any gate. `admin-satellite-approve/scripts/resolve-gate.ts` `approveSatelliteGate` checks the phase name itself and then calls the same function. This is already an agent-run script recording an approval.

`CHECKPOINT OVERRIDE: SKIP`: a literal line match in `handleCheckpointOverride`. It runs the same transition as approve and is refused at `approval_required` phases, so it can do strictly less than approve. `blueprint-call.md` "Drive Rule" and "Abort Rule" use it as the operator's decline answer, and `manual-phase-close.test.ts` asserts that literal text.

Agent-recognition design (B's proposal):

- D1 Recorder: the orchestrator runs one script that names the gate, for example `resolve-checkpoint.ts --phase <name> --outcome approved`. It calls the existing `resolveCheckpointGate`. A skill costs a dispatch per approval. The hook cannot judge intent without a keyword or a paid model call.
- D2 Guards that stay, each with one right answer:
  - G1 the named phase equals the open gate's phase and phase entry (the `invalid-gate` branches of `resolveGateTransition` already cover stale and mismatched gates).
  - G2 deliverable verification passes. `deliverableRefusal` moves from the hook into the resolver so every caller gets it.
  - G3 the `approval_skill` check moves into `resolveGateTransition`. The generic script is refused and the owning skill's script passes its own name.
  - G4 an operator prompt arrived after the gate opened and no earlier resolution used it. The hook stamps each `UserPromptSubmit` that carries no `<task-notification>`. No such stamp exists today (no prompt field in `HookStateData`, low).
  - G5 the caller is the main session. `H/pretool/pretool-bash-lease.ts` already refuses forked callers of `select-mockup.ts` by `agent_id`. The approval script joins that list.
- D3 Record: the `checkpoint_outcomes` entry stores the consumed prompt's id and a truthful `origin`. Today `origin` is the literal `'user-command'` even when a skill script approves.

Limit of G4: host docs (section 3) say `UserPromptSubmit` also fires for scheduled tasks, subagent reports and messages from other sessions, and no input field tells them apart. G4 proves a prompt arrived, not that a human approved. That call is the agent's, which is what the lock says.

## 3. #822

Host contract. Source: `https://code.claude.com/docs/en/hooks.md` "Common input fields", "PostToolUse input", "SubagentStop input", read 2026-11-22 through the claude-code-guide agent.

- `effort.level` is "the effort level setting when the hook runs". The docs never say whose level it is for a tool call that targets another agent. A PostToolUse hook fires in the caller, so for TaskStop it is the caller's level (inferred from the docs, confirmed by Buffalo record `8e7cf6e0-…`: 172 of 172 fork entries at `medium`, `hook_effort_level: high`).
- The TaskStop payload names the target only by `tool_input.task_id` and `tool_response.task_id` and `task_type`. It carries no `agent_id`, no fork transcript path and no fork effort. Committed real payload: `H/tests/fixtures/outcome-spine/stage-7/taskstop-worker.json`. It cannot tell caller from fork because both ran at `low`.
- Whether SubagentStop fires for a TaskStop-stopped fork is undocumented. The hook header says it does not on 2.1.276.
- Transcript entry format is "internal to Claude Code and changes between versions". The per-entry `effort` the classifier reads is not a documented contract.

What the hook can know: it already derives the fork's transcript (`deriveAgentTranscriptPath`) and `buildForkEvidence` already reads every assistant entry from it. The only wrong input is `hookEffortLevel`.

Should TaskStop record effort evidence: yes from the transcript, no from the payload. The hook's other job, closing the stopped dispatch through `completeDispatch`, is needed or the slot leaks to TTL.

Is the block a 4a guard: no.

- The spend guard is the launch check in `H/pretool/pretool-skill.ts` (`effort-guard.ts` `evaluateDispatch`). It runs before money is spent.
- The `effort-failure` branch of `enforcement/rules/verification-gate-failure.ts` runs after the spend. It stops every other skill until the same skill reruns, which costs more. It is a workflow check on evidence.
- It has blocked valid work four times: #104, #324, #688, #822 (closed leaves `inline-effort-block`, `effort-failure-reruns`, `synthetic-turn-evidence`, and this seed). Buffalo's 565 records hold one real mismatch (`model-mismatch`, line 126).

Second ask (clear without a rerun): `H/scripts/effort-evidence-reconcile.ts` targets only dispatches with an open pending inline completion or deferred progression, and `rebuildInput` feeds the stored `hook_effort_level` back in, so a re-read reproduces the false mismatch. With the hook level gone and open `effort_failures` added as targets, record `8e7cf6e0-…` re-reads as `verified` and `clearEffortFailure` runs.

## 4. Hooks against 4a

| Hook or rule | Class | Evidence | This chart |
|---|---|---|---|
| `userprompt-controls.ts` `checkpointDecision`, `handleCheckpoint` | workflow check done by word match | #796, #515 | delete; move to the resolver script (the checkpoint step's own boundary) |
| `userprompt-controls.ts` held print | context spend | #699, #830, fixed | keep, close seed |
| `posttool-taskstop-skill.ts` dispatch close | bookkeeping | none | keep |
| `posttool-taskstop-skill.ts` `effortLevelOf` | evidence the hook cannot know | #822 | delete |
| `verification-gate-failure.ts` `effort-failure` | workflow check named as a veto | #104, #324, #688, #822 | fork K2 |
| `pretool-skill.ts` launch effort guard | spend guard | #67, #71, #86 fixed | keep, out of scope |
| `checkpoint-gate.ts` rule | hard safety (approval authority) | none | keep; reword the A/B/C/D block message |
| `pretool-bash-lease.ts` | hard safety (main-session-only writers) | none | gains G5 |
| `validation/validate-orchestrator-work.ts` `validateWritePath` | safety-shaped workflow check | #15, #661, #33 false blocks (closed); #808 under-block through Bash | fork K4 |
| `H/pretool/pretool-grep.ts` | unregistered | `hook-runtime-overhead.test.ts` asserts it is not registered | removal R7 |

Caller-unbound window: `validateWritePath` `workerAdmitted` is true for any non-empty `caller.agentId` when any live window covers the path. `SkillDispatch` holds `window_key` and `agent_id`, and `H/infrastructure/agent-ledger.ts` stores `children/<childAgentId>` per agent, so a nested worker's parent chain is on disk. Binding is possible. It would not have stopped #808, because Bash writes never reach this hook.

Out of scope, one line: `phase-sequence`, `user-phase-gate`, `handoff-schema`, `manifest-enforcement`, `context-embed`, `parallel-execution`, `browser-path-policy`, the `index.ts` validators, `pretool-read`, `pretool-agent`, `pretool-personal-browser`, `typed-entry` and the lifecycle recorders have past misfires that closed leaves already fixed, and no seed here touches them. Open leaf `handoff-inputs-checked` (design line 66) expects this chart might move the pretool handoff-schema rule. It does not.

## 5. Open forks

- K1 #796, how much of the gate logic leaves the hook?
  - O1 approve only. The script records approvals. `SKIP` and `RESUME` stay literal tokens in the hook. Removes `checkpointDecision`, `handleCheckpoint`, two states and the menus. Leaves two resolution paths with different guards.
  - O2 (recommended) all of it. The same script takes `--outcome approved|skipped|resumed`, and the hook only stamps prompts. Also removes `handleCheckpointOverride` and `handleResume`. Could break: `blueprint-call.md` and its literal-text test need a rewrite, and an operator who types the old token now depends on the agent reading it.
  - O3 keep the hook as recorder with a wider word list. Breaks the lock. Listed only to rule it out.
- K2 #822, what does a mismatch stop?
  - O1 delete `hookEffortLevel` at TaskStop only and extend reconcile. Smallest. Leaves `hook-effort-mismatch` reachable from SubagentStop and leaves the block-everything rule.
  - O2 delete `hookEffortLevel` everywhere (`subagentstop-skill.ts`, `posttool-skill.ts` early stop, `recheck-completion.ts`, reconcile) with `hookOk` and the `hook-effort-mismatch` reason. The transcript is the one home of what ran. Could break: a real case where the hook level is right and the transcript wrong. None is on record.
  - O3 (recommended) O2, and a mismatch holds only its own dispatch, as `unverified` already does. The phase still cannot close on a mismatched run. Removes the class behind four misfires. Could invite: a host that ignores pins keeps spending on later dispatches until the first one completes. The launch guard is the stop for known causes.
- K3 #796, the `stopped` state?
  - O1 (recommended) keep the state and its satellite writer, delete only the `D` word match.
  - O2 delete `stopped` and rework `admin-satellite-reject`. Widens into the satellite lane.
- K4 other hooks?
  - O1 (recommended) record only. No seed asks and binding would not have stopped #808.
  - O2 bind the window to its caller through the agent ledger. A repair of scoping, which 4a ranks last. Collides with open leaf `record-amend-skill` (`hook-state-tracking.ts` `buildDeclaredOutputAuthority`), which left binding to this chart.
  - O3 delete the worker branch of the window check. Could invite a fork writing another skill's deliverable through Write.
- K5 closing #830 and #831?
  - O1 the door closes both on F1 and one run of F2.
  - O2 (recommended) one small leaf commits both as real-size fixtures. P8 says landed fixes repeated their fault because the proof was hand-made, and the #699 leaf is an example.

## 6. Removals

- R1 `checkpointDecision` and `handleCheckpoint`. Sole caller is `dispatchPrompt`.
- R2 `reviewing` and `changes_requested`, with the `review` and `changes` actions of `resolveCheckpointGate`. No reader branches on either.
- R3 Menu and token prose: `interaction-checkpoints.md` "Post-Phase Checkpoint (Mandatory)", "Post-Phase Checkpoint Protocol" steps 3.5 to 6, "First-Item Checkpoint", "Checkpoint Example Flow"; `invoke-contract.md` Step 4; `startup.md` "Checkpoint Rule"; `state-template.md` status lists; the `checkpoint-gate.ts` block message.
- R4 `effortLevelOf` in `posttool-taskstop-skill.ts`. Under K2 O2 or O3 also the `subagentstop-skill.ts` copy, `EvidenceObserved.hookEffortLevel`, `hookOk` and the `hook-effort-mismatch` return.
- R5 Under K2 O3: the `effort-failure` branch of `verification-gate-failure.ts` and `effortFailureRerunMatch` (low, its other callers not traced).
- R6 Under K1 O2: `handleCheckpointOverride`, `handleResume`, and the hook-only `approval_skill` refusals after G3 moves them.
- R7 `H/pretool/pretool-grep.ts`, unregistered (low, importers checked by grep only).
- R8 Prose with no code behind it (low): `interaction-checkpoints.md` "Checkpoint Severity" `CONFIRM` token, step 6 "Stop → `blocked: true`", step 7 log to `checkpoints.md`.

Not removed: the menus in `parallel.md` "Completion Checkpoint" and `interaction-checkpoints.md` "Specification Compliance Metrics". No word match serves them (see Q1).

## 7. Proof

Pure script:

- #796 red first: gate open, the hook receives `approve`, the gate must stay open and the stamp must exist. Then the script approves the named gate after a stamp. Refusals: wrong phase, no stamp since the gate opened, stamp already used, notification-only prompt, `approval_skill` phase, open deliverable failure, forked caller.
- #822 red first: a committed copy of record `8e7cf6e0-…` plus its fork transcript rebuilds as `verified`, and reconcile clears the failure. Under K2 O3: a mismatch on dispatch X does not refuse an unrelated skill.
- #830 and #831: F1 and F2 as committed fixtures.

Live session: none required. The agent's recognition of an approval is a model choice. It is read on a run the leaf makes anyway and takes no test. No paid model call is needed by any criterion.

One capture, no model cost: a real `UserPromptSubmit` payload fixture. None is committed, and G4 depends on its fields (`prompt_id` is documented as a common field but unseen here).

## 8. Pitfalls

- P1 Approval recorded for the wrong gate. Removed by G1: the script names the phase and the resolver refuses a mismatch.
- P2 The agent approves without the operator. G4 and G5 remove the no-prompt and forked-caller cases. A cross-session or scheduled prompt still stamps, and nothing mechanical removes that. D3 makes it auditable.
- P3 One "approve" walks through several manual checkpoints in a row. Removed by G4's single use.
- P4 A removed guard was the only spend stop. The launch guard stays. Under K2 O3 a real mismatch still fails its own dispatch.
- P5 A deleted effort check hid a real mismatch. The transcript check stays. Only the payload level goes.
- P6 A host release changes transcript entries and every dispatch reads `effort-mismatch`. Today that blocks all dispatch (the #67 shape). K2 O3 limits it to one dispatch each.
- P7 Recorded replays feed `APPROVE` to the hook (`phase-advance-replays.test.ts`, `session-lease-replay.test.ts`, `promotion-recheck.test.ts`). They need a new driver step, not a patched recording.
- P8 The fork transcript fixture is 2.9 MB and holds client page text (see Q2).
- P9 `admin-satellite-reject` approves the `approval_skill` gate on its 0.3.0 path. Moving G3 into the resolver would refuse it unless it passes the owning skill's name.

## 9. Leaf split

- L1 `checkpoint-approval-by-script` (#796): D1 to D3, G1 to G5, R1 to R3, and R6 under K1 O2. No dependency. No open leaf names `userprompt-controls.ts`, `interaction-checkpoints.md` or `hook-state-checkpoint.ts` as a file it changes. `walk-gates-carry-phase` reads `hook-state-checkpoint.ts` record sweeps only.
- L2 `effort-evidence-from-transcript` (#822): R4, reconcile targets, and R5 under K2 O3. No dependency. `one-gate-path` names reconcile as unaffected.
- L3 `hook-seed-replays` (#830, #831): F1 and F2 as fixtures. No dependency. `one-gate-path` (in `check.review`) adds a gate to `dev-build-astro/verification-gates.json`, so F2 reads the gate list and never copies it.

No leaf waits on another chart. `record-amend-skill` matters only if K4 O2 is picked.

## 10. Operator-only needs

None beyond signposts `## Needs`. Questions for A:

- Q1 Does "across the framework" in the #796 lock cover the letter menus that no word match serves (`parallel.md`, compliance metrics, the `CONFIRM` prose)? B's reading: no. The lock names the match and the menu it serves.
- Q2 May the #822 fixture be a script-made projection of the fork transcript (only the fields the classifier reads), with the capture command recorded? B's reading: yes. A script projection is a re-record, not a hand patch.
- Q3 K1 O2 drops the non-spoofable `SKIP` token the lock does not name. It is inside "only the ceremony goes" on B's reading. A decides.
