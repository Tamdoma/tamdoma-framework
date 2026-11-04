# Dead-session close (#534)

## Question

Q1. How does a dispatch whose worker and background shells died with a Claude Code session restart close, so the phase can advance or re-enter, without closing a live writer?

### Carries

- Lock: no hand edit of hook state (#534 report, lost-completion-replay).
- Lock: killed attempts stay failed; a later valid completion is still required (advance-phase.ts:420-433).

## Findings

- Mechanism holds on main (A,B,C): shell liveness comes only from the stored `background_tasks` snapshot (.claude/hooks/infrastructure/hook-state-tracking.ts:1664-1670, via recheck-completion.ts:397-415); `stop-excluded-worker.ts` exits 3 whenever `completed_at === undefined` (:333-338); `findAttestation` (:213-221) accepts only a hook capture, killed-run evidence or a DONE log; advance-phase needs a termination record for an unfinished fork (:426-433, :504-509); enter-blueprint and admission refuse the open record.
- Recorded fields: `background_tasks` holds `{id, type, status}` only (hook-state-core.ts:546); the dispatch holds `session_id` (:453). No SessionStart/SessionEnd hook records anything.
- Probe 1 (A, 2026-11-03, Linux, Claude Code 2.1.317, session a0c71fd6-26ad-40e4-9976-2238a7ecd22b): a background Bash `sleep 45` (task brpckcjzs) wrote to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/<session>/tasks/brpckcjzs.output`; while live, `fuser <file>` listed the bash wrapper (pid 3492498) and `sleep` (3492499); after exit, `fuser` exited 1 with no holder. Cleanup: none needed (file left by the harness). Limits: one normal exit in a live session, not a restart; a descendant that closes inherited descriptors is not covered.
- Probe 2 (A, same session): the live Claude Code process (pid 3437627) holds the session's `tasks` directory open (one fd under /proc/3437627/fd); `fuser` on the session transcript .jsonl showed no holder. Limits: one harness version; the path convention is harness-internal.
- B's R1: holder absence alone does not prove the worker ended; answered by probe 2 (session directory holder) plus the existing stillness check; residual risk stays stated.
- C's earlier operator-attestation pick withdrawn (map-rebuttal-C.md).
- Evidence tier: better-than-training (source and local probes, 2026-11-03).

## Taken

A's pick (autopilot, 2026-11-03), C agrees, B's R1 adopted: `stop-excluded-worker.ts` gains a session-ended close that passes only when (a) no process holds the recorded session's harness task directory open, (b) every launched shell id (`entry.launched_shells`) has its `<id>.output` file there with no holder, and (c) the existing `confirmStill` over the dispatch's write paths passes. Any missing directory or file, or any holder, refuses naming the exact missing proof. It writes `failure_evidence: 'killed run: session <id> ended'` and a termination record through the existing writers; units stay pending; enter-blueprint, admission and advance-phase then use their existing killed and supersede rules. Covers unclaimed and claimed suspended records. Linux-only, as unit-outcomes' flock already is.
Reason: the only machine-checkable death evidence the host leaves; reuses the killed shape and termination record that every consumer already reads.
Rejected: time-based expiry (can kill a live long build); trusting the frozen snapshot; operator attestation alone (unverifiable); letting a later same-skill dispatch supersede an unfinished record (excuses a live writer); a paid harness probe (local probes answered the question).
Residual risk (cost of this option): a descendant that closed every inherited descriptor and writes after the stillness window.
Final-shape check 2026-11-03 (slots/final-shape-{B,C}.md): B holds within the stated residual risk; C holds with one correction adopted: (b) checks every id in `entry.launched_shells` (hook-state-tracking.ts:1569-1575), not only snapshot entries marked running: each launched shell's output file must exist with no holder.
Dissent: none.

Correction 2026-11-03 after implementer leaf review (slots/leaf-review-B.md R8-R10, slots/leaf-review-C.md 4-6), A's pick under autopilot: the close re-checks attempt identity after stillness and publishes completed_at, killed evidence and termination in one guarded mutation; termination eligibility is bound to the attempt so a same-handoff retry never inherits it (B R8); a replacement admitted during the stillness wait makes the close write nothing (B R9); declared output directories are re-listed at each stillness sample (B R10); the killed stamp matches skill-completion's killed run (C 4); worker id for an unclaimed record from agent_id, unbound_agent_id, then the forked receipt (C 5); a record with no launched shells closes on the directory and stillness proofs (C 6).
