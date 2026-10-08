---
name: dev-extract-batch
description: Forked batch writer for dev-build-astro. Extracts page-local content for every unit named in a batch handoff, one data file per unit, with the parent's kit, libraries, and only the unit and repair subroutines the batch actually carries. Invoke with the handoff path as the argument.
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
  parent: dev-build-astro
  libraries:
    - libraries/content-separation-patterns.md
  units:
    page: phases/content-extraction
  repairs:
    missing_fields: targeted/missing-fields
  reads:
    create: [spec_path, context_paths]
    repair: [spec_path, path, context_paths]
---

# Dev Extract Batch (forked)

Handoff path: $ARGUMENTS

## Handoff

```json
```


!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-extract-batch "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-extract-batch "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-extract-batch "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-extract-batch "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-extract-batch "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-extract-batch "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-extract-batch "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-extract-batch "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-extract-batch "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-extract-batch "$ARGUMENTS" --page 10`


## Work

Everything you need is above. The injected context carries the parent's quickref, contracts, libraries, and one `## Subroutine:` section per distinct `unit_type` and `repair.kind` present in `work.items`. Do not read any file other than the paths named in `work.items`. Every request re-sends your whole context, so use exactly two turns:

**Turn 1.** Read every `work.items[].spec_path`, every `work.items[].path`, and every entry of `work.items[].context_paths` in one message (one Read call per path, all in parallel).

**Turn 2.** In one message, Write every output to its `output_path` and Write the log to `outputs.log_path` verbatim. Compose each unit per its injected subroutine and the libraries: parse each listed writer source separately keeping heading and unit boundaries, project the ordered groups into one component entry per consumer ID, and write structured entries (items, rows, cells, and captions as arrays and objects, never flattened into prose). For a `repair` unit, read the existing artifact at `path`, change only what `repair.items` flags, and write the result to `output_path`. Record each unit outcome in the `outputs.log_path` frontmatter `units[]` entry, not the body: `result: done` for a performed unit (corrections listed under `findings[]`), `result: failed` with `findings[]` naming the reason, and `result: not_run` for an unattempted unit. No verification re-read.

Extraction rules: keep a section H2 as the entry heading or a block even when an H3 follows directly; HTML anchor comments never enter entries; the hero entry is the section whose composition declares the hero role (consumer `hero`), never a positional guess; the page H1 feeds the hero `heading` only, never `subheadline`. Structure choice is yours; a form question you cannot resolve is a finding in the log frontmatter `findings[]`, never a halt.

Never read or write the manifest, batch assignments, business folder, IA, directives or library files. If a Write is blocked by a hook, stop and report `HALT` with the exact hook message. A unit whose `unit_type` has no injected subroutine is failed; log it and continue.

Log: write it to the handoff's `outputs.log_path` per the injected `## Log facts` section.

Reply with exactly:

```
DONE
Log: [outputs.log_path]
```
