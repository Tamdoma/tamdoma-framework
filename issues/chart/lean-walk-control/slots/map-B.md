# Map B: lean-walk-control (opening territory map)

Slot B, 2026-12-05, main at 49106eb475. No other seat's map was read.

Method: five read-only inventory agents read the code. I spot-checked the functions my picks depend on (`posttool-core.ts` `checkedProgression`, `session-lease.ts` `withLeaseAdmission`, `advance-phase.ts` `decide`, `userprompt-controls.ts` `stampCheckpointPrompt`). Line counts are `wc -l`. Items I did not check myself are marked (low).

Side effect to report: two of my read agents ran grep commands whose text named `approve-checkpoint.ts` and `select-mockup.ts`. The `selection-writer` branch refused them and appended 4 lines to `.git/tamdoma-blocks.jsonl` (15:18:00Z to 15:20:20Z, session `8e1ca8a7`). The repo tree is untouched. The census should not count those 4 rows as walk stops.

## 1. Walk control today

Headline facts:

- H1 Size: about 28,000 source lines in about 70 files, 16 registered hook entries (`.claude/settings.json` hooks block). The walk-control test groups hold about 186 files and 108,000 lines of `.claude/hooks/tests/` (low, grouped by file name).
- H2 State: one JSON file per workspace, `orchestrator/.hook-state.json`, 29 keys behind one lock (`hook-state-core.ts` `HookStateData`, `mutateHookStateStrict`). `SkillDispatch` has 38 fields. 35 status vocabularies.
- H3 The phase tuple (`phase`, `current_phase_index`, `phase_entered_at` in `orchestrator/state.md`) has six live writers: `advance-phase.ts` `decide`, the completion hook (`posttool-core.ts` `checkedProgression`, auto-advance), `enterBlueprintChecked`, `rewindChecked`, `reconcileChecked`, and `resolveGateTransition` (approve and skip). A seventh, `advancePhase`, is unlocked and only two replay scripts call it.
- H4 Completion hooks never stop a tool call. All four exit 0. A "blocked" verdict is a saved record that later refuses the advance (`advance-phase.ts` `pendingRefusals`, `triageRefusals`, the plain-phase record checks in `decide`).
- H5 `advance-phase.ts` `decide` is exported but not pure. It mutates hook state on refusal paths, reads handoff, manifest and gate files, and calls `Date.now()`.
- H6 The lease guards less than its name says. Ownership is `session_id` equality with a 31-minute idle window (`session-lease.ts` `withLeaseAdmission`). Only Skill admission and hook progression check the owner. Every walk command takes the lock only (`withLeaseLock`), so any session can advance, enter, rewind or approve.
- H7 Fleet census (`.claude/scoreboard/census.md`, run 2026-12-04, my sums): 2,677 dispatches, 423 repeat dispatches, 528 stops. Walk-control codes: hook crashes 131 (`pretool-write-error` 111, `pretool-skill-error` 20), log form 40 (`log-route` 36, `log-facts-unresolved` 4), `selection-writer` 19, `owned-by-other` 5, effort 6, `phase-sequence` 3, `checkpoint-ambiguous` 2, `verification-gate` 1. The census counts hook refusals only. Saved completion verdicts that later refuse an advance are not in it.
- H8 No test walks a whole blueprint through the hook entries. The closest is a 4-phase case in `tests/phase-advance-replays.test.ts` that seeds `state.md` by hand.

Jobs, marked against Q1 1a:

