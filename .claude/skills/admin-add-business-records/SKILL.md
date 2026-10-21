---
name: admin-add-business-records
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Creates missing business records under /.spec/shared/business/ from operator-supplied facts.
  Dispatchable in any phase where skill dispatch is admitted: not user phases, not under a
  checkpoint stop. Declared record files arrive via outputs.business_paths and writes are
  create-only.
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep
output-type: log
workspace: admin
context: fork
allowed-tools: [Read, Write, Glob, Grep]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: records
      type: array
      description: "Record items shaped { path, facts: [{ fact, source }], content? }; every path must match an outputs.business_paths entry"
  optional:
    - key: business_data_path
      type: path
      description: "Business data root (/.spec/shared/business/)"
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 10`

# admin-add-business-records

## Purpose

Create missing business records under `/.spec/shared/business/` from operator-supplied facts. The skill is dispatchable in any phase where skill dispatch is admitted, never during user phases and never under a checkpoint stop. Declared record files arrive via `outputs.business_paths`; every write is create-only.

## Procedure

### Step 0: Load Handoff (BLOCKING)

1. Read the handoff JSON from `$ARGUMENTS`. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`.
2. Validate `$schema` is `handoff-v1`. If the handoff is malformed or missing required fields: `HALT: INVALID_HANDOFF`.
3. Extract `handoff.inputs.records`, the optional `handoff.inputs.business_data_path` (default `/.spec/shared/business/`), and `handoff.outputs.log_path`.

### Step 1: Check Each Target

For each `records[]` item:

1. Its `path` must appear in `outputs.business_paths`; a path outside that set is outside the declared write window.
2. If the target file already exists, or the path sits under `from-client/`: `HALT: BUSINESS_RECORD_EXISTS: <path>` and stop. The write gate admits creation only, never overwrite.

### Step 2: Create Missing Records

For each item whose target is missing, create the file with `Write`:

- When the item supplies `content`, write it verbatim.
- Otherwise render the standard record layout: `# <title>` then a `## Facts` section listing each supplied fact as `- <fact> (source: <source>)`.
- Never invent facts beyond the supplied set. Every fact carries a `source` (operator, URL, or a prior deliverable path).
- Use `Write` only. `Write` creates parent directories; Bash writes bypass the business-write gate.

### Step 3: Emit Log

Write the execution log at `outputs.log_path` with frontmatter:

- `skill: admin-add-business-records`
- `result: DONE`
- `coverage: complete`
- `inventory:` listing every record path created

Return `DONE` with `Log: <path>`.

## Constraints

- `Write` only, never `Bash` and never `Edit`.
- Create-only: write a file only when it does not exist; existing files and `from-client/` targets halt.
- Facts are operator-supplied and each carries a `source`; never invent facts.
- Exact declared paths only: every `records[].path` equals an `outputs.business_paths` entry.
- `outputs.business_paths` entries are the full write set; nothing else under the business root is written.
