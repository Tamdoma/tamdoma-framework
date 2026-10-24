# Design: refused-handback-terminal

## Binding decisions, verbatim

### refused-handback (issues/chart/resumed-agent-completion/forks/refused-handback.md), A's autopilot pick 2026-10-21, not an operator answer

Q3 (3a): a `SubagentHandback` tool result with `success: false` in the worker's own transcript is a `not-offered` signal; a later advert or call is again `offered` (latest own signal wins). Matched on the result's `success` field, not the message wording. Reason: reads the harness's own evidence that no handback can be recorded, and keeps the obligation whenever the tool is live. Rejected: 3b exempt every SendMessage-resumed child (hides a real missing handback).

Excluded here: slot identity (slot-worker-identity), supersession (late-failure-supersede).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation: the host stage is replayed from one real recording: `/home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b689b695-5ee7-422b-bbeb-ff7594f7056d/subagents/agent-a73419208ec8e4b07.jsonl` (Claude Code, 2026-10-20 session b689b695), whose line 151 is the SubagentHandback tool_use and line 152 the `user` tool_result carrying `toolUseResult: {success: false, message: "Nothing was sent: SubagentHandback is not active for this agent. ..."}` and the same JSON as text content. The leaf copies the lines it needs, unchanged, into a committed fixture under the existing hook test fixtures with that source and date named; it never hand-patches them. Hand-written negatives (criteria 2 and 3) are labelled synthetic. Criterion 1 fails on the base commit and passes after. No live model run, no new runner.

## Leaf architecture

Owned surfaces: `.claude/hooks/infrastructure/effort-evidence.ts` `offerSignal` and `resolveHandbackOffer`, plus their tests.

- Refusal shape (recording line 152): `type: user`, `message.content[]` with `type: tool_result`, `tool_use_id` equal to the SubagentHandback tool_use id, text content `{"success":false,...}`, and top-level `toolUseResult.success === false`. Open for the plan: whether to read `toolUseResult` or the parsed text content; either reads the `success` field, never the message wording, and the tool_use id must belong to a SubagentHandback call in the same transcript.
- Attribution: the entry counts only when its agentId/sessionId name this worker, as other signals do in `resolveHandbackOffer`; an unattributable refusal resolves `unknown` like other unattributable signals.
- Consumers of the offer state: `hook-state-tracking.ts` `evaluateAgentStopBefore` and `recheck-completion.ts`; they read `not-offered` today and need no change. Open for the plan: confirm with a search that no other consumer treats a refused call differently.
- Excluded: SubagentHandback recording (a successful handback is unchanged).
