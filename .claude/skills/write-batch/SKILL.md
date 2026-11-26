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
    custom-page: units/custom-page
    industry-page: units/industry-page
    legal-page: units/legal-page
    location-page: units/location-page
    product-page: units/product-page
    resource-page: units/resource-page
    service-page: units/service-page
    solution-page: units/solution-page
  repairs:
    missing_sections: targeted/missing-sections
    rendered_review: targeted/rendered-review
    violations: targeted/violations
  reads:
    create: [spec_path, source_paths]
    review: [spec_path, path, source_paths]
    repair: [spec_path, path, source_paths]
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

**Turn 2.** In one message, Write every output to its `output_path` and Write the log to `outputs.log_path` verbatim. Compose each unit per its injected subroutine and the writer brief. For a `repair` unit, read the existing artifact at `path`, change only what `repair.items` flags, and write the result to `output_path`. When a repair item flags text inside an approved marker or an approved-copy exact-wording line on the page, leave that text byte-identical and add a `## Approved-text conflicts` section to the log naming the unit, the passage, the flagged item and the approval source. No verification re-read.

Read every `source_paths` entry whole when the unit carries it. These are the unit's voice sources, then its customer-words research file, then the business-record files the unit's facts live in, in order, and they are the only business-folder files you read. The record files are inputs to read, not facts already in hand: the spec carries no fact copies, so a fact you need that no record states is a prep defect, named under Open in the log. Never read or write the manifest, batch assignments, other business-folder files, IA, directives or library files unless a `work.items` field names them. Never use Bash. If a Write is blocked by a hook, stop and report `HALT` with the exact hook message. A unit whose `unit_type` has no injected subroutine is failed; log it and continue.

Log: write it to the handoff's `outputs.log_path` per the injected `## Log facts` section. Leave `local_plans` out: the injected unit and repair sections belong to write-content, not to write-batch subroutines.

Reply with exactly:

```
DONE | PARTIAL | FAILED
Log: [outputs.log_path]
Coverage: <complete | residue: <obligation>[; <obligation>]>
```

When the log has approved-text conflicts, end the reply with one `APPROVED_TEXT_CONFLICT <unit_id>` line per conflicting unit. Write nothing after the last of those lines: the log's `## Approved-text conflicts` section holds the explanation.

