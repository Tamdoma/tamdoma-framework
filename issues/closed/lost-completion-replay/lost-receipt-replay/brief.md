# Brief: lost-receipt-replay

## What

`bun .claude/hooks/scripts/recheck-completion.ts` closes an admitted forked Skill dispatch whose PostToolUse:Skill receipt write was lost (no `agent_id`, no claim, no completion). It reads the worker's id from the forked receipt in the caller transcript (the tool_result for the record's `tool_use_id`, in the record's session), proves the worker finished with the shared latest-stop judge, binds and claims that exact attempt in one checked write, and completes it through the existing completer, which writes the unit-outcomes row; `advance-phase` can then close the phase. The unconditional "has no claim and no blocking verdict" refusal is removed, the suspended and fork-completion replay routes become one route, and `--step` no longer returns an already passed sibling ahead of an unfinished one.

Consumes from blocked-by leaf receipt-one-write: the exported in-memory bind helper, so the replay binds under the same rule the hook uses. (C)

## Why

After a hook-state lock timeout in posttool-skill, batch b2 of `network-rendered-review` stayed open with a DONE log and written outputs. recheck refused it, `--step` picked the passed sibling b1, advance-phase refused missing unit outputs and re-dispatch was blocked by the DONE log, so the network could not proceed without a hand edit of hook state (Tamdoma/tamdoma-framework#522).

## Done-criteria

1. In a phase holding a passed batch and an admitted, never-bound forked batch whose caller transcript holds its forked receipt and whose worker's latest ledger stop is terminal, `recheck-completion --step <phase>` and the exact selector each complete the never-bound batch: the record carries the receipt's agent id, a claim and `completion_outcome: passed`, the batch's unit-outcomes row is written, and `advance-phase --from <phase> --manifest <manifest>` then closes the phase.
2. recheck-completion prints the reason, adds no claim or completion and deletes no `pending_skill_stops` entry when: the record has no transcript or no tool_use_id on record; the caller transcript has no tool_result for the record's tool_use_id; the matching tool_result belongs to another session or is not a forked receipt; (B,C) the worker's ledger entry has a start and no stop; (C) a worker start follows its latest stop; the latest stop is stored suspended, the worker launched shells and no task snapshot exists; or another agent is bound. When another completer claims or completes the record after the read, recheck adds nothing and that completer's claim and completion stand. (B)
3. Existing replay outcomes hold: a step whose records all passed still prints `completion already passed`; several unfinished records still print one selector each and change nothing; suspended, pruned-child, deferred, killed and claimed fork replays keep their current results; and recheck-completion has one fork replay route that claims after terminal proof.
