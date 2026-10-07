---
name: test-context-probe-batch-sonnet
description: Context-acceptance batch probe pinned to the sonnet slot group; renders scratch/pad from the test-context-probe parent so the log-facts live proof can dispatch through meta-batch-slot-6 with matching pins.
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
  parent: test-context-probe
  units:
    probe_unit: scratch/pad
---

# Test Context Probe Batch Sonnet (forked)

Handoff path: $ARGUMENTS

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe-batch-sonnet "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe-batch-sonnet "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe-batch-sonnet "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe-batch-sonnet "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe-batch-sonnet "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe-batch-sonnet "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe-batch-sonnet "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe-batch-sonnet "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe-batch-sonnet "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe-batch-sonnet "$ARGUMENTS" --page 10`

## Work

Everything you need is injected above, including your handoff.

- Do what the handoff asks. If it names a report token or a question, answer it from the injected content only.
- Then write a run log at the handoff's outputs.log_path per the injected `## Log facts` section, and one sentence about what you did.
