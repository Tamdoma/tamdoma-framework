---
name: admin-amend-business-records
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Amends existing business records under /.spec/shared/business/ from an
  operator decision. Dispatchable in any phase where skill dispatch is
  admitted: not user phases, not under a checkpoint stop. Declared record
  files arrive via outputs.business_paths and writes are Edit-only to
  existing files. Each amends[] item carries the change and the operator's
  decision quoted verbatim with its date. Dispatch while no other dispatch
  is live.
model: claude-opus-5-5
effort: medium
tools: Read, Edit, Glob, Grep, Bash
output-type: log
workspace: admin
context: fork
allowed-tools: [Read, Edit, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: amends
      type: array
      description: "Amend items shaped { path, change, decision: { words, date } }; words is the operator's decision quoted verbatim, every path must match an outputs.business_paths entry"
  optional:
    - key: business_data_path
      type: path
      description: "Business data root (/.spec/shared/business/) searched for other records still stating the old fact"
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-amend-business-records "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-amend-business-records "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-amend-business-records "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-amend-business-records "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-amend-business-records "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-amend-business-records "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-amend-business-records "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-amend-business-records "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-amend-business-records "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-amend-business-records "$ARGUMENTS" --page 10`

# admin-amend-business-records

## Purpose

Amend existing business records under `/.spec/shared/business/` from an operator decision. The skill is dispatchable in any phase where skill dispatch is admitted, never during user phases and never under a checkpoint stop. Declared record files arrive via `outputs.business_paths`; every change is an `Edit` to a file that already exists. The dispatch runs with no other dispatch live, because a live writer batch's read window would block this worker's reads.

## Procedure

### Step 0: Load Handoff (BLOCKING)

1. Read the handoff JSON from `$ARGUMENTS`. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`.
2. Validate `$schema` is `handoff-v1`. If the handoff is malformed or missing required fields: `HALT: INVALID_HANDOFF`.
3. Extract `handoff.inputs.amends`, the optional `handoff.inputs.business_data_path` (default `/.spec/shared/business/`), and `handoff.outputs.log_path`.

### Step 1: Check Each Target

For each `amends[]` item:

1. Its `path` must appear in `outputs.business_paths`; a path outside that set is outside the declared write window and is never edited in this run.
2. The target file must already exist and sit outside `from-client/`; a missing file or a `from-client/` target is refused by the write gate.
3. `decision.words` is the operator's decision quoted verbatim; `decision.date` is its date. Do not paraphrase or extend either.

### Step 2: Amend the Records

For each item, change only that file, with `Edit` only — never `Write`, never `Bash` (Bash writes bypass the business-write gate). One change can touch several lines; make the edits the `change` field and the quoted decision require and nothing else. Keep every other value in the record untouched.

### Step 3: Search for the Old Fact

Search for the fact the decision removed or changed, at minimum:

- the business folder under `business_data_path` (every record, not only the amended ones),
- the unit specs,
- `meta-mapping.md`,
- the writer pages.

Record in the log every other record still stating the old fact and every unit whose page or spec states it, each with its reason — why that file or unit still carries the fact (for example "a second office record the handoff did not declare" or "the unit spec copied the fact into its services list"). A path not declared in `outputs.business_paths` is never edited by the run; the orchestrator uses this list for the follow-up amend or a selected-page rewrite.

### Step 4: Emit Log

Write the execution log at `outputs.log_path` with frontmatter:

- `skill: admin-amend-business-records`
- `result: DONE`
- `coverage: complete`
- `amended:` listing every record path edited
- `still_stating:` listing every other record and unit still stating the old fact, each with its reason

Return `DONE` with `Log: <path>`.

## Constraints

- Records are changed with `Edit` only, never `Write` and never `Bash`. Bash writes bypass the business-write gate.
- Amend-only: edit a file only when it already exists; `from-client/` targets are refused.
- Facts change only through `amends[]`; `decision.words` is the operator's decision quoted verbatim.
- Exact declared paths only: every `amends[].path` equals an `outputs.business_paths` entry.
- `outputs.business_paths` entries are the full write set; nothing else under the business root is written.
- The run searches for the old fact but never edits a file the handoff did not declare.
