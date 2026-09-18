# Chart: skill-fork-lifecycle

## Destination
A forked skill dispatched through the Skill lane writes its declared outputs and its completion runs gates and progression on the installed host.

## Forks taken
- [argument-kind-lock](forks/argument-kind-lock.md): static `argument-kind` frontmatter fix released into this handoff as its own leaf (operator 2-B, 2026-09-18)
- [completion-contract](forks/completion-contract.md): per-worker SubagentStop completion for background forks, supersedes the terminal-return lock for them
- [batch-concurrency](forks/batch-concurrency.md): committed pool of N thin slot skills rendering the batch worker named in the handoff, SubagentStop per-worker completion, deadline below the grant

## Forks open
None.

## Fog
None.

## Off route
- One chart for all three reports (B rebuttal R5): shapes define Destination as an observable outcome, and prior charts in this repo split by outcome; three charts kept, disagreement recorded.

## Territory map
See ../skill-fork-lifecycle/slots/map-merged.md and map-rebuttal-B.md.

Handed off 2026-09-18
