---
name: size-fit-batch
description: Fixed-size batch worker fixture for the size-fit-parent parent. Mirrors write-batch's frontmatter and 10-page inject contract so size-boundary tests measure padding they own, not living skill text.
context: fork
agent: general-purpose
background: true
model: claude-sonnet-5-5
effort: high
allowed-tools: [Read, Write, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
output-type: log
batch:
  parent: size-fit-parent
  libraries:
    - libraries/size-pad.md
  units:
    service-page: units/service-page
  repairs:
    violations: targeted/violations
  reads:
    create: [spec_path]
    review: [spec_path, path]
    repair: [spec_path, path]
---

# Size Fit Batch (forked fixture)

Handoff path: $ARGUMENTS

## Handoff

```json
```


!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" size-fit-batch "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" size-fit-batch "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" size-fit-batch "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" size-fit-batch "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" size-fit-batch "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" size-fit-batch "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" size-fit-batch "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" size-fit-batch "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" size-fit-batch "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" size-fit-batch "$ARGUMENTS" --page 10`


## Work

Everything you need is above. The injected context carries the parent's pad
library and one `## Subroutine:` section per distinct `unit_type` and
`repair.kind` present in `work.items`. This worker exists so page-fit tests
exercise a stable render: its body and the parent's pad file are fixed bytes
and never change with skill rewrites.

Use exactly two turns. Turn 1 reads every path named by the `batch.reads`
keys for each unit's mode. Turn 2 writes every output to its `output_path`
and writes the log to `outputs.log_path` verbatim. A unit whose `unit_type`
has no injected subroutine is failed; log it and continue.
