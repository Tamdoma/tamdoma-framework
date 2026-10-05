---
name: design-shape-extraction-batch
description: Forked batch writer for design-create-components. Extracts content shapes for every unit named in a batch handoff, one page per unit, with the parent's kit, libraries, and only the unit and repair subroutines the batch actually carries. Invoke with the handoff path as the argument.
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
  parent: design-create-components
  libraries: []
  units:
    buying-guide: prep/content-shape-extraction
    case-study-page: prep/content-shape-extraction
    category-page: prep/content-shape-extraction
    commerce-functional: prep/content-shape-extraction
    comparison-page: prep/content-shape-extraction
    core-about: prep/content-shape-extraction
    core-contact: prep/content-shape-extraction
    core-homepage: prep/content-shape-extraction
    core-pricing: prep/content-shape-extraction
    industry-page: prep/content-shape-extraction
    legal-page: prep/content-shape-extraction
    location-page: prep/content-shape-extraction
    product-page: prep/content-shape-extraction
    resource-page: prep/content-shape-extraction
    service-page: prep/content-shape-extraction
    solution-page: prep/content-shape-extraction
---

# Design Shape Extraction Batch (forked)

Handoff path: $ARGUMENTS

## Handoff

```json
```


!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-shape-extraction-batch "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-shape-extraction-batch "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-shape-extraction-batch "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-shape-extraction-batch "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-shape-extraction-batch "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-shape-extraction-batch "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-shape-extraction-batch "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-shape-extraction-batch "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-shape-extraction-batch "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-shape-extraction-batch "$ARGUMENTS" --page 10`


## Work

Everything you need is above. The injected context carries the parent's quickref, contracts, libraries, and one `## Subroutine:` section per distinct `unit_type` and `repair.kind` present in `work.items`. Do not read any file other than the paths named in `work.items`. Every request re-sends your whole context, so use exactly two turns:

**Turn 1.** Read every `work.items[].spec_path` and `work.items[].path` in one message (one Read call per path, all in parallel).

**Turn 2.** In one message, Write every output to its `output_path` and Write the log to `outputs.log_path` verbatim. Compose each unit per its injected subroutine and the libraries. For a `repair` unit, read the existing artifact at `path`, change only what `repair.items` flags, and write the result to `output_path`. No verification re-read.

Never read or write the manifest, batch assignments, business folder, IA, directives or library files. Never use Bash. If a Write is blocked by a hook, stop and report `HALT` with the exact hook message. A unit whose `unit_type` has no injected subroutine is failed; log it and continue.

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
