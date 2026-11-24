# Map A, hook-guards, 2026-11-22

Written blind (map-B.md and map-C.md not read). Facts gathered with three read-only Haiku explores, spot-checked at the cited lines marked (checked).

## 1. Per seed, main today

- #830 fixed on main for the reported case. `step-commit.ts` `renderHeldPrint` (checked) groups entries by (reason, step, skill), prints one line per group of 2+ and one footer `full list: bun .claude/hooks/scripts/held-files.ts`. Callers: `userprompt-controls.ts` checkpoint approve and skip paths, `hook-state-tracking.ts` completion-notice drain (checked), `advance-phase.ts`. Landed in 053cbb7f3a (#699 leaf `issues/closed/held-print-summary`), tests in eb31cfb7ac (`held-files.test.ts`, 318-path case). Neither commit is an ancestor of Buffalo's 1533d719d7, so the seed is release lag. Replay on the seed's own evidence (checked): the saved hook output `~/.claude/projects/-home-ivan-Work-personal-Net-Reach-Consulting-Buffalo-Exterminators/3b1c7061-.../tool-results/hook-9b36a5bb-...-UserPromptSubmit-93dda0be-2-additionalContext.txt` holds 191 `held:` lines (49.8 KB) in exactly 4 (reason, step, skill) groups: 104 overlapping/dev-build-astro, 57 dirty-tracked/dev-build-astro, 28 dirty-tracked/dev-extract-batch, 2 overlapping/dev-extract-batch. `renderHeldPrint` on those entries prints 4 lines plus the footer. Uncovered part: no cap, so a walk holding files across many (step, skill) pairs still prints one line per pair (low risk; held entries are per dispatch step).
- #831 fixed on main for the reported class. `verification-gates.ts` `gateInputs` drops any input that is a directory, so `${project_path}` (the site root) no longer binds (bfa99cc5bd, #691 leaf `issues/closed/gate-input-scope`). Not an ancestor of 1533d719d7. Uncovered part, low confidence: a path-typed argument that resolves to a file under the project (for example `composition_maps_path`, `forms_path`) still binds that file; no dev-build-astro gate names `website/src/data` (explore F3). The 18-of-19 claim is not reproduced on main. Replay: bind the 19 gates in `dev-build-astro/verification-gates.json` against a copy of the Buffalo site and list their resolved inputs; pass when none sits under `website/src/`.
- #796 unchanged. `userprompt-controls.ts` `checkpointDecision` matches the whole prompt against approve/review/changes/stop words; `handleCheckpoint` applies it whenever the gate is `awaiting_user`, `reviewing` or `changes_requested`, refuses approve when `gate.approval_skill` is set, runs the deliverable check, then `resolveCheckpointGate`. Commits since 1533 on this file are the held print and unrelated fixes.
- #822 unchanged in the TaskStop path. `posttool-taskstop-skill.ts` `effortLevelOf` reads `raw.effort.level` and passes it as the fork's `hookEffortLevel`; `effort-guard.ts` `classifyEvidence` treats a non-null hook level that differs from the pin as `hook-effort-mismatch`. Only `mismatch` writes `effort_failures` (`skill-completion.ts`), and `verification-gate-failure.ts` blocks every unmatched pinned spawn until the same skill reruns. The reconcile script only re-reads dispatches in the pending inline or deferred queues.

## 2. #796 end to end

