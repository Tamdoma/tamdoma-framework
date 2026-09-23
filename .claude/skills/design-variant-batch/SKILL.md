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


!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-variant-batch "$ARGUMENTS"`


## Work

Everything you need is above. The injected context carries the parent's quickref, contracts, libraries, one `## Unit brief:` section with this unit's own brief, and one `## Subroutine:` section per distinct `unit_type` and `repair.kind` present in `work.items`. Do not read any file other than the paths named in `work.items` and the on-demand reads listed below. Every request re-sends your whole context, so use exactly two turns:

**Turn 1.** Read every path named by the `batch.reads.create` keys for the one assigned unit in one message (one Read call per path, all in parallel). Read string fields and every entry of list fields, skipping `null`. The unit's brief is already injected as `## Unit brief:`; never Read `spec_path` again.

**Turn 2.** In one message, Write the output to `output_path` and Write the log to `outputs.log_path` verbatim. Build the unit per its injected subroutine and brief. No verification re-read.

On demand, the unit may also read its own `asset_paths` entries, its own `reference_path`, and `.claude/skills/design-create-mockup/libraries/motion-reference.md`. Never read another unit's `spec_path` or `path`. Never read or write the manifest, batch assignments, business folder, IA, directives or library files unless a `work.items` field names them. Never use Bash. If a Write is blocked by a hook, stop and report `HALT` with the exact hook message. A unit whose `unit_type` has no injected subroutine is failed; log it and continue.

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