| Code | Job | Where | Lines | Mark |
|---|---|---|---|---|
| J1 | Admit a dispatch | `pretool/pretool-skill.ts`, `infrastructure/enforcement/` (engine and 9 rules), `validation/validate-phase-sequence.ts`, `validate-handoff-schema.ts`, `validate-orchestrator-work.ts`, `pretool/declared-output-window.ts`, `pretool/pretool-agent.ts`, `infrastructure/handoff-resolver.ts` | 6,650 | Split by rule. Phase order: `phase-sequence`. Approval P6: `checkpoint-gate`, `user-phase-gate`. Protection P3: handoff path ids, `INV_*`, declared output window. Protection P8: `undeclared-agent`, `agent-lookup-failed`. Record only: `manifest-enforcement`, `context-embed`, `parallel-execution`, `verification-gate-failure`, `resume-dispatch`, `retired-dispatch`, slot claims, effort guard, host version. |
| J2 | Track a running dispatch | `infrastructure/hook-state-tracking.ts`, `hook-state-core.ts`, `hook-state.ts`, `hook-state-gates.ts`, `running-dispatches.ts`, `agent-ledger.ts`, `transcript-position.ts`, `posttool/lifecycle-posttool.ts`, `subagentstart-lifecycle.ts`, `posttool-taskstop-skill.ts`, `posttool-failure-skill.ts`, `dispatch-costs.ts` | 5,900 | Record only, except one thing: the worker-to-scope binding that P3, P4, P7 and P8 read (`runningDispatches`, `resolveDispatchByAgent`, `active_declared_output_windows`). |
| J3 | Judge completion | `posttool/skill-completion.ts`, `posttool-skill.ts`, `posttool-core.ts`, `subagentstop-skill.ts`, `pretool/pretool-handback.ts`, `infrastructure/exit-refusal.ts`, `context-delivery.ts`, `absent-child-proof.ts`, `deliverable-verification.ts`, `verification-gates.ts`, `residue-triage.ts`, `skill-log-resolution.ts`, `halt-signal.ts`, `scripts/recheck-completion.ts` | 6,480 | Record only, model decides. Its objective parts (declared output exists, gate result) belong to the advance decision. Its form parts go: `LOG_FACTS_UNRESOLVED`, the reply leg of `HALT`, `STATUS_FAILED`, the placeholder word scan. |
| J4 | Gate an advance | `workflow/scripts/advance-phase.ts`, `infrastructure/hook-state-checkpoint.ts` (shared with J5), `enter-blueprint.ts`, `rewind-phase.ts`, `reconcile-phase.ts`, `validation/validate-progression-tuple.ts`, `infrastructure/phase-actor.ts` | 4,450 | Phase order. `progression-tuple` is P6. |
| J5 | Checkpoints and approvals | `enforcement/rules/checkpoint-gate.ts`, `user-phase-gate.ts`, `workflow/scripts/approve-checkpoint.ts`, `select-mockup.ts`, `userprompt/userprompt-controls.ts`, `validation/validate-selection-fields.ts`, `pretool/pretool-bash-lease.ts` | 1,230 outside shared files | Operator approval, P6. The same Bash hook also holds P8 `worker-command-undeclared`. |
| J6 | Lease | `infrastructure/session-lease.ts`, `release-session-lease.ts`, `posttool/posttool-read.ts`, 12 `refreshLease` call sites | 430 | Goes (N3 row, operator ok). Replacement is fork K5. |
| J7 | Effort evidence | `infrastructure/effort-evidence.ts`, `effort-guard.ts`, `effort-settings.ts`, `scripts/effort-evidence-reconcile.ts`, `effort-preflight.ts` | 1,835 | Record only (fork K3). |
| J8 | Receipts and ledgers | `infrastructure/walk-receipt.ts`, `block-ledger.ts`, `hook-logger.ts`, `effort-guard-decisions.jsonl`, `effort-evidence.jsonl` | 480 | Record. No phase-end record exists. `deleteBlueprintPhaseRecords` deletes the closed phase's records. |
| J9 | Log form | `validation/validate-log-route.ts`, `infrastructure/log-facts.ts` | 800 | Form. Goes (fork K4). |
| J10 | State machine file | `workflow/state-machine.json`, `validation/validate-state-transition.ts` | 164 | Dead. `hooks/index.ts` `preWriteValidation` never passes `previousState`, so the check cannot run. |
| J11 | Write entry | `hooks/index.ts` | 387 | Stays for P3, P4, P5, P6 validators. Walk-state members: `validateProgressionTuple` and `validateSelectionFields` stay (P6), `validateStateTransition` and `validateLogRoute` go, `refreshLease` goes. |

Deletions that need no fork (no live caller, carried answer 8a): `state-machine.json` with `validate-state-transition.ts`, `advancePhase` and `advancePhaseFromSnapshot`, `effort-preflight.ts`, state keys `last_fulfilled_skill`, `last_fulfilled_at`, `checkpoint_outcomes` and `retired_signals` (written, never read), exports `getCohortTracker`, `drainPendingStop`, `matchDeclaredOutputWindow`, `getNoticeStats` (low, grep based).

