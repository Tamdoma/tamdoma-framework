---
name: design-variant-batch
description: Forked batch writer for design-create-mockup. Builds every variant named in a batch handoff, one HTML file per unit, with the parent's kit, libraries, and only the unit and repair subroutines the batch actually carries. Invoke with the handoff path as the argument.
context: fork
agent: general-purpose
background: true
model: claude-opus-5-5
effort: medium
allowed-tools: [Read, Write]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
output-type: log
batch:
  parent: design-create-mockup
  libraries: []
  inject:
    create: [spec_path]
  units:
    variant: build/variant-builder
  repairs:
    functional: build/variant-builder
    distinctness: build/variant-builder
  reads:
    create: [tokens_path, content_files, ia_path]
    repair: [path, spec_path, tokens_path, content_files, ia_path]
---

# Design Variant Batch (forked)

Handoff path: $ARGUMENTS

## Handoff

```json
```


!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-variant-batch "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-variant-batch "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-variant-batch "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-variant-batch "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-variant-batch "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-variant-batch "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-variant-batch "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-variant-batch "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-variant-batch "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-variant-batch "$ARGUMENTS" --page 10`


## Work

Everything you need is above. The injected context carries the parent's quickref, contracts, libraries, one `## Unit brief:` section with this unit's own brief (create units only; a repair unit gets none), and one `## Subroutine:` section per distinct `unit_type` and `repair.kind` present in `work.items`. Do not read any file other than the paths named in `work.items` and the on-demand reads listed below. Every request re-sends your whole context, so use exactly two turns:

**Turn 1.** Read every path named by the `batch.reads` keys for the assigned unit's mode in one message (one Read call per path, all in parallel): `batch.reads.repair` when the unit carries a `repair` field, else `batch.reads.create`. Read string fields and every entry of list fields, skipping `null`. `path` is read only for repair units; for a create unit it is the future output, not an input. A create unit's brief is already injected as `## Unit brief:`; never Read `spec_path` again. A repair unit reads its revised `spec_path` instead.

**Turn 2.** In one message, Write the output to `output_path` and Write the log to `outputs.log_path` verbatim. Build the unit per its injected subroutine and brief. For a `repair` unit, read the existing artifact at `path`, change only what `repair.items` flags, and write the result to `output_path`. No verification re-read.

On demand, the unit may also read its own `asset_paths` entries, its own `reference_path`, and `.claude/skills/design-create-mockup/libraries/motion-reference.md`. Never read another unit's `spec_path` or `path`. Never read or write the manifest, batch assignments, business folder, IA, directives or library files unless a `work.items` field or the on-demand reads above name them. Never use Bash. If a Write is blocked by a hook, stop and report `HALT` with the exact hook message. A unit whose `unit_type` has no injected subroutine is failed; log it and continue.

Log format:

```markdown
# Batch [batch_id] Execution Log
Route: whole-skill
Turns: <n>
- Units assigned: N
- Written: N
- Failed: N (unit_id: reason, one per line)
- Written units: unit_id -> output_path, one per line
```

Reply with exactly:

```
DONE
Log: [outputs.log_path]
```
