# Brief: forked-final-reply

## What

`bun .claude/hooks/scripts/recheck-completion.ts` closes a forked Skill attempt that has no ledger stop (its PostToolUse:Skill receipt write and its SubagentStop were both lost) and no SubagentHandback call, when the worker transcript ends on its own `end_turn` final reply (trailing hook attachments ignored) and the worker was not offered a handback. The no-ledger route accepts that final-reply terminal and passes the reply text into the existing bind/claim and completer, which keep judging effort and the DONE log; the unit-outcomes row is written and `advance-phase` can close the phase. A worker that was offered a handback and ended without one, an unknown offer, a transcript that ends without a final reply, and open launches stay refused as today.

## Why

After #522's fix, the forked batch r11 b2 of `network-rendered-review` (MDConsultingNY/sun-aesthetic-clinic) still could not close: both hook writes were lost to lock contention, so recheck-completion fell to the legacy rule, which accepts only a SubagentHandback call that forked workers are never offered. The network stayed blocked before network-review-verify with no sanctioned recovery (Tamdoma/tamdoma-framework#533).

## Done-criteria

1. For a forked attempt with a caller-transcript forked receipt, no `agent_lifecycle` entry for the worker, a worker transcript ending on an `end_turn` assistant reply followed by a `hook_cancelled` SubagentStop attachment, no handback offer, a valid DONE log and a schema-valid review artifact for each unit (C), `recheck-completion --step <phase>` and the exact selector complete the attempt (agent id from the receipt, a claim, `completion_outcome: passed`), the batch's unit-outcomes row is written, and `advance-phase --from <phase> --manifest <manifest>` closes the phase.
2. The same no-ledger attempt stays unresolved, with no claim or completion written, when: the worker transcript shows a handback offer and no handback call; the offer resolves unknown (an unattributed offer-shaped entry or an unreadable transcript); the transcript ends on a tool call, or its terminal shape is `ended` (no final reply) (C); or a recorded launch is still open.
3. Existing replay outcomes hold: ledger-backed forked replays, handback-ending legacy replays, deferred, suspended, pruned-child and killed replays keep their current results, and a repeated recheck of a completed attempt prints `completion already passed`.
