---
name: write-batch
description: Forked batch writer for write-content. Writes every unit named in a batch handoff, one page per unit, with the parent's kit, libraries, and only the unit and repair subroutines the batch actually carries. Invoke with the handoff path as the argument.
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
  parent: write-content
  libraries:
    - ../_shared/libraries/humanizer-contract/INDEX.md
    - libraries/humanizer-seo-reconciliation.md
  units:
    buying-guide: units/buying-guide
    case-study-page: units/case-study-page
    category-page: units/category-page
    commerce-functional: units/commerce-functional
    comparison-page: units/comparison-page
    core-about: units/core-about
    core-contact: units/core-contact
    core-homepage: units/core-homepage
    core-pricing: units/core-pricing
    industry-page: units/industry-page
    legal-page: units/legal-page
    location-page: units/location-page
    product-page: units/product-page
    resource-page: units/resource-page
    service-page: units/service-page
    solution-page: units/solution-page
  repairs:
    missing_sections: targeted/missing-sections
    violations: targeted/violations
  reads:
    create: [spec_path]
    review: [spec_path, path]
    repair: [spec_path, path]
---

# Write Batch (forked)

Handoff path: $ARGUMENTS

## Handoff

```json
```


!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-batch "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-batch "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-batch "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-batch "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-batch "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-batch "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-batch "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-batch "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-batch "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-batch "$ARGUMENTS" --page 10`


## Work

Everything you need is above. The injected context carries the parent's quickref, contracts, libraries, and one `## Subroutine:` section per distinct `unit_type` and `repair.kind` present in `work.items`. Do not read any file other than the paths named in `work.items`. Every request re-sends your whole context, so use exactly two turns:

**Turn 1.** Read every path named by the `batch.reads` keys for each unit's mode in one message (one Read call per path, all in parallel). Mode per item: `repair` field present -> repair; `review_only: true` -> review; else create. Read string fields and every entry of list fields, skipping `null`. `path` is read only for review and repair units; for create units it is the future output, not an input.

**Turn 2.** In one message, Write every output to its `output_path` and Write the log to `outputs.log_path` verbatim. Compose each unit per its injected subroutine and the libraries. For a `repair` unit, read the existing artifact at `path`, change only what `repair.items` flags, and write the result to `output_path`. No verification re-read.

Never read or write the manifest, batch assignments, business folder, IA, directives or library files unless a `work.items` field names them. Never use Bash. If a Write is blocked by a hook, stop and report `HALT` with the exact hook message. A unit whose `unit_type` has no injected subroutine is failed; log it and continue.

Log format:

```markdown
---
skill: write-batch
task: "batch [batch_id]"
started: "[ISO8601]"
completed: "[ISO8601]"
status: success | partial | failed
result: DONE | PARTIAL | FAILED
written: <n>
failed: <n>
warnings: <n>
---

# Batch [batch_id] Execution Log

Route: whole-skill

## Summary

<Wrote N of M units.>

Coverage: complete | residue: <unit_id: reason>[; ...]

## Units

- Written units: unit_id -> output_path, one per line
- Failed: unit_id: reason, one per line
```

A residue `Coverage:` line means `status: partial`, `result: PARTIAL`. A fully failed batch is `status: failed`, `result: FAILED`, `Coverage: complete`.

Reply with exactly:

```
DONE | PARTIAL | FAILED
Log: [outputs.log_path]
Coverage: <complete | residue: <obligation>[; <obligation>]>
```

The `Coverage:` line matches the log's `## Summary` Coverage line and is the final line. A residue run returns `PARTIAL`; a fully failed run returns `FAILED`.
