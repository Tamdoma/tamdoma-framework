# Brief: transcript-hook-trailers

## What

`inspectWorkerTranscript` (`.claude/hooks/infrastructure/effort-evidence.ts`) ignores trailing entries with `type: 'attachment'` whose `attachment.type` begins with `hook_` when it picks the terminal entry. A child transcript that ends on a successful SubagentHandback result, an end_turn reply or a harness-ended reply followed only by such hook attachments now reads terminal. `recheck-completion.ts` can then close the dispatch without rerunning the finished work.

## Why

#513: three review children handed back successfully, then lost their SubagentStop record to the hook-state lock timeout. The transcript fallback rejected them because each transcript ends with `hook_cancelled` or `hook_non_blocking_error` attachments after the handback (effort-evidence.ts takes the last attributed entry, and attachments carry agentId and sessionId). Re-dispatch is then blocked by log-collision and re-entry by open records, so the phase had no legal move.

## Done-criteria

1. `bun .claude/hooks/scripts/recheck-completion.ts` over a seeded hook state whose absent child's transcript ends with a successful SubagentHandback tool_result followed by a `hook_cancelled` and a `hook_non_blocking_error` attachment entry reports that child terminal and completes the dispatch, where before the change it reported `does not end on a successful handback, an end_turn reply or a harness-ended reply`.
2. The same seeded transcript with an assistant tool_use as its last message entry, followed by hook attachments, is still reported not terminal.
3. A trailing entry that is not a hook attachment, such as a user message after the handback, still decides the terminal judgment exactly as before.
4. The worker-transcript path in `recheck-completion.ts` (the caller near `:375`) gets the same skip, and its refusals for a worker whose transcript does not end on its own handback are otherwise unchanged.
