# Map merged: lean-walk-control (A, B, C, D), 2026-12-05

Sources: map-A.md, map-B.md, map-C.md, map-D.md (blind, main 49106eb475). Tags name the slots that wrote the line.

## Agreed facts

- Size: 28k-32.5k source lines in 70-90 files, 16 hook entries; 109-186 walk-control test files, 76k-108k lines (counts differ by method) (A,B,C,D).
- Only PreToolUse exit 2 stops a tool; completion hooks exit 0 and a `blocked` verdict is saved and later refuses or skips the advance (A,B,D).
- The phase tuple in `state.md` has six live writers: `advance-phase.ts` `decide`, hook auto-advance `posttool-core.ts` `checkedProgression`, `enterBlueprintChecked`, `rewindChecked`, `reconcileChecked`, `resolveGateTransition`; `reconcile-phase.ts` exists to repair drift between them (B,C; A two triggers).
- `decide` is exported but not pure: mutates hook state on refusal paths, reads files, calls `Date.now()` (B,D).
- `.hook-state.json`: 29-30 keys under one lock; several written never read (`checkpoint_outcomes`, `retired_signals`, `last_fulfilled_*`); corrupt state silently resets to `{}` (A,B,C).
- Lease: `session_id` equality, 31 min idle, refreshed from 9-12 hook sites; only lease-scoped Skill admission and hook progression check the owner; walk commands take the lock only, so any session can advance (A,B,C,D).
- `validate-state-transition.ts` cannot run (`preWriteValidation` never passes `previousState`); `state-machine.json` has no other reader (B,C,D).
- `deleteBlueprintPhaseRecords` deletes closed-phase records; no phase-end record exists; `walk-receipt.ts` runs only when a new walk supersedes an old one (A,B,C,D).
- Fleet census (2026-12-04): hook crashes 131 (`pretool-write-error` 111, `pretool-skill-error` 20), log form 40-43, `selection-writer` 19 (16/17 wrong), `owned-by-other` 5 (5/5 wrong), effort 6, `phase-sequence` 3 (3/3 wrong), `checkpoint-ambiguous` 2; 2,677 dispatches, 423 repeats (B,C; A partial).
- Read and Bash hooks have no `onFailure: block` and fail open; P4, P6 `selection-writer`, P7, P8 pass on a crash (B,C; A notes 3 s timeout vs 5 s lock wait).
- Effort guard already blocks at PreToolUse Skill (`effort-guard`, `host-version`); the 1,053-line transcript scraper only defers progression (A,B,C,D).
- Blueprint flags over 14 blueprints: `checkpoint` 65, `parallelizable` 28, `repairs_with` 22, `skill: manual` 27, `actor: user` 16, `invokes_blueprint` 3, `approval_skill` 1, `reviews_with` 1, `parallel_with` 0 (C; A partial counts agree).
- Nine non-hook skill scripts import walk-control internals (`admin-satellite-approve/-reject` `resolve-gate.ts`, `check-photo-gate.ts`, `verify-network.ts`, `design-prep.ts`, `discard-update.ts`, `context-build.ts`, `gate-repairs.ts`, `retirement-retry.ts`) (C).
- No test walks a whole blueprint; `check-unit-outcome-proof.test.ts` (the 5 transcripts' only reader) runs in no package script (A,B,C).
- B side effect: two of B's read agents tripped `selection-writer` by naming the scripts in grep; 4 ledger rows 15:18-15:20Z session `8e1ca8a7` are not walk stops (B).

## Forks with picks

W1 · Who writes the phase tuple (X2)
- One advance command is the only tuple writer; hooks never write it; approve, skip, enter, rewind are actions of the same decide (A,B,C,D). Derive the index from the phase name (B). Enter/rewind are explicit position operations; a stale close for the same phase name after rewind must not close the new visit (D).
- Rejected: hook calls the same decide after completion (A,B,C: keeps the passed-but-not-advanced gap and a tuple write in a fail-open hook); keep six writers (B).
- Cost: one Bash call per phase; orchestrator text must call the command after every phase (C, B R11).

W2 · What decide reads
- Saved facts at call time: tuple, phase definition, declared outputs present and newer than `phase_entered_at`, manifest units' outputs present, kept exact-fact gate results, approval for a checkpoint, no worker of the phase still running (A,B,C). D adds: open attempts and the model's explicit close request; no clock or file IO inside the pure function (inputs passed in) (D,B).
- Dispatch records, completion verdicts, triage, residue acceptance, effort failures, gate_runs are not inputs (A,B,C,D).
- Rejected: today's verdicts tidied (all); tuple and approval only (B: lets a phase close with no deliverable, an exists fact 4a keeps).
- Reading differs: B reads "phase order" in Q1 1a as covering "declared outputs exist"; C keeps also photo/video intake and `check-photo-gate` at close.

W3 · Effort (X3)
- Record only: effort from hook input (`effort` field) into the phase-end record; scraper, reconcile, `effort_failures`, `deferred_progressions` go (A,B,D).
- Keep pure `evaluateDispatch` + `readEffortSettings` (~300 lines) as a pre-dispatch refusal for env override, cap below pin, unavailable model (C: `model-not-available` 1/1 right). B: restore path if spend on the wrong model becomes an N3 row.

W4 · Completion and log-form stops
- `validate-log-route`, log-facts form parsing, the 15-code verdict engine, residue triage, recheck script go; log facts stay optional record data (A,B,C,D). A log fact a later script reads is validated by that consumer (A,C keep `writeLogFacts` for `verify-network.ts`).
- B keeps one capped worker-exit check: SubagentStop exit 2 sends a forked worker its missing declared outputs, at most twice (today `exit-refusal.ts`), because the worker still has context; fallback none. A,C,D: no completion stop. D: a HALT is reported, never auto-closed.

W5 · Lease replacement (N3 row)
- Owner is the live Claude Code process (pid + start time; C adds boot_id), found by walking from the hook to its Claude ancestor; refuse another live process; admit a dead owner's successor and the same process after `/clear` or compaction at once; no timer, no refresh, `posttool-read.ts`, the refresh calls and `release-session-lease.ts` go (A,B,C,D). Tuple writes also compare an owner epoch and `--from` (B).
- D: probe first that a stable host-process owner is reachable from a hook on the supported launch path; if not, explicit operator transfer with atomic revocation, never a timer.
- Probes needed: ancestor reachable from a hook entry, in a subagent, headless `claude -p`, macOS (A,B,C,D fog).

W6 · Worker scope binding for P3/P4/P7/P8 (new, B K12, C pitfall 1, D F2)
- The protections need "this `agent_id` runs this dispatch with this declared scope". B: one small binding file per agent written at worker start, no shared lock. C: an ~80-line registry (open on Skill, bind on fork receipt, close on SubagentStop only when no background task runs; never delete the binding before phase close). D: keep identity and open/closed state needed by P3/P4/P7/P8; a duplicate stop is not a second dispatch.
- Open: how SubagentStart links to the Skill call without transcript parsing (B G3).

W7 · Phase-end record
- Written by the advance in the same call as the tuple, append-only, keyed by walk and phase visit (not phase name), counts folded from an append-only event file hooks write plus block-ledger rows in the visit window; never read by decide (A,B,C,D).
- Shape: one `phase-records.jsonl` per workspace (B,C,D) vs one JSON file per phase (A; C rejects: rewind overwrites).
- Fields: scoreboard F11 list plus `walk_id`/visit, `closed_by`, outputs with sha256, effort, framework release, host version (B,C). Crash order: append record first, then rename tuple; retry sees `already-left` (B); D: prove idempotent retry with an injected crash.

W8 · Old walks mid-way
- Continue in place: tuple keeps its file and fields; old `.hook-state.json` ignored with one message; removed commands print one message (A,B,C). Cost: a walk parked at a checkpoint is re-derived from tuple + phase definition, may need one more approval (B).
- D: prefer finishing to a quiescent phase boundary before update; prove an old-to-new boundary including an outstanding approval before promising compatibility.
- Live case: face-med-store at phase 23 of 51 (A,B,C).

W9 · Workspace input (Q6a)
- Every rebuilt module takes workspace and spec dir as arguments; the outermost entry resolves it once (flag, handoff path, root sentinel fallback) (C,D); `cheap` greps the new folder for `specPath(`, `workspaceSpecDir(`, `activeWorkspace(` (B R8).

W10 · Approval and the caller check (P6, carried)
- B K14a: prompt hook records an operator prompt event; approve is decide's action for a checkpoint and refuses without a prompt newer than phase entry; Bash hook refuses a forked caller running approve or select, with 3b's fixed read verbs allowed.
- C 5a: privileged scripts themselves refuse unless they consume a single-use main-caller ticket minted by the Bash hook for `agent_id === null` (or via `updatedInput`), so `bun -e` and wrappers from a fork are denied; regex retires.
- D: operator prompt stamp, matching decision and visit, and caller authority; approval records a decision, it is not another phase writer.
- All: the carried pair (fork with valid evidence denied, authorized caller allowed) is a case before `selection-writer` retires (A,B,C,D).

W11 · Hook failure policy (new, B K13, C pitfall 3)
- Protection, approval and order hooks fail closed (`onFailure: block`, fail-closed stdin) once their path is small; record hooks run after the call and fail open (B,C). Host below 2.1.295 voids `onFailure`, so one host-version refusal stays (B).

W12 · Side effects now inside completion hooks (new, C F9, D D9)
- Move `shared-promotion` and phase-close commit to the advance command; evaluate `unit-outcomes` on demand in `batch-lane.ts` and the advance (C). Keep one side-effect owner outside pure decide; test interruption after cursor advance by inspecting effects (D).
- Open: whether per-dispatch step commits and `held_files` are still wanted, or phase-close commits suffice (C fog 2).

W13 · Dead or rare features
- Delete `parallel_with`/`cohort_tracker`/`computePhaseSlots` (0 uses) and `revision:` scope (2 of 3 wrong `phase-sequence` stops); keep `invokes_blueprint`, `approval_skill`, `reviews_with` (C). Units are checked only at the advance; how batches split is lean-batch-context's (B K15). Confirm `blueprint_call` frame handling (A,C fog).

W14 · What "passes existing replays" means and the tests
- A replay is its recorded input plus boundary outcomes (allow/deny with code, tuple, files, phase-end record); internal-state asserts re-pointed or dropped with a per-file table reviewed before the first deleting leaf (B,D, A similar). Each deleting leaf deletes its part's tests (A,B,C).
- 5 transcripts: go with `check-unit-outcome-proof.test.ts` once the tier check goes (B, A "wired or deleted"); compact under 512 KB (C); keep until direct, dynamic and provenance readers are checked (D).
- 470 PNGs: walk control's need ends with log-fact parsing; they return to lean-tests with the satellite review spine named as reader (B); decouple (C); check readers first (D).

W15 · Acceptance walk and walk slice (first leaf)
- Two separate things: scripted no-model whole walk through spawned hook entries and walk commands in a temp spec root (`tests/harness/run-hook.ts` `runCliHook`), fixture blueprint with plain, parallel+manifest, gate, checkpoint, user phase, asserting boundary outcomes only, under 15 s in verify, green on old code, each case shown failing on a broken copy; plus a real headless 2-3 phase slice run 5 times on old code for the bench, never in verify (A,B,C).
- D: one first leaf, a real short blueprint journey with an observable output and approval, plus a measured slice; bench the real model, not event replay.
- B: the script calls `advance-phase.ts --from` after every phase; old code answers `already-left` exit 0, so the same script passes before and after; intended differences flip in the leaf that changes them.

W16 · Leaf order
- Small leaves, each replacing one job and leaving main walkable; no dispatch until the akrogon merge (A,B,C,D).
- B 11 leaves: L1 acceptance walk, L2 bench slice, L3 event file and phase record, L4 worker binding, L5 pure decide and single writer, L6 approval and caller check, L7 owner lock, L8 completion to events, L9 dead state modules, L10 orchestrator text, L11 bench after and failure settings and release note.
- C 7 leaves: acceptance, bench before, N3 hardening and lock and caller check, pure decide and record with external callers, cut hook engine and docs, tests and fixtures trim, bench after.
- D order: caller authority, writer/resume, phase record, decide and forward-trigger cutover, completion demotion, effort removal, test retirement and comparison.
- A 4 leaves (too coarse for the smaller akrogon leaves).

## Pitfalls (with removal)

- A refusal whose recovery is illegal in the state where it holds (LESSONS 2026-10-29): refusals only from disk facts; the acceptance walk asserts one passing recovery per refusal code (B).
- Records turn back into gates: decide takes inputs as arguments and cannot import the event or record reader (B R2).
- New stops regrow in hooks: `cheap` fails a walk-control deny code with no P-row, approval or order tag, via `scoreboard/class-table.ts` (B R3).
- Stale outputs from an earlier visit: outputs must be newer than `phase_entered_at` (B R4).
- Late callback reopens a window or closes another visit (D R1); duplicated work after resume looks right in final state (D R2, LangGraph #9315); live-to-replay transitions (D R3, Temporal sdk-typescript #2746).
- Tests touching the live checkout (LESSONS 2026-09-12): journey and crash tests in disposable repos (D R4).
- Orchestrator stalls once auto-advance goes: text updated in the same release (B R11, C 5).
- External skill scripts break on export changes: nine call sites as a checklist (C 6).
- `claude -p` serializes same-turn parallel Skill calls: stated in the bench slice (C 8).
- Model edits `state.md` through Bash and jumps a checkpoint: not closable in a hook; approve refuses without a prompt event after phase entry and the record shows it (B R12).

## Evidence (outside)

- Claude Code hooks reference, code.claude.com/docs/en/hooks, read 2026-12-05: hooks fail open by default, `onFailure: block` needs 2.1.295, a timed-out PreToolUse does not block, every input carries `effort`, subagent tool events carry `agent_id`, SessionStart `source` names resume/clear/compact (B E13).
- Barbaste et al., "Harness Engineering: a source-code study of eleven systems", arXiv 2609.00006, 2026-07-15: none gate phases with a state machine; hard stops at tool-call, permission and turn-exit; three store runs as event logs; no session lease (B E14).
- van Dongen (Restate), 2026-06-15: two writers must be impossible; epochs, one writer per key (B E15).
- Temporal, "Your agent harness shouldn't be a black box", 2026-11-09: durable inspectable event history, explicit approval waits (C).
- Jain on martinfowler.com, "Are Harnesses Worth the Cost?", 2026-10-13: frontier models pass with or without heavy harnesses (C).
- Böckeler, "Harness engineering for coding agent users", 2026-04-02 (B,C); Anthropic harness design posts 2026-03/04; Stripe Minions 2026-02 (C).
- Microsoft Durable Task agent patterns; Temporal event history; LogAct arXiv 2604.07988 (A).
- LangGraph PR #9315 (2026-10-15), Temporal sdk-typescript PR #2746 (2026-12-01) (D).

## Fog (merged)

- G1 Hook to Claude ancestor process on every host kind and launch path (A,B,C,D) and whether `session_id` survives `--resume` (B).
- G2 SubagentStart to Skill-call link without transcripts (B).
- G3 Which functions threw in the 131 crash stops (B).
- G4 Kept exact-fact gate run times if the advance runs them (B).
- G5 Per-dispatch step commits and `held_files` still wanted (C).
- G6 `blueprint_call` / `invokes_blueprint` frame handling under the single writer (A,C).
- G7 Consumer-local blueprints and skills that call walk scripts and flags, read from GitHub (B).
- G8 Fixture blueprint contents to stand for the website blueprints lean-website-blueprint merges (B).
- G9 lean-deliverable-record's consumer contract for the record (C).
- G10 Whether "an operator prompt arrived" suffices before P10 effects (B).
- G11 `PreToolUse(Bash)` `updatedInput` support for a caller ticket (C).