## 2. Forks

Two of my picks read a lock rather than follow its plain words. K2 reads "phase order" as including "this phase's declared outputs exist". K4 keeps one capped worker-exit check. The door should confirm both readings.

### K1. Who writes the phase tuple, and what triggers it (X2)

Q1 1a already fixes "one pure decide function, triggered by the advance command". The open part is whether anything else may still write the tuple.

- K1a One command is the only writer. Hooks never write the tuple. Approve, skip, enter and rewind call the same decide function with a different action.
- K1b The command, plus a thin PostToolUse hook that calls the same decide after a completion.
- K1c Keep today's six writers and share one helper.

Could break or invite: K1a costs one extra Bash call per phase, and a model that forgets it gets a `phase-sequence` refusal that names the command. K1b keeps today's "passed but not advanced" gap (`posttool-core.ts` `checkedProgression` returns nothing to the verdict) and puts a tuple write in a hook that fails open. K1c keeps `reconcile-phase.ts`, which exists only to repair drift between writers.

Pick K1a. One writer removes the stale-tuple class (`stale-phase-completion`, the reconcile script) instead of guarding it. Store the phase name as the fact and derive the index, so the two cannot disagree.

### K2. What the decide function reads

- K2a Saved facts at call time only: the tuple, the phase definition, each declared output present and newer than `phase_entered_at`, each manifest unit's output present, the result of the kept exact-fact gates (the command runs the gate scripts and passes results in), and the approval record for a checkpoint phase. No dispatch record is read.
- K2b Dispatch records and completion verdicts as today, tidied.
- K2c Tuple and approval only. The model's word closes a phase.

Could break or invite: K2a makes the advance as slow as its slowest kept gate (fog G5), and a phase that declares no outputs passes on the tuple alone, as a positional skill with no log does today. K2b brings back every stall in LESSONS 2026-10-29, because a saved verdict can outlive the state that made it. K2c lets a phase close with no deliverable, an exists fact the operator's 4a words keep as a stop.

Pick K2a. It is "judges from current saved state" (6a) taken literally. Every refusal's recovery is "make the file exist" or "rerun the gate", which is always legal in the current phase. It deletes `deferred_progressions`, `effort_failures`, `hard_breaks`, `triage_problems`, `gate_runs`, `GATE_UNRUN`, residue acceptance and the recheck script as inputs.

### K3. Effort evidence (X3)

- K3a Record only. The phase-end record carries the `effort` value Claude Code now puts in every hook input, and the model if the host gives it (fog G8). The 1,053-line transcript reader and its reconcile script go. No dispatch is refused.
- K3b Record, plus a small pre-dispatch refusal for a missing pin or unavailable model (`effort-guard.ts` `evaluateDispatch`, 177 lines, pure).
- K3c Keep verification from transcripts.

Could break or invite: K3a lets a dispatch run on the wrong model, visible only in the record. K3b keeps a stop that is not on the N3 list (6 fleet stops). K3c keeps exact-string transcript matching (`incomplete-transcript`) as a reason to hold a phase.

Pick K3a. Effort is not a P-row, and the host now reports it directly, so the scraper has no job. Restore path: `effort-guard.ts` is pure and can return as one P8 row if the operator adds spend on the wrong model to N3.

### K4. Which completion and log-form stops stay

