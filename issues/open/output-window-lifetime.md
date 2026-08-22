# Seeded Issue

## User Intent Snapshot

An operator ran a composed framework-update command whose merge unit was dispatched, per the canonical lane, as a background agent carrying a validated handoff. The worker executed its transactional work correctly and reported honestly — but it could never persist its mandated execution log: every write to the output paths its own handoff declared was blocked by the framework's enforcement, and no re-dispatch or recovery path existed. The previous day a completely different skill's background-dispatched worker hit the identical wall. The operator asked whether this was systemic; investigation confirmed a timing defect in a shared hook contract, and the operator requested a portable seed.

## Observed Symptom

A worker agent is spawned through the agent-plus-handoff lane with a handoff declaring its output paths (an execution log, and optionally a deliverable). The dispatch is backgrounded, so the spawning tool call returns immediately while the worker runs afterward. When the worker later writes to exactly the paths its handoff declared, the orchestrator-write guard blocks it with a "declared-output window: none matched" diagnostic — the write authority that was opened for it at dispatch has already been closed.

The trap then compounds: the handoff's spawn admission was finalized when the dispatching tool call returned, so an attempt to re-dispatch the same handoff to regain authority is refused by the duplicate-admission guard. The worker, correctly refusing to bypass enforcement, is left with no legitimate path to persist its run record. The only surviving record of the run is the worker's return message.

## Expected Behavior

The declared-output window — the temporary authorization that lets a dispatched worker write to the exact output paths its handoff declared — must remain open for the worker's entire execution lifetime and close when the worker completes. Whether the dispatch was foreground or background must not change what the worker is allowed to write. A worker that runs cleanly should always be able to persist the log its handoff obligates it to produce.

## Violated Intent

The handoff contract obligates every dispatched worker to leave a durable execution log at a declared path; that log is the framework's audit trail and the artifact the orchestrator is told to read before the next dispatch. The declared-output window exists to *protect* that contract — to scope worker writes to declared paths — not to prevent declared writes from happening at all. Here the enforcement mechanism inverts its purpose: it blocks precisely the writes the handoff mandates, and the audit trail silently degrades to an ephemeral return message. A framework whose enforcement makes its own logging contract unsatisfiable for a whole dispatch mode has broken the intent of both contracts at once.

## Why This Is Systemic

The window's lifecycle is split across two independent hooks with a hidden synchrony assumption:

- The pre-dispatch hook opens the window when the agent dispatch passes enforcement — at dispatch time.
- The post-dispatch hook closes the window when the agent *tool call returns* — treating tool-call return as worker completion.

Those two moments coincide only for foreground dispatches. For a background dispatch — a lane the runtime supports and compositions actually use — the tool call returns before the worker executes a single action, so the window opens and closes with the worker still queued. Nothing about any particular run, skill, handoff, or operator input causes or avoids this; the outcome is fixed by the hook pair's design.

The evidence that this is a contract defect and not a run accident: two workers from unrelated skills (a merge connector and an audit worker), on consecutive days, with independently authored and validated handoffs, hit the identical block on their declared paths. Any future background-dispatched handoff worker with declared outputs inherits the same wall.

A second shared mechanism deepens the failure: spawn-admission finalization also fires at tool-call return, so by the time the worker discovers its window is gone, its admission is already finalized and the duplicate-handoff guard forecloses the one obvious recovery (re-dispatch). Two lifecycle mechanisms both mistake "dispatch returned" for "worker finished," and together they leave no exit.

## Broken Systemic Contract

The contract as intended: "a dispatched worker holds write authority over its handoff's declared output paths for the duration of its execution; the window closes when the work is done."

The contract as implemented: "the window closes when the dispatching Agent tool call returns" — which equals worker completion only under a foreground-dispatch assumption that the runtime does not actually guarantee.

Beneath it sits the deeper broken invariant: **lifecycle state keyed to a worker (output-write authority, spawn-admission finalization) must be advanced by worker-lifecycle events, not by dispatcher-lifecycle events.** The current hooks have no signal for "worker completed" distinct from "tool call returned," so every worker-scoped lifecycle transition silently binds to the wrong clock whenever dispatch is asynchronous.

## Scope Of The Problem

- The declared-output window's open/close pair: opened by the pre-dispatch enforcement hook, closed by the post-dispatch hook on tool-call return, with the window state held in shared hook state keyed by handoff path.
- The spawn-admission finalization that also fires at tool-call return, whose duplicate-handoff guard then blocks the only recovery path.
- Every background-dispatched handoff worker with declared outputs — log-only postures included — across all skills, present and future.
- The framework's audit-trail completeness: runs whose only record is a transient return message, with the declared log path silently absent.
- The worker experience: an agent that follows every rule is structurally unable to satisfy its own handoff's output obligation and must choose between a missing log and bypassing enforcement.

## Recommended Direction

Rebind the worker-scoped lifecycle transitions to worker-lifecycle events:

