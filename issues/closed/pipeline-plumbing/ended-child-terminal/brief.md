# Brief: ended-child-terminal

## What

Completion replay (`recheck-completion.ts`) treats a background child the harness ended as failed-terminal, so the parent's own completion decides the phase. A child whose ledger cannot prove it terminal, whether it has a ledger entry or not, is judged from its transcript; besides today's successful-handback and `end_turn` endings, a final attributed assistant entry with no tool use, stamped before the worker stop, with a non-null `stop_reason` other than `end_turn`, `tool_use` or `pause_turn`, is failed-terminal and owes no handback. Live SubagentStop handling is unchanged.

## Why

Tamdoma/tamdoma-framework#466: three background helpers of a forked worker were ended by the harness ("Autocompact is thrashing", last entry `stop_reason: stop_sequence`). The worker finished and every check passed, but `recheck-completion` reported `background child <id> not yet terminal` forever, TaskStop found no task, and the phase could not close.

## Done-criteria

1. A replay whose worker launched a child that has a ledger entry with no terminal stop, and whose child transcript ends on an assistant entry with `stop_reason: stop_sequence`, no tool use, stamped before the worker stop, completes. Shown red on the base with the reported `not yet terminal` reason.
2. The same with no ledger entry for the child completes.
3. A child whose last entry has `stop_reason` `tool_use`, `pause_turn` or null, or a tool use, or is stamped after the worker stop, still blocks.
5. A retained child stays blocking when a recorded start before the worker stop follows the transcript ending offered as terminal proof; recovery never uses an ending from the child's earlier execution. (A,B)
4. An offered child ending on an `end_turn` reply with no successful handback still blocks with the existing missing-handback reason.
