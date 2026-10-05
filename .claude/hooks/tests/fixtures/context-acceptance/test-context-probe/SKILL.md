---
name: test-context-probe
description: Context-acceptance probe. Forked handoff skill whose one route injects a growable scratch pad; materialized into the acceptance consumer only, never shipped.
context: fork
agent: general-purpose
background: true
model: claude-sonnet-5-5
effort: low
allowed-tools: [Read, Write, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
output-type: log
routes:
  probe: [scratch/pad]
---

# Test Context Probe

Handoff path: $ARGUMENTS

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe "$ARGUMENTS" probe --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe "$ARGUMENTS" probe --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe "$ARGUMENTS" probe --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe "$ARGUMENTS" probe --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe "$ARGUMENTS" probe --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe "$ARGUMENTS" probe --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe "$ARGUMENTS" probe --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe "$ARGUMENTS" probe --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe "$ARGUMENTS" probe --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-context-probe "$ARGUMENTS" probe --page 10`

## Work

Everything you need is injected above, including your handoff.

- Do what the handoff asks. If it names a report token or a question, answer it from the injected content only.
- Then write a run log at the handoff's outputs.log_path with frontmatter carrying status: success and result: done, and one sentence about what you did.
