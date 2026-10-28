# Brief: pruned-child-terminal

## What

`recheck-completion.ts` proves a pruned fork child terminal from its own transcript when the last attributed entry is either the successful SubagentHandback result or an assistant entry with `stop_reason: end_turn`, non-empty text and no `tool_use` block, and the child meets the live stop obligations: offer evidence known, a successful handback somewhere before that entry when it was offered, no open launch, and the entry stamped before the worker stop. Background Bash notices close against the accepted terminal entry. Each recovered child's proof records which shape was accepted.

## Why

After #394 the pruned-child replay finds every child transcript, then rejects all of them, because it accepts only a final SubagentHandback result (#424). Background fork children normally end on a plain `end_turn` reply, and one reported child handed back earlier and kept working. The live stop rule accepts both. The deferred `content-review` progression cannot close and there is no legitimate workaround.

## Done-criteria

1. `bun .claude/hooks/scripts/recheck-completion.ts --step <phase>` on a suspended worker stop whose pruned fork children were not offered SubagentHandback and each end on an `end_turn` assistant reply with text, no open launch, stamped before the worker stop, closes the deferred progression, and each child's proof carries `terminal: final-reply`.
2. The same replay recovers an offered child that called SubagentHandback successfully earlier and then ended on an `end_turn` reply.
3. The replay still refuses, naming the child and reason, when the child's last attributed entry is a `tool_use` or a pending tool result, when its last attributed entry is an assistant reply without `end_turn` (the successful handback result is a user entry and is judged by its own shape), when an offered child has no successful handback, when offer evidence is unknown, when a background Agent launch or a background Bash launch without a completed notice before the terminal entry remains, when the terminal entry is stamped at or after the worker stop, and when a line does not parse.
4. A child ending on its successful handback result still recovers, with `terminal: handback`.
