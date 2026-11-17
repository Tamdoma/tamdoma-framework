---
name: arch-template-build-batch
description: Forked batch writer for arch-create-wireframe. Writes one topic card YAML per read named in a batch handoff, from the read's unit input, with the parent's kit and only the unit and repair subroutines the batch actually carries. Invoke with the handoff path as the argument.
context: fork
agent: general-purpose
background: true
model: claude-opus-5-5
effort: medium
allowed-tools: [Read, Write, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
output-type: log
batch:
  parent: arch-create-wireframe
  units:
    read-card: patterns/topic-card
  reads:
    create: [spec_path]
    review: [spec_path, path]
    repair: [spec_path, path]
---

# Arch Template Build Batch (forked)

Handoff path: $ARGUMENTS

## Handoff

```json
```


!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-template-build-batch "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-template-build-batch "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-template-build-batch "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-template-build-batch "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-template-build-batch "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-template-build-batch "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-template-build-batch "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-template-build-batch "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-template-build-batch "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-template-build-batch "$ARGUMENTS" --page 10`


## Work

Everything you need is above. The injected context carries the parent's quickref, contracts, and one `## Subroutine:` section per distinct `unit_type` and `repair.kind` present in `work.items`. Each unit is one read: its unit input is at `spec_path` and its card goes to `output_path`. Do not read any file other than the paths named in `work.items`. Every request re-sends your whole context, so use exactly two turns:

**Turn 1.** Read every path named by the `batch.reads` keys for each unit's mode in one message (one Read call per path, all in parallel). Mode per item: `repair` field present -> repair; `review_only: true` -> review; else create. Read string fields and every entry of list fields, skipping `null`. `path` is read only for review and repair units; for create units it is the future output, not an input.

**Turn 2.** In one message, Write one card YAML per unit to its `output_path` and Write the log to `outputs.log_path` verbatim. Compose each card per the injected `patterns/topic-card` subroutine from the digests and `usable_page1` in the unit input, including its `call` with a rationale. For a `repair` unit, read the existing card at `path`, change only what `repair.items` flags, and write the result to `output_path`. No verification re-read.

Never read or write the manifest, batch assignments, route facts, business folder, IA, directives or library files unless a `work.items` field names them. Never use Bash. If a Write is blocked by a hook, stop and report `HALT` with the exact hook message. A unit whose `unit_type` has no injected subroutine is failed; log it and continue.

Log: write it to the handoff's `outputs.log_path` per the injected `## Log facts` section.

Reply with exactly:

```
DONE | PARTIAL | FAILED
Log: [outputs.log_path]
Coverage: <complete | residue: <obligation>[; <obligation>]>
```