- Who asks: `interaction-checkpoints.md` prints the Y/N preview and the A/B/C/D menus (PASSED and FAILED) and says the gate clears only on A/Approve or `CHECKPOINT OVERRIDE: SKIP`. Code also accepts APPROVED, B/REVIEW, C/CHANGES/REVISE/REVISION, D/STOP: prose and code already disagree.
- Gate writers: `advance-phase.ts` and `posttool-core.ts` arm `awaiting_user` (with `approval_skill`); `hook-state-checkpoint.ts` `resolveCheckpointGate` maps approve, skip, review, changes, stop.
- State readers: `enforcement/rules/checkpoint-gate.ts` allows absent or approved, blocks stopped; `gates.ts`; `run-satellite-live-replay.ts` PENDING_GATE_STATUSES; satellite resolve-gate scripts. `reviewing` and `changes_requested` have no reader that does anything different from `awaiting_user` (pending, blocked) (low confidence: `gates.ts` bodies not read). `stopped` has one: `resumeCheckpoint` deletes a stopped gate.
- `approval_skill` (#515): satellite gates approve only through `admin-satellite-approve/scripts/resolve-gate.ts`, which calls `resolveCheckpointGate`. Already the "agent runs a script naming the gate" shape.
- `CHECKPOINT OVERRIDE: SKIP`: a literal own-line command, refused for approved, stopped and approval-skill gates. Not the approval ceremony.
- No record of the last user prompt time exists; the gate has `createdAt`.

Design A favors: the orchestrator agent, having recognized in conversation that the operator approved this checkpoint, runs one script naming the gate (`approve-checkpoint.ts --phase <id>`), the same shape as the satellite route. One-right-answer guards in the script: a gate exists for that phase and is open; it has no `approval_skill`; the deliverable check (moved from the hook); a user prompt was recorded after the gate opened (the hook's only remaining checkpoint job is stamping prompt time). Whether the reply was an approval is the agent's choice, recorded with the operator's words in the approval record.

## 3. #822

- Payload: the captured TaskStop fixture `tests/fixtures/outcome-spine/stage-7/taskstop-worker.json` carries `effort.level: "low"` from a proof run; the seed's record shows `high` = the caller. TaskStop's `effort.level` describes the session calling TaskStop, not the stopped fork (inference from both records; host docs not yet cited).
- SubagentStop passes the same field, yet Buffalo has 193 verified medium-pin SubagentStop records from a high-effort orchestrator, so SubagentStop's field is the subagent's or absent (A's reading of `effort-evidence.jsonl`).
- Buffalo `effort-evidence.jsonl`, 565 records: 542 SubagentStop verified, 4 TaskStop (3 unverified incomplete-transcript, 1 false mismatch = the seed), 1 SubagentStop model-mismatch from a `<synthetic>` entry (since fixed, 38d6fe1131), 1 missing input. Zero true mismatches. The TaskStop path produced no true evidence.
- Is the block a 4a guard: the pin decides spend (model and effort) and the record is how a host that ignored a pin is caught before more dispatches run on it, so A reads it as a spend guard. Its misfire is the TaskStop input; narrow that, keep the guard.
- Second ask (clear without full rerun): with the false class gone, an open failure is a real mismatch and rerun is correct; Buffalo's existing record is out of scope (6a).

## 4. Hooks against 4a (only those with evidence)

| Hook | Class | Evidence | Action |
|---|---|---|---|
| UserPromptSubmit checkpoint word match | workflow check posing as safety | #796, #515 | delete the match; approval moves to a script the agent runs |
| `CHECKPOINT OVERRIDE: SKIP` | operator command | none | keep |
| TaskStop effort evidence | spend guard input | #822 | narrow: no hook effort level from TaskStop |
| effort-failure block | spend guard | 0 true hits in 565, but no false hit once TaskStop is narrowed | keep |
| held print | report | #830 fixed | none |
| gate input hashing | gate integrity | #831 fixed | none |
| declared-output write window (`validate-orchestrator-work.ts` `validateWritePath`, caller-unbound) | write safety | no misfire; #808 went through Bash | record only, Off route |

Every other hook: out of scope, no evidence in this chart's intake.

## 5. Forks

- F1 #796 approval record. (a, A) agent runs a script naming the gate; the hook only stamps prompt time; guards above. Removes the match and menu; invites an agent approving on a misread reply (cost; the record keeps the operator's words for audit). (b) every gate gets an `approval_skill` (generalize #515). Removes the match but adds a skill dispatch per checkpoint (slower, more tokens). (c) the hook keeps recording but asks a model to classify the prompt. Adds a paid call per prompt; rejected.
- F2 what happens to review/changes/stop. (a, A) delete the B/C/D words and the `reviewing`/`changes_requested` states (no distinct reader); keep `stopped` reachable through the same script (`--stop`) since `resumeCheckpoint` reads it. (b) keep them as script actions. Low stakes; plan checks readers.
- F3 the prompt-time guard. (a, A) keep: one mechanical fact stops an agent approving a gate the operator never spoke after. (b) drop: no guard, the agent's word alone. (b) is simpler but leaves approval with no operator trace at all.
- F4 #822. (a, A) TaskStop passes no hook effort level; transcript is the only evidence. (b) delete TaskStop effort evidence entirely (record nothing). Leaves a stopped fork with no record. (c) reconcile re-reads TaskStop records. Repairs scoping on top of the misfire; against 4a.
- F5 other hooks. (a, A) record only; no misfire evidence in this chart. (b) bind the write window to its caller. Repair without a misfire; against 4a.
- F6 #830/#831. (a, A) the door replays both on the seed evidence during charting and closes them naming 053cbb7f3a and bfa99cc5bd; no leaf. (b) a verify leaf each. Adds two leaves for a read-only observation.

## 6. Removals

`checkpointDecision` and its four regexes; the checkpoint branch of `handleCheckpoint` (approve and the B/C/D actions); the A/B/C/D menus and "Clears ONLY on explicit user approval (A/Approve)" in `interaction-checkpoints.md`; `reviewing` and `changes_requested` states if F2a; `effortLevelOf` use in `posttool-taskstop-skill.ts`.

## 7. Proof

All pure script, no paid call. #796: hook test that `approve` with a gate open leaves the gate open; script approves the named open gate after a stamped prompt; refuses a wrong phase, an `approval_skill` gate, a failed deliverable check, and no prompt since the gate opened. #822: replay record 8e7cf6e0 as a committed fixture (the fork transcript plus a TaskStop payload with `effort.level: high`) and show no `mismatch` and no `effort_failures` entry; a real mismatch fixture (transcript at the wrong effort) still blocks. #830/#831: charting observations (section 1).

## 8. Pitfalls

- Approval recorded for the wrong gate: the script takes the phase id and refuses when it is not the open gate.
- Agent approves without the operator: the prompt-after-gate stamp; the operator's words in the record.
- The agent asks "reply approve" for a plan while a gate is open (the #796 trigger): no longer harmful, since only a script call clears a gate.
- Removed hook was the only stop on go-live or purchase: no, the gate stays and `checkpoint-gate.ts` still blocks until approved.
- Narrowed TaskStop hides a real mismatch: the transcript efforts still classify; only the caller's field is dropped.
- Prose drift: the orchestrator prose points to the script; no restated rule (3a).

## 9. Leaf split

- L1 `checkpoint-approval-by-agent` (#796): hook match removed, `approve-checkpoint.ts`, prose menu removed. No dependency.
- L2 `taskstop-effort-from-transcript` (#822). No dependency.
Both parallel. Collision check needed against open leaves walk-gates-carry-phase and one-gate-path (file overlap only, not a dependency). #830, #831: door closes after replay.

## 10. Needs

None beyond signposts. No paid call, no live change.
