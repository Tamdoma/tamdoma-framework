# A's proposed picks, final shape for one focused check (semi-autopilot), 2026-12-05

Inputs: map-merged.md, map-rebuttal-B.md, -C.md, -D.md. Signposts used: 6a (smallest design, judges from current saved state, phase-end record, protections stay), S1a (hooks enforce only protections, approvals, phase order; one decide triggered by the advance command), S5a (close calls lean cut with a restore path, except protections, money, data loss, outside contracts), S6a (workspace as input), S7a (removals reach consumers with one clear message), 4a (deterministic code only for objective facts), 8a (no migration layer, one implementation per job, a guard goes with its part). Corrections adopted from rebuttals are marked [corr: slot item].

## P1 Advance (forks/advance.md)

1. One writer of the `state.md` tuple: the advance command's decide, with actions advance, approve, skip, enter, return-from-call, rewind. Hooks never write the tuple. `reconcile-phase.ts` goes (one message). Hook auto-advance goes. `current_phase_index` stays in `state.md`, written by the single writer and derived from the phase name, because three satellite scripts read it [corr: C2]. Decide is pure: inputs passed in, no clock or file IO inside; refusals carry codes [corr: B9].
2. Decide inputs, read by the command and passed in: the tuple; the phase definition; this visit's dispatch bindings (P4 below), each carrying the handoff path and the declared output list computed at admission [corr: B2 O1]; existence of each declared output (existence only; mtime and sha are recorded, never a stop) [corr: C3, D]; for a manifest phase, the unit-outcome currency `unit-outcomes.ts` computes from disk (zero-unit manifests pass) [corr: C3]; a `repairs_with` gate's verdict file; the shared-promotion result; the approval record for a checkpoint phase. Not inputs: dispatch records, completion verdicts, triage, residue acceptance, effort failures, the event file, the phase-end record, and whether a worker is still running [corr: B3: the advance closes the visit's bindings so P3 refuses a late worker's writes; advancing while a worker runs is the model's call].
3. A plain phase with no binding for its skill in this visit is refused with a code naming the skill to dispatch (phase order fact; recovery always legal).
4. Side effects outside decide, in this order: shared promotion (idempotent, `alreadyPromoted`), its failure refuses the advance [corr: B6]; phase-end record append (P2); tuple rename; phase-close commit over the visit's declared outputs, warn-only as today. Per-dispatch step commits, `step-baseline.ts`, `held_files` and retry ownership transfer go (S5a: outputs stay on disk and are committed at phase close; restore tag recorded).
5. Slots: `parallel-with` pairs stay (used in local-business, national-brand, ecommerce, advertising-landing-page) [corr: B1]; decide closes a slot when every member's facts hold, read from disk; `cohort_tracker` state goes. `revision:` scope goes (2 of 3 sampled `phase-sequence` stops wrong, no writer). `invokes_blueprint` frames open and close through the single writer's enter and return-from-call actions (Open for the plan: today's `blueprint-call.md` steps that write `state.md` directly).

## P2 Phase-end record (forks/record.md)

1. One append-only `orchestrator/phase-records.jsonl` per workspace, one line per closed visit, keyed by visit (`walk_id`, phase, `entered_at`); `walk_id` stamped at enter, `blueprint:entered_at` for walks entered on the old release.
2. Crash order: append first, skipped when a line with the same visit key exists; then tuple rename. A retry after a crash between the two finds the line and only renames; a crash after the rename sees `already-left`. Proven by an injected crash after each write: one line and the next tuple [corr: C7, D].
3. Fields: scoreboard F11 list (blueprint, phase, entered and closed times, dispatches, repeat dispatches, blocks by code, gate failures, halt codes, session ids) plus `walk_id`, `closed_by` (advance, approve, skip, rewind), outputs (path, sha256, bytes, mtime), approval origin, declared effort pins, framework release, host version.
4. Counting rules [corr: D W7]: a dispatch is one admission binding; a repeat is a second binding for the same skill and unit in the same visit; a duplicate stop or callback is not a dispatch; a ledger block counts only when its session id is one of the visit's sessions and its time is inside the visit; anything unattributable is written `unknown`, never zero.
5. The record is written, never read by decide (the decide module imports no reader).

## P3 Old walks (forks/record.md)

1. Continue in place: tuple file and fields unchanged; old `.hook-state.json` ignored with one message; removed commands print one message (S7a).
2. A walk parked at a checkpoint is re-derived from tuple and phase definition and needs one fresh approval. A walk mid-way in a plain phase has no binding and reruns that phase's skill once (cost; release note says update at a phase boundary) [D].
3. Done-criterion: two old-release `.spec` fixtures (parked at a checkpoint; mid plain phase) continue to the next tuple on the new code.

## P4 Dispatch binding and hook failure (forks/binding.md)

1. One small binding file per dispatch, written by the Skill admission hook before launch (it already fails closed), holding skill, handoff path, declared scope and declared outputs; bound to `agent_id` at the worker's first tool event by matching the open unbound binding in the same session (today's rule), inline skills bound to the main session [corr: C6, D W6]. Write authority ends at the worker's terminal stop with no background task, or at the visit close by the advance, whichever first. Protections P3, P4, P7, P8 read only binding files: no shared lock on their path.
2. Kept PreToolUse protection, approval and order hooks fail closed by code (top-level catch exits 2) and carry `onFailure: block`; their timeouts exceed any wait on their path; no host-version transcript scan [corr: C9]. Record hooks run after the call and fail open.
3. Order: binding before fail-closed Read and Bash hooks [corr: B7].

## P5 Owner (replaces the lease) (forks/owner.md)

1. The walk's owner is the live Claude Code process (pid, start time, boot id) found by walking up from the hook or command to its Claude ancestor; stored in the workspace's walk file with an epoch. Another live process is refused at Skill admission and at every tuple write; a dead owner's successor and the same process after `/clear` or compaction are admitted at once; tuple writes compare epoch and `--from`.
2. A caller with no Claude ancestor (operator shell, CI) is admitted as the operator and recorded as such [corr: B5 O1]; tests get a second identity from a real parent process, not an env override.
3. `session-lease.ts`, `posttool-read.ts` (akrogon L4), every `refreshLease` call and `release-session-lease.ts` go.
4. Charting probes before handoff: Claude ancestor reachable from a hook entry, from a subagent's tool event, from headless `claude -p`, and from a sandboxed Bash call; if not reachable on a supported path, the design falls back to explicit operator transfer, never a timer [D].

## P6 Approval and caller check (forks/approval.md)

1. Privileged scripts (`approve-checkpoint.ts`, `select-mockup.ts`, `admin-satellite-approve` and `admin-satellite-reject` `resolve-gate.ts`) refuse unless they consume a single-use, short-lived main-caller ticket that the Bash hook mints only for a main-session call (`agent_id` null) naming that script; a fork, a wrapper or `bun -e` gets no ticket. The `selection-writer` regex retires after the carried pair passes [corr: C 5a, B4].
2. Approval proof is an operator prompt stamped by the UserPromptSubmit hook only while this visit's checkpoint is awaiting (phase is a checkpoint and its decide facts hold), keyed to the visit; an earlier mid-phase prompt or an earlier gate's decision does not count [corr: C8a, D W10].
3. `approval_skill` (satellite-network-v2): the skill's script calls decide's approve action with its proof (prompt stamp or `recorded_intent`); its P10 checks (spend caps, `assertReviewedBuilds`) stay in the script before the effect [corr: C17, D W2].
4. Charting probe: whether `PreToolUse(Bash)` `updatedInput` can carry the ticket on the pinned host; otherwise a ticket file keyed to `tool_use_id` and script.

## P7 Retired stops and tests (forks/retire.md)

1. Effort: keep pure `effort-guard.ts` `evaluateDispatch` with `readEffortSettings` as a pre-dispatch refusal (pin missing, cap below pin, model unavailable, slot pin mismatch), because S5a leans keep on money and it is 1/1 right [corr: C4]; the transcript scraper, reconcile script, `effort_failures`, `deferred_progressions` and the per-dispatch host-version scan go; the record carries the declared pin and the observed value only when the host reports it, else `unknown` [corr: C4, D].
2. Completion: no completion stop. `validate-log-route.ts`, log-facts form parsing, the verdict engine, residue triage, `recheck-completion.ts`, `exit-refusal.ts`, `pretool-handback.ts`, `absent-child-proof.ts` go. Log facts are optional record data; a script that reads a log fact validates it itself (`verify-network.ts` keeps `writeLogFacts`). A HALT is reported, never auto-closed.
3. Dead: `validate-state-transition.ts` and `state-machine.json` with the three text lines that name it [corr: B8]; keys written and never read.
4. Tests: each deleting leaf judges its part's tests case by case under lean-tests cut-rule 1a; a replay keeps its recorded input and asserts boundary outcomes. `check-unit-outcome-proof.test.ts`: the 5 transcripts go with the tier check; its independent cases (capture PNG rebind, contradictory case refused) stay unless a named live test catches the same failure [corr: D W14]. The 470 PNGs stay: three live readers outside walk control (`unit-outcome-spine`, `photo-carry`, `rendered-review-case-labels`); the fixtures 3a hold for them passes back to lean-tests [corr: C10].

## P8 Leaves (forks/leaves.md)

1. First leaf, one leaf: the scripted no-model acceptance walk in a disposable git checkout (fixture blueprint: plain, parallel-with pair, manifest, `repairs_with` gate, checkpoint, user phase, rewind, protection negatives), asserting boundary outcomes and exit status, green on old code, each case red on a broken copy; after the last phase it inspects the terminal tuple and calls advance only while the visit is open [corr: C11, D]; plus the bench walk slice, 5 runs on old code, as exit evidence of the same leaf [corr: D W16].
2. Order: L1 acceptance and slice; L2 dispatch binding; L3 fail-closed protection hooks (after L2); L4 phase-end record and event file on old code (beside L2); L5 single writer and decide cutover, hook auto-advance off, slots, promotion order, external satellite callers and the orchestrator text in the same leaf [corr: C12]; L6 approval ticket and `approval_skill` path (after L5); L7 owner replaces lease (after L2, beside L5); L8 retire completion judging, scraper, log-route, state-transition, dead hook-state modules, with their tests (after L5, L6, L7); L9 bench after, release note messages. No dispatch until the operator says the akrogon change merged.

## Check asked

For each P-item: does the shape contradict a lock, your map, or a fact you can show (path and function)? Does any adopted correction add a mechanism that breaks another item? Disagreements only, with evidence and consequence.
