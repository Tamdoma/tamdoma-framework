---
name: write-batch
description: Forked batch writer for write-content. Writes every unit named in a batch handoff, one page per unit, with the parent's kit, libraries, and only the unit and repair subroutines the batch actually carries. Invoke with the handoff path as the argument.
context: fork
agent: general-purpose
background: true
model: claude-opus-4-8
effort: medium
allowed-tools: [Read, Write]
argument-hint: "[handoff-json-path]"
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
---

# Write Batch (forked)

Handoff path: $ARGUMENTS

## Handoff

```json
!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`
```

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-batch "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

## Task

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
