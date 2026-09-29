---
name: meta-batch-slot-2
description: Pooled batch slot 2 of 10 (opus group). Renders the worker named in the handoff via inject-context --render.
context: fork
agent: general-purpose
background: true
model: claude-opus-5-5
effort: medium
allowed-tools: [Read, Write, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
output-type: log
---

# Meta Batch Slot 2

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render meta-batch-slot-2 "$ARGUMENTS"`
