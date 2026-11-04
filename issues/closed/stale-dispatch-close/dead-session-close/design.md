# Design: dead-session-close

## Binding decisions, verbatim

From issues/chart/stale-dispatch-close/forks/dead-session-close.md, Taken:

A's pick (autopilot, 2026-11-03), C agrees, B's R1 adopted: `stop-excluded-worker.ts` gains a session-ended close that passes only when (a) no process holds the recorded session's harness task directory open, (b) every launched shell id (`entry.launched_shells`) has its `<id>.output` file there with no holder, and (c) the existing `confirmStill` over the dispatch's write paths passes. Any missing directory or file, or any holder, refuses naming the exact missing proof. It writes `failure_evidence: 'killed run: session <id> ended'` and a termination record through the existing writers; units stay pending; enter-blueprint, admission and advance-phase then use their existing killed and supersede rules. Covers unclaimed and claimed suspended records. Linux-only, as unit-outcomes' flock already is.
Reason: the only machine-checkable death evidence the host leaves; reuses the killed shape and termination record that every consumer already reads.
Rejected: time-based expiry (can kill a live long build); trusting the frozen snapshot; operator attestation alone (unverifiable); letting a later same-skill dispatch supersede an unfinished record (excuses a live writer); a paid harness probe (local probes answered the question).
Residual risk (cost of this option): a descendant that closed every inherited descriptor and writes after the stillness window.

Probe records (fork Findings, readiness proofs): a live background shell and its child hold `<task-id>.output` open and release it on exit; a live Claude Code process holds its session `tasks` directory open.

Carried lock: no hand edit of hook state; killed attempts stay failed and a later valid completion is still required.

Correction 2026-11-03 after implementer leaf review (slots/leaf-review-B.md R8-R10, slots/leaf-review-C.md 4-6), A's pick under autopilot: the close re-checks attempt identity after stillness and publishes completed_at, killed evidence and termination in one guarded mutation; termination eligibility is bound to the attempt so a same-handoff retry never inherits it; declared output directories are re-listed at each stillness sample; the killed stamp matches skill-completion's killed run; a record with no launched shells closes on the directory and stillness proofs. Residual risk narrowed to a descendant that closed every inherited descriptor and writes after the window.

Exclusion: the final-reply replay (leaf forked-final-reply) is not part of this leaf; this leaf does not edit `recheck-completion.ts`'s terminal rules.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
Interpretation for this leaf: proof is the real `stop-excluded-worker.ts`, `enter-blueprint.ts` and `advance-phase.ts` CLIs over seeded hook state in a temporary directory; a holder is a real child process (for example `sleep`) started by the test with the file or directory open, and absence is a released file; no model or outside call; the refusal cases are done-criteria written at charting.

## Leaf architecture

- Owned: .claude/workflow/scripts/stop-excluded-worker.ts (new attestation kind, its argument and refusal text, and the stillness target collection: declared directories re-listed at each sample) and its tests; one guarded hook-state mutation that re-checks attempt identity (session_id, opened_at, tool_use_id; same pattern as the identity check in `bindAndClaimDispatchAttempt`) and publishes completed_at, killed failure_evidence and the termination record together; and the minimal change that binds termination eligibility to the attempt (stop-excluded-worker's existing-termination confirmation and advance-phase's termination excusal match the attempt, not only the window key) while attempt history keeps the old proof; the third termination reader, `terminationBlocking` in hook-state-tracking.ts (retired-attributed dispatches), follows the same attempt-bound lookup or keeps a key derivable from the dispatch record. (B R8-R10, C recheck)
- Writer pin (C): the close stamps the same fields a killed run gets from skill-completion today: `completed_at`, `completion_outcome` as `finalizeDispatch` stamps for a killed run, `failure_evidence` starting `killed run:` and the hard-break fact set as skill-completion sets it for a killed run without delivery evidence, so `isKilledRecord`, `dispatchBreakBlocking`, `hardBreakReplaced`, `attemptEvidenceClear` and `recordSuperseded` see a killed run exactly as they do now.
- Worker id for an unclaimed record (C): `agent_id`, else `unbound_agent_id`, else the forked receipt in the caller transcript; Open for the plan: share recheck-completion's `recoverForkedReceipt` by export rather than copying it.
- Reused: `confirmStill` sampling, the killed-run evidence shape read by `isKilledRecord` in advance-phase.ts, admission and enter-blueprint refusals.
- Inputs read: the dispatch's `session_id` (SkillDispatch) and the worker's `agent_lifecycle` entry `launched_shells`; the harness task directory derived from the runtime temp root, the uid and the project slug of the dispatch's working directory.
- State altered: an unfinished record gains `completed_at`, killed `failure_evidence` and a termination record. Consumers relying on it: `advance-phase.ts` (`isKilledRecord`, `recordExcusedByProof`, supersede rules), `enter-blueprint.ts` unfinished-record refusal, admission's unfinished-dispatch refusal in hook-state-tracking.ts.
- Open for the plan: how the harness temp root and project slug are derived (read Claude Code's convention from a live session directory; the runtime temp root may be `$CLAUDE_CODE_TMPDIR` or `/tmp/claude-<uid>`) and the holder read (`fuser` exit code or a /proc fd scan); whether the close is a flag on the existing command or its own subcommand (single purpose preferred).
