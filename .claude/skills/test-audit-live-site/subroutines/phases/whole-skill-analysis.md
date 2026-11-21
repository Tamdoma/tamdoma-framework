---
name: "phases/whole-skill-analysis"
parent_skill: test-audit-live-site
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Build evidence.json for the run, instruct the model to write fix-list.json
  with one or more source row ids per item, then run finalize-fix-list.ts to
  check the record and render fix-list.md.
inputs:
  required:
    - key: "run_dir"
      type: "path"
      description: "Run folder bound from the setup log's run folder: line."
outputs_written:
  - path: "[run_dir]/evidence.json"
    description: "Evidence rows build-evidence.ts writes for the run."
  - path: "[run_dir]/fix-list.json"
    description: "The analysis model's fix-list record."
  - path: "[run_dir]/fix-list.md"
    description: "The rendered fix list with the contracts' header lines."
---

# Subroutine: phases/whole-skill-analysis

## Purpose

Turn the pulled answers, saved pages and business records into evidence rows, then the model's fix list, checked and rendered.

## Inputs

- `handoff.inputs.run_dir`
- `handoff.outputs.log_path`
- `handoff.outputs.deliverable_dir` (equals `run_dir`)

## Steps

1. Run `bun .claude/skills/test-audit-live-site/scripts/build-evidence.ts --run <run_dir>`. On exit 1, halt with its `build-evidence: <CODE>: <detail>` stderr line.
2. Read `<run_dir>/evidence.json` and write `<run_dir>/fix-list.json` in the shape `{ items: [{ id, group, change, reason, sources }] }` under these rules:
   - Every item cites one or more `evidence.json` row ids in `sources`; an item with nothing to point at is not an item.
   - `group` is one of `pack`, `page`, `facts`. `pack` covers local-pack and listing rows, `page` covers saved-page, route and phrase rows, `facts` covers business-record rows and cross-checks.
   - For each item, use the cited rows and `<run_dir>/plan.json` to name the applicable office search points (`offices[].read_place`). If the evidence identifies no office, say so.
   - Name the surface to change only when a business-record row settles the fact (the record is the authority). Otherwise state the difference and ask the user.
   - Zero items is a valid outcome: write `{ "items": [] }`.
   - Before citing a missing phrase or field on a page, read that page row's `body_text_length`; a page whose saved body is too short is a fetch problem, not a missing-phrase finding.
   - `reason` names why the evidence supports the item; `change` says what to do. The wording is the model's; the record check judges neither wording nor item count.
3. Run `bun .claude/skills/test-audit-live-site/scripts/finalize-fix-list.ts --run <run_dir>`. On exit 1, halt with its `finalize-fix-list: <CODE>: <item id>: <detail>` stderr line, fix the named item, and rerun.
4. Write the evidence row count, item count and `fix-list.md` path into `handoff.outputs.log_path`.

## Outputs

- `<run_dir>/evidence.json`
- `<run_dir>/fix-list.json`
- `<run_dir>/fix-list.md` (header lines then items grouped pack, page, facts)
- `handoff.outputs.log_path`

## Halt Conditions

- `build-evidence.ts` exit 1 or 2: propagate its stderr line
- `finalize-fix-list.ts` exit 1: propagate its stderr line naming the refused item
