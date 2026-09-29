---
name: meta-batch-slot-9
description: Pooled batch slot 9 of 10 (sonnet group). Renders the worker named in the handoff via inject-context --render.
context: fork
agent: general-purpose
background: true
model: claude-sonnet-5-5
effort: high
allowed-tools: [Read, Write, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
output-type: log
---

# Meta Batch Slot 9

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render meta-batch-slot-9 "$ARGUMENTS"`
