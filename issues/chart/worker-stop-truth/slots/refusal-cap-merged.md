# refusal-cap, merged notes

Sources: refusal-cap-A.md, -B.md, -C.md (blind, 2026-12-03, main 7277b65be1), plus four probes A ran after reading the returns (forks/refusal-cap.md `## Charting proofs`). Slot tags show who holds each line.

## Q1 as asked: what caps the refusal?

- 1a host `stop_hook_active` (A, withdrawn). Refuted: recorded p6 (fixtures/fork-terminal-stop/events-p6.jsonl, the stop after `[handback-send-enforce]`) carries `stop_hook_active: true` with no framework block, so 1a skips that stop; `SubagentStart` resumes come back `false`, so it is not a per-dispatch cap either (B E1, C). A checked p6 and agrees.
- 1b one refusal per dispatch, test-and-set on the dispatch record inside `mutateHookStateStrict`; refuse only when this call set it; a failed write refuses nothing and the stop takes today's path (B, C, now A).
- 1c both (none). Brings back 1a's skip and stacks.

## New fact that reshapes the fork: a stop after SubagentHandback cannot be refused

B Q2 and C Q1 asked it. A ran it (probes on 2026-12-03, Haiku, 2.1.334, auto mode):
- Probe handback-probe2 and -probe4: a background agent called `SubagentHandback` ("Report delivered to your caller"), then the SubagentStop hook printed `decision: block`. The agent's transcript ends at the handback result: no "Stop hook feedback" entry and no further call. The session lived about 1 s after the block, so the run is suggestive, not a clean negative; the host's own tool text says the call "ends your run". Two attempts to hold the session open longer failed (the harness blocks a foreground `sleep 60`/`sleep 120`), so A stopped paid launches of that operation under lifecycle-rules `## Grant reuse and paid sessions`.
- Probe handback-deny-probe (new operation): a PreToolUse hook on `SubagentHandback` denied the call (`permissionDecision: deny` with a reason) while the log was absent and a `sleep 900` ran. The worker retried the handback once unchanged (denied again), then wrote the log, loaded TaskStop, stopped the shell and handed back successfully. The PreToolUse payload carries `agent_id`, `agent_type`, `tool_name: SubagentHandback`, `tool_input.message`.
- Recorded framework forks: of the recordings under `.claude/hooks/tests/fixtures` whose worker transcript starts "Base directory for this skill", only 3 contain a `SubagentHandback` call; the rest end with a plain reply. Handback is offered after a fork stops with background work and is resumed (p6, #858's shape). So both exit forms occur in real runs.

## A's reshaped proposal (for rebuttal)

One obligation rule, two exit points, one cap.
1. One pure function names the unmet obligations of a bound dispatch's worker: the declared `outputs.log_path` absent or stale by completion's own rule (`resolveExistingSkillLogPath` plus `isStaleLog` against `opened_at`; B P4, C 4), and each own `launched_shells` entry listed running in `background_tasks`.
2. Handback exit: a PreToolUse hook on `SubagentHandback` denies the call while any obligation is unmet, naming every one (log path; each shell id with "stop it with TaskStop"). This is the #858 fix and the handed-back #848 case.
3. Plain-reply exit: SubagentStop refuses (`decision: block`, exit 0) a stop that is `terminal` for a worker that has not handed back, when the log obligation is unmet. Shells are not an obligation there: a not-handed-back stop with an own shell running is `suspended` today and resumes when the shell ends (normal mid-run wait). A handed-back stop is never refused (the probes above).
4. Cap: one refusal per dispatch across both points, test-and-set (1b). Refuse only on an unclaimed, uncompleted dispatch (C P2). The refusal text says it is the only one. A worker that does not comply ends as today: NO_LOG, or suspension plus the existing stall notice.
5. Carried pitfalls as binding parts: no stdout before the JSON decision, warnings to stderr (C P3); a refused SubagentStop writes no ledger event but refreshes the lease (C P4); an unbound (held) stop or unbound handback is never refused (A, B P3); the 8 s hook timeout falls open to today's path (A, B P5); dispatch-record copy paths do not carry the field into a retry (B P6).
6. Cost: one new PreToolUse registration and file; one optional dispatch field; the single-stop tests that assert immediate NO_LOG or suspension change on purpose (C P5).

Rejected by A: SubagentStop only (cannot act after a handback, the #858 path); PreToolUse only (most recorded forks never call SubagentHandback, the #848 shape); two refusals per dispatch because probe 5 needed two denies (a count from one run; the first deny's text said "before handing back" and the worker re-called anyway; the refusal text naming the steps as "do these now, before any other call" is the cheaper change, and non-compliance falls back to today).

## Where slots differ

- B Q5: refuse a HALT reply without a log (B yes). A agrees: the record keeps NO_LOG either way and the cap ends it after one try. C silent.
- C 5: skip the log refusal when context delivery already failed (`CONTEXT_DELIVERY_FAILED`). A: yes, a worker that never got its prompt cannot write its log; refusing it burns a turn for nothing.
- C 3: refuse a shell stop only when every condition is `shell-running`. Under A's reshape the shell obligation lives only at the handback gate, so the question moves there: deny names only own running shells and the log, nothing else.
- B Q3: the caller may act on a DONE before the late log. Under the handback gate the report is not delivered until the obligations are met, so this goes away for handed-back workers; for plain replies the refused stop never returns to the caller.
