# Brief: pruned-child-sibling-path

## What

`proveAbsentChildTerminal` in `.claude/hooks/scripts/recheck-completion.ts` reads a pruned child's transcript at `<dirname(worker transcript)>/agent-<child>.jsonl`, the sibling of the worker's own transcript, instead of passing the worker transcript to `deriveAgentTranscriptPath`, which expects a main-session transcript and doubles `<session>/subagents`. The path is computed once from the fixed layout, with no directory search. A worker with no transcript on record keeps today's "cannot be derived" refusal.

## Why

Tamdoma/tamdoma-framework#394: after the #378 fix (`pruned-child-replay`), `recheck-completion.ts --step content-review` refuses every pruned child as `transcript missing or unreadable: …/<session>/subagents/<session>/subagents/agent-<child>.jsonl`, while the files exist at `…/<session>/subagents/agent-<child>.jsonl` next to the worker's `agent-<worker>.jsonl`. Both sources `workerTranscript` reads hold the worker's own transcript: `suspended_stop.agent_transcript_path` (written by `subagentstop-skill.ts`) and the fork evidence record's `transcript_path` (the same `agentTranscriptPath`). So the #378 recovery cannot succeed for any subagent worker and content-review cannot close.

## Done-criteria

1. With the worker transcript at `<root>/<session>/subagents/agent-<worker>.jsonl` and each pruned child's transcript beside it, a replay of the suspended worker stop finds every child transcript and records its proof with that sibling path. Shown failing on the base and passing after.
2. A child whose sibling transcript is absent is still refused as `transcript missing or unreadable`, naming the sibling path.
3. A child transcript placed only at the old doubled path `<session>/subagents/<session>/subagents/agent-<child>.jsonl` is not read: that child is refused as missing.