- **Close the window on worker completion, not dispatch return.** If the runtime surfaces a worker-completion event (background task completion notification), close there. If no such hook event exists, approximate it structurally: for background dispatches, defer the close — e.g., close when the declared log path comes into existence, at the next dispatch of a *different* handoff, or via a session-end sweep — rather than at tool-call return.
- **Keep a leak guard.** The window must still close deterministically; an orphaned worker must not leave standing write authority forever. A bounded fallback (next-dispatch sweep or session-end close) preserves the guard's spirit.
- **Align admission finalization with the same clock.** Finalizing a spawn admission before the worker has run is the same wrong-clock defect; a stranded worker should be classifiable as a reclaimable provisional admission, not a finalized duplicate, so a legitimate recovery dispatch is possible.
- **Make the failure diagnosable.** When a write is blocked because a window *was* opened for that handoff and already closed, the diagnostic should say so ("window closed at dispatch-return; dispatch was backgrounded") instead of the generic none-matched message, so the next occurrence self-identifies.

This is one issue, not a series: the window close, the admission finalization, and the diagnostic are one contract (worker-lifecycle clock) touched in one hook subsystem.

## Acceptance Criteria

- A background-dispatched worker whose handoff declares a log path (and optionally a deliverable path or directory) successfully writes those paths during its execution, with no orchestrator-write block.
- Foreground dispatches behave exactly as before: window opens at dispatch, closes when the work is done, writes outside declared paths remain blocked.
- Write authority never outlives its purpose: an orphaned or crashed worker's window is closed by a deterministic bound (completion event, sweep, or session end), and that bound is documented.
- A stranded background worker's handoff is not a finalized duplicate: a recovery re-dispatch of a genuinely unfinished admission is possible, while true duplicate admissions of completed work remain hard-blocked.
- A blocked declared-path write whose window already closed produces a diagnostic naming the closure cause, not a bare none-matched.
- The two sighting patterns — a background merge-connector worker and a background audit worker — re-run with their declared logs persisted at the declared paths.

## Constraints And Exclusions

- Do not resolve this by removing or weakening the declared-output guard, widening write authority beyond declared paths, or letting workers write with no window at all; the guard's scoping function is correct and load-bearing.
- Do not make window reopening a general bypass: reopening must be tied to the specific admitted-but-unfinished handoff, never available for undeclared paths or completed admissions.
- The two specific runs' missing log files are local remediation (their return-message records were accepted as run records) and are out of scope.
- The sibling seeded issue about the handoff validator's missing transaction-output category (the same composed command's merge unit failing handoff validation) is a distinct registration-level defect and must not be merged into this one; fixing either does not fix the other.

## Sanitized Evidence Summary

During a composed framework-update run, the merge-connector worker was dispatched in the background through the canonical agent-plus-handoff lane with a validated handoff declaring its execution-log path. The pre-dispatch hook opened the declared-output window; because the dispatch was backgrounded, the Agent tool call returned immediately and the post-dispatch hook closed the window before the worker had executed anything. Every subsequent worker write to the declared log path was blocked by the orchestrator-write guard with a "declared-output window: none matched" diagnostic. Re-dispatch under the same handoff was refused by the duplicate-admission guard because the admission had been finalized — also at tool-call return. The worker refused to bypass enforcement and delivered its run record as a return message only; the declared log was never persisted.

One day earlier, a background-dispatched audit worker from an unrelated skill hit the identical block on its declared output paths and worked around it outside the declared lane. Inspection of the live hooks confirmed the mechanism: the window is opened by the pre-dispatch enforcement hook at dispatch time and closed by the post-dispatch hook when the dispatching tool call returns, and spawn-admission finalization fires on the same event. Both worker-scoped lifecycle transitions are driven by the dispatcher's clock; background dispatch decouples the two clocks, and the contract fails deterministically.

## Grounding Anchors

- .claude/hooks/pretool/pretool-agent.ts
- .claude/hooks/pretool/declared-output-window.ts
- .claude/hooks/posttool/posttool-agent.ts
- .claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts
- .claude/docs/reference-index.md

## Doc/Code Tensions

- The handoff contract obligates every dispatched worker to persist an execution log at its declared `log_path`, and the post-dispatch hook itself emits a notice telling the orchestrator to read that log before the next spawn; the same hook file closes the declared-output window at tool-call return, which for background dispatches makes the obligated log unwritable — the framework's logging obligation and its write-authority lifecycle contradict (diverged).
- The declared-output window is documented and implemented as write authority scoped to a dispatched worker's declared outputs, but its close event is the dispatcher's tool-call return, an event with no defined relationship to worker completion under background dispatch; no surface declares the window foreground-only (diverged).
- Spawn-admission finalization treats the dispatching tool call's return as work completion, so the duplicate-handoff hard gate classifies a never-executed background worker's handoff the same as completed work, foreclosing legitimate recovery re-dispatch (diverged).