- K4a One check stays: when a forked worker tries to stop and a declared output is missing, the SubagentStop hook sends the worker the missing paths, at most twice (today's `exit-refusal.ts` `checkExitObligations`, `tryIncrementExitRefusal`). Everything else is an event in the record. The write-time `log-route` refusal and `log-facts.ts` form parsing go.
- K4b No completion-time check. The advance (K2a) is the only stop.
- K4c Keep verdict codes as saved blocks.

Could break or invite: K4a keeps a hook outside the three kept kinds, though it is an exists check, capped, and cannot stall a walk. K4b turns every missed file into a full repeat dispatch, and 423 of 2,677 fleet dispatches are already repeats. K4c keeps form stops (40 fleet stops for log form) and the saved-verdict stalls.

Pick K4a. The worker still holds its context at that moment, so the fix costs one turn instead of one dispatch. If the door reads Q1 1a strictly, K4b is the fallback and costs nothing to build.

Log facts the worker reports (`result`, `halt`, `coverage`) stay as optional data for the record. Nothing refuses when they are missing or malformed.

### K5. Lease replacement

Locked: the lease goes, the replacement refuses a real second writer and admits a resumed session.

- K5a Owner is a live process. The walk file stores the owning Claude Code process (pid and start time) and an epoch. A hook finds its own Claude Code ancestor. Another process is refused only while the owner process is alive. A dead owner is replaced silently and the epoch rises. Tuple writes compare the epoch and the `--from` phase before an atomic rename.
- K5b No owner. Tuple writes compare `--from` only. A second session loses at its first advance.
- K5c A shorter idle timer on today's lease.

Could break or invite: K5a depends on the hook reaching its Claude Code ancestor on every host (fog G2). K5b lets two live sessions both dispatch and overwrite deliverables in one phase before either advances. K5c keeps both failure kinds: a crashed session's successor is refused inside the window, and a long build with no hook events is taken over.

Pick K5a, with K5b's compare as the write rule under it. "Alive or not" is a yes or no fact, a resumed session is a new process whose predecessor is dead, and compaction stays in the same process. No heartbeat means the 12 `refreshLease` calls, `posttool-read.ts` (akrogon L4) and `release-session-lease.ts` all go. L4's boundary test becomes three cases at the real entry: two live sessions (second refused), owner killed (next admitted at once), resume (admitted). The owner lives in the workspace's walk file, so the later parallel-workspace chart needs no change here.

### K6. Phase-end record: shape and writer

- K6a The advance command writes one line per closed phase to `orchestrator/phase-records.jsonl`, in the same call that writes the tuple. It folds counts from an append-only event file that hooks write (`dispatch_admitted`, `dispatch_closed`, `gate_result`, `halt`, `operator_prompt`) and from block-ledger rows inside the phase's time window. Events are never deleted.
- K6b Hooks keep counters in shared state and the advance copies them.
- K6c Nothing at run time. A reader derives it later from transcripts and ledgers.

Could break or invite: K6a counts run low when a record hook fails (they fail open), so the record is review data only. K6b keeps the shared mutable state file alive. K6c is the problem lean-scoreboard P6 handed here.

Pick K6a. Fields: `schema`, `workspace`, `blueprint`, `bindings`, `phase`, `visit`, `entered_at`, `closed_at`, `closed_by` (advance, approve, skip, rewind), `next_phase`, `session_ids`, `owner_epoch`, `dispatches` (count, repeat count, by skill), `blocks` by code, `gate_failures`, `halt_codes`, `outputs` (path, sha256, bytes), `effort` per dispatch, `framework_release`, `host_version`. The first ten cover the lean-scoreboard F11 list. `outputs` and the approval are what lean-deliverable-record needs. One rule keeps records from becoming gates again: the decide function never reads the event file or the record.

### K7. A walk started on the old release

- K7a It continues in place. The tuple keeps its file and field names. The new decide reads disk facts, so old `.hook-state.json` content is ignored, with one message naming the leftover file (7a).
- K7b The operator re-enters once with `enter-blueprint.ts` at the current phase.
- K7c A migration script (foreclosed by 8a).

Could break or invite: K7a loses an old approval stamp, so a walk parked at a checkpoint needs the operator to approve once more. K7b resets `phase_entered_at`, so outputs already written in the current phase look stale and the advance refuses them wrongly.

Pick K7a. Keeping the tuple's home removes the migration question. A parked checkpoint is derived from the tuple and the phase definition, not from a saved gate. The live case to prove on: face-med-store at phase 23 of 51.

Script paths and `advance-phase.ts --from` stay as they are, because consumer-local blueprints call them (fog G9). Removed commands (`release-session-lease.ts`, `reconcile-phase.ts`) print one message.

### K8. What "passes existing replays" (6a) means

Many replays assert on the internal shape of `.hook-state.json`: 49 expect lines in `tests/phase-advance-replays.test.ts` alone (`deferred_progressions`, `effort_failures`, `checkpoint_gate`, `gate_runs`), more in `session-lease-replay.test.ts`, `lost-receipt-replay.test.ts`, `fork-terminal-stop.test.ts`.

- K8a A replay is its recorded input plus outcomes at the boundary: allow or deny with code, the tuple, files written, the phase-end record. Asserts on internal state are re-pointed to boundary outcomes, or dropped when their concept retires. One table per replay file states which.
- K8b Keep the state file shape so the asserts pass unchanged.
- K8c Drop the replays and rely on the new acceptance walk.

Could break or invite: K8a needs judgment per assert, and a wrong "concept retired" call loses a real regression catch. K8b forces the rebuild to keep 29 keys, which contradicts "smallest design". K8c discards recorded Claude Code payloads that are costly to capture again (`fixtures/fork-terminal-stop/`, `subagent-stop-completion/`).

Pick K8a. The recorded inputs are the asset. The table is the reviewer's check, and it goes to the door before the first deleting leaf.

### K9. Acceptance walk and the bench walk slice

- K9a Two things with separate jobs. The acceptance walk is scripted with no model: a fixture blueprint of about six phases (plain, parallel with a manifest, gate, checkpoint, user phase), driven through spawned hook entries and the walk commands in a temp spec root (`tests/harness/run-hook.ts` `runCliHook` already does this). It asserts boundary outcomes only and targets under 15 seconds inside verify. The walk slice is a real headless run of two or three phases with one forked dispatch and one advance, run 5 times on old code for the bench and never inside verify.
- K9b One real headless walk serves as both.
- K9c Scripted walk only, and the bench reuses its existing three jobs.

Could break or invite: K9a's scripted payloads can drift from what Claude Code really sends, so they are built from the recorded payload fixtures and the slice catches drift. K9b puts model cost and variance into every verify. K9c leaves the bench with no before side for hooks and advance (bench S6).

Pick K9a. The script calls `advance-phase.ts --from <phase>` after every phase. Old code answers `already-left` with exit 0 for a phase the hook already advanced (`decide`), so the same script passes before and after K1. Cases the rebuild changes on purpose (resumed session admitted, log write allowed) are named expected differences that flip in the leaf that changes them. Each case is shown failing on a broken copy first (kept-set 1a).

### K10. Leaf order and split

- K10a Each leaf replaces one job completely and leaves main walkable. Order below.
- K10b One swap leaf behind the acceptance walk.
- K10c New code beside old with a switch (foreclosed by 8a).

Could break or invite: K10a has middle states where old hooks still write records nobody reads, which is harmless under K2a. K10b cannot fit a 60-minute leaf and cannot be reviewed.

Pick K10a. Plan only: no leaf is dispatched until the operator says the akrogon change merged.

- L1 Acceptance walk (K9a), passing on old code.
- L2 Walk slice bench job, 5 runs on old code. Side by side with L1.
- L3 Event file and phase-end record, added to old code (K6a). Unblocks lean-deliverable-record early.
- L4 Worker binding for the protections (K12). Side by side with L3.
- L5 Pure decide and the single tuple writer (K1a, K2a). Hook auto-advance and `reconcile-phase.ts` go.
- L6 Approval through decide, with the caller check (K14).
- L7 Owner replaces the lease (K5a). Side by side with L6.
- L8 Completion judging becomes events (K4a). `validate-log-route.ts`, form parsing in `log-facts.ts`, effort scraper (K3a) and J10 go.
- L9 Delete the state modules nothing reads now, with their tests (K11), under the K8 table.
- L10 Orchestrator text for the new commands (`orchestrator.md`, `halt.md`, `parallel.md`, `interaction-checkpoints.md`, `state-and-modes.md`, `residue-triage.md`, `verification.md`), agreed with lean-skill-text.
- L11 Bench after side, hook failure settings (K13), release note with the old-usage messages (7a).

### K11. Walk-control tests, the 5 transcripts, the PNGs

- K11a Each deleting leaf deletes the tests of what it deletes and re-points kept replays (K8a). L9 judges the rest under cut-rule 1a.
- K11b One test leaf at the end.
- K11c Keep unit tests until the end by keeping the modules.

Could break or invite: K11b leaves main red between leaves. K11c blocks every deletion.

Pick K11a ("a guard goes with its part", 8a).

The 5 `unit-outcome` transcripts have one reader, `workflow/scripts/check-unit-outcome-proof.test.ts` (`checkChildTier`), and no package script runs that test. They go in L8 with that test and `run-unit-outcome-proof.ts`, once K3a removes the tier check (8.8 MB).

The 470 manifest PNGs are read by `tests/unit-outcome-spine.test.ts` `materialize` (hash and length only) and by `satellite-review-spine.test.ts`. Walk control's need ends when log-fact parsing goes. What is left is the satellite review spine's need, so they return to lean-tests with that reader named (fog G7).

### K12. How a protection learns a worker's declared scope (added)

P3 write scope, P4 business reads, P7 read scope and P8 tool and command bounds all need "this `agent_id` runs this dispatch with this scope". Today that comes from `skill_dispatches`, `active_declared_output_windows`, the agent ledger and transcript parsing, all inside the shared state file.

- K12a One small binding file per agent, written once when the worker starts, holding its skill, handoff path and declared scope. Protections read only that file. No shared lock.
- K12b Keep the two state keys in the JSON file for protections only.
- K12c Derive the scope from the worker transcript's first prompt (`exit-refusal.ts` `resolveExitBinding`).

Could break or invite: K12a needs a reliable link from the Skill call to the `agent_id` (fog G3). The 11 slot skill names exist to make that link unambiguous, so they stay. K12b keeps the lock, the 10-second stale unlock and the 1-hour expiry on the protection path. K12c depends on prompt wording.

Pick K12a. It is the only walk-state fact the protections need, and it is why not all of J2 can be deleted. Each P-row keeps its N3 proof: one refused input and one allowed neighbour at the real entry.

### K13. Hook failure policy (added)

Hook crashes are the largest walk-control stop source: 131 of 528 fleet stops.

- K13a Hooks for protections, approvals and phase order fail closed (`onFailure: block`). Nothing else runs before a tool call. Record hooks run after the call and fail open. The Read and Bash protection hooks get `onFailure: block` once K12 makes their path one file read.
- K13b Every hook fails open.
- K13c Today's mix.

Could break or invite: K13a can freeze reads if the Read hook is slow (3-second timeout counts as a failure). K13b leaves the N3 weak spot (P7 and parts of P6 and P8 pass on a crash). K13c keeps walk-state code in the fail-closed write path.

Pick K13a, after reading the crash causes (fog G4). Fewer code paths before a tool call removes the crash class, and what stays is worth failing closed. A host below the `onFailure` floor (2.1.295) makes fail closed silently void, so one host-version refusal stays as support for the P-rows.

### K14. Approval proof and the caller check (added, carried from lean-check-classes)

Today the proof is a stamp that any operator prompt arrived while the gate waited (`stampCheckpointPrompt`). The model reads the words and runs `approve-checkpoint.ts`. The Bash hook refuses any forked caller whose command text names the script, including read-only commands (4 such refusals in this session).

- K14a Same shape through the new decide. The prompt hook records an operator prompt event. Approve is the advance action for a checkpoint phase and refuses without a prompt newer than the phase's entry. The Bash hook refuses a forked caller that runs the approve or select command, with 3b's fixed read verbs allowed.
- K14b Typed approval only. The operator types a fixed phrase and the prompt hook itself approves. The model never can.
- K14c A one-time token shown only to the main session.

Could break or invite: K14a still lets the model misread the operator's words. K14b cannot carry a choice in free text (mockup selection) and adds friction to every checkpoint. K14c adds a secret the main session can pass to a fork.

Pick K14a. The acceptance walk holds the carried condition as a case before the old regex retires: a fork with a valid stamp is denied, the main session is allowed, and a fork's read of the script file is allowed.

### K15. Parallel units and slots (added, boundary with lean-batch-context)

- K15a Walk control knows units only at the advance: every manifest unit's output exists. The cohort tracker, the parallel mandate rule and `unit-not-pending` leave walk control. Slot skill names stay for K12. How batches are split is lean-batch-context's.
- K15b Keep slot claims and the cohort tracker as state.

Pick K15a. A slot with several phases advances when every member's facts hold, which decide can read from disk with no tracker. The operator likes today's parallel runs, and this changes who checks, not how workers fan out.

## 3. Practitioner questions and pitfalls

| Code | Pitfall over the work's lifetime | What removes it |
|---|---|---|
| R1 | A refusal whose only recovery is illegal in the state where it holds (LESSONS 2026-10-29). | K2a: refusals come from disk facts, so recovery is always legal. The acceptance walk asserts one passing recovery per refusal code. |
| R2 | Records turn back into gates over time. | The decide function takes its inputs as arguments and its module cannot import the event or record reader. `cheap` checks that import. |
| R3 | New stops grow back in hooks. | `scoreboard/class-table.ts` already classes every code. `cheap` fails a walk-control deny code that has no P-row, approval or phase-order tag. |
| R4 | A stale output from an earlier visit passes the exists check. | Outputs must be newer than `phase_entered_at`, the rule `check-photo-gate.ts` already uses. Rewind sets a fresh entry time. |
| R5 | A crash between the record append and the tuple write. | Append the record first with key blueprint, phase, entry time. Then rename the tuple. A retry sees `already-left`. Readers take the last line per key. |
| R6 | Parallel workers' hooks append at once. | One short line per append, no lock. The 29-key file with its stale-lock removal disappears. |
| R7 | Claude Code changes the hook contract (34 events today, `onFailure` needs 2.1.295, `session_id` on resume undocumented). | The walk slice runs against the pinned host. The design reads only `agent_id`, `tool_use_id`, `effort` and the tool input. No transcript parsing remains in walk control. |
| R8 | `specPath()` is a hidden `activeWorkspace()` caller, so a grep for the name misses new dependence (6a). | New walk modules take the spec directory as an argument. `cheap` greps the new folder for `specPath(`, `workspaceSpecDir(` and `activeWorkspace(`. |
| R9 | Consumer-local blueprints call old scripts and flags. | Paths and `--from` stay (K7). The list is read from GitHub before L5 (fog G9). |
| R10 | The slice's "before" numbers go stale when model, effort or host changes (bench rule). | L2 records them with each run. L11 reruns the before side if any changed. |
| R11 | The orchestrator text still teaches the old flow after the code changes. | L10 lands in the same release as L5 to L8. The acceptance walk's step list is the source for the text. |
| R12 | A model edits `state.md` through Bash and jumps a checkpoint. The Write hook cannot see it (`validate-progression-tuple.ts` header says so). | Not closable in a hook. Approve refuses when no operator prompt event follows the phase's entry, so a jumped tuple still lacks the approval record in the phase-end file, which review reads. |

## 4. Evidence

Tiers: T1 repo code I or an agent read, T2 repo records, T3 host vendor documentation, T4 outside practitioners.

| Code | Tier | Source | Finding |
|---|---|---|---|
| E1 | T1 | `posttool/posttool-core.ts` `checkedProgression` | The completion hook advances plain phases itself and deletes the phase's records. Parallel and repair phases wait for the command. |
| E2 | T1 | `workflow/scripts/advance-phase.ts` `decide`, `pendingRefusals`, `triageRefusals` | 15 ordered checks. Refusal paths mutate state. Reads 9 state keys. |
| E3 | T1 | `infrastructure/session-lease.ts` `withLeaseAdmission`, `withLeaseLock` | Owner is id equality with a 31-minute window. Commands check no owner. |
| E4 | T1 | `hooks/index.ts` `preWriteValidation`, `validation/validate-state-transition.ts` | The state-transition check cannot run. |
| E5 | T1 | `posttool/skill-completion.ts` `completeDispatchResult` | 14 verdict codes. Form-based: `LOG_FACTS_UNRESOLVED`, reply `HALT`, `STATUS_FAILED`, placeholder scan. The rest read existence, mtime, hashes or fixed enums. |
| E6 | T1 | `userprompt/userprompt-controls.ts` `stampCheckpointPrompt`, `pretool/pretool-bash-lease.ts` | Approval proof is "a prompt arrived". The fork refusal matches command text. |
| E7 | T1 | `infrastructure/hook-state-core.ts` `HookStateData`, `acquireLock` | 29 keys, one lock, a lock older than 10 seconds is removed with no liveness check. |
| E8 | T1 | `tests/` inventory, `package.json` `hooks:selftest` | 412 test files, 186 in walk-control groups (low). No whole-walk test. Replays assert on state shape. The 5 transcripts have one reader that no script runs. |
| E9 | T2 | `.claude/scoreboard/census.md`, run 2026-12-04 | H7 numbers. |
| E10 | T2 | `learnings/LESSONS.md` 2026-10-29 | A blocking verdict stalled walks when its recovery was illegal after the advance. |
| E11 | T2 | Local transcripts, `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/`, 40 largest files, host 2.1.334 | One `sessionId` per file across up to 30 compactions. Compaction keeps the id. Resume not observable there. |
| E12 | T2 | Local probe, 2026-12-05: `ps` from a Bash tool shell | The shell's parent is the `claude` process, with a start time. Not yet probed from a hook, on macOS or headless. |
| E13 | T3 | https://code.claude.com/docs/en/hooks, read 2026-12-05 (highest version named: 2.1.335) | Hooks fail open by default. `onFailure: block` needs 2.1.295. A timed-out PreToolUse hook does not block. Every hook input carries `effort`. Tool events inside a subagent carry `agent_id` and `agent_type`. SessionStart `source` is startup, resume, clear, compact or fork. The page does not say whether `session_id` survives a resume. SubagentStop exit 2 sends its text to the subagent. |
| E14 | T4 | Barbaste, Darrigol, Vu, Wiltberger, "Harness Engineering: a source-code study of eleven systems", arXiv 2609.00006, submitted 2026-07-15, read 2026-12-05 (sections 1 to 15.1 only) | None of eleven agent harnesses gates workflow phases with a deterministic state machine. Hard stops sit at tool-call, permission and turn-exit boundaries. Three systems store runs as event logs (OpenHands, Pi, OpenCode). Policy moves from prompt text to enforced configuration. Verify-on-stop exists in two systems. No system has a session-level lease. |
| E15 | T4 | Giselle van Dongen, Restate, "Agent checkpointing is far from production-grade resiliency", 2026-06-15, read 2026-12-05 | "Two writers must be impossible." Checkpoints alone do not stop a presumed-dead process from writing. Needs attempt epochs, a log that rejects superseded writers, one writer per key. |
| E16 | T4 | Birgitta Böckeler, martinfowler.com "Harness engineering for coding agent users", 2026-04-02, read 2026-12-05 | Deterministic checks are cheap and belong on every change. Model judgment is costly and belongs where meaning matters. Feedback written for the model helps it self-correct. Harness upkeep is a standing cost. |
| E17 | T4 | Searches run 2026-12-05 for practitioner posts from August to December 2026 on hook-enforced phase workflows, fail-open hook lessons, and leases for agent sessions (4 queries, two in extended mode) | Nothing dated in that window that is stronger than E13 to E16. E14 is the only source inside or near the window. E15 and E16 are older than four months and are used only for the general rule. |

## 5. Fog

- G1 Whether `session_id` survives `claude --resume`. Matters only if K5 falls back from process identity.
- G2 Whether a hook can always reach its Claude Code ancestor process: from a hook entry, on macOS, in headless runs, in background or forked sessions. One probe per host kind settles K5a.
- G3 How a SubagentStart event links to the Skill call that started the worker, without transcript parsing. Settles K12a.
- G4 Which functions threw in the 131 crash stops. The `diagnostic` field of the block-ledger rows in the consumer repos has it. Settles how much K13a alone removes.
- G5 Run times of the exact-fact gates that lean-astro-lane keeps. Settles whether the advance command can run them itself (K2a).
- G6 How many of the 423 repeat dispatches come from saved verdicts and how many from model choice. The census cannot say. The walk slice and the phase-end record will.
- G7 Who owns the 470 PNGs after walk control stops needing them. Needs the satellite review spine's reader list from lean-tests.
- G8 Whether a hook input names the subagent's model. `effort` is there. The reference lists no model field.
- G9 Which consumer-local blueprints and skills call walk scripts and with which flags. Read from GitHub, not local checkouts (N4).
- G10 Whether "an operator prompt arrived" is enough approval proof for checkpoints that sit in front of P10 effects. An operator question if the door wants it sharper than K14a.
- G11 What the fixture blueprint for the acceptance walk must contain to stand for the three website blueprints that lean-website-blueprint is about to merge into one.
