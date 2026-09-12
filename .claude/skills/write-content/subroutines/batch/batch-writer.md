---
name: batch/batch-writer
parent_skill: write-content
version: "2.0.0"
description: |
  Writes the units named in the handoff, one page per unit, inside a single agent context.
  Part of bounded parallelization - parallel_max agents × N units instead of N agents.
  Executes unit subroutines INLINE (not via Agent spawn). Never touches the manifest.
inputs:
  required:
    - key: batch_id
      type: number
      description: "Batch number this handoff belongs to (1-based)"
    - key: manifest_path
      type: path
      description: "Path to manifest.yaml (orchestrator-owned; the writer does not read or write it)"
    - key: batch_assignments_path
      type: path
      description: "Path to _batch-assignments.yaml (orchestrator-owned; the writer does not read it)"
    - key: units
      type: array
      description: "Exact units to write: [{unit_id, unit_type, spec_path, output_path}]"
outputs:
  - key: artifact_files
    type: path
    description: "One page file per unit at units[].output_path"
  - key: log
    type: path
    description: "Execution log at handoff.outputs.log_path"
---

# Batch Writer

## Purpose

Writes every unit listed in `handoff.inputs.units`, sequentially, executing each unit's subroutine inline without spawning agents. The orchestrator spawns up to `parallel_max` batch-writers per round, each with `units_per_agent_per_round` units.

## Cost Contract

Cost is context size multiplied by turns. Both are bounded here.

1. **Fixed context is the handoff, the injected libraries sidecar, `kit/quickref.md` and `kit/contracts.md`.** Nothing else is read up front.
2. **Per unit, exactly two reads and one write:** the unit spec, the unit subroutine for its type (once per type, reuse for later units of the same type), then one Write of the page.
3. **One turn per page.** No verification reads, no re-reads of written pages, no status bookkeeping.
4. **Use the Read tool for every file, one file per call.** No `cat`, no multi-file `cat`, no `ls`, no `find`, no `grep -r`. Large Bash output is spilled to a file and pulls the whole thing into context.
5. **Never read or write `manifest.yaml` or `_batch-assignments.yaml`.** The orchestrator marks status from the files on disk after the round.
6. **Never read `/.spec/shared/business/`, the IA, meta-mapping, directives, other unit specs, `kit/templates.md` or anything under `libraries/`.** Everything a page needs is in its spec. The libraries the writer needs are already in the injected sidecar.

Where a unit subroutine says "update manifest" (its Step 2, Step 14, or failure mode), skip that step. Where it says to read `kit/contracts.md` or the humanizer files, use what is already in context.

## Input

**From handoff:**
- `units`: ordered list of `{unit_id, unit_type, spec_path, output_path}`
- `batch_id`, `manifest_path`, `batch_assignments_path`: identity only, not read

**Already in context at spawn:** the `.libraries.md` sidecar (principles, humanizer contract, reconciliation). Read it once if it is not present; never read `libraries/*.md` directly.

## Process

### Step 1: Load fixed context

Read `kit/quickref.md` and `kit/contracts.md` with the Read tool. Do nothing else before Step 2.

### Step 2: Write each unit

```
FOR unit IN handoff.inputs.units:
  spec = READ(unit.spec_path)                              // one Read
  IF subroutine for unit.unit_type not yet in context:
    READ(subroutines/units/{unit.unit_type}.md)            // one Read per type
  compose the page per that subroutine, skipping its manifest steps
  WRITE(unit.output_path, page)                            // one Write
  IF the spec is missing a required field:
    do not read anything else; record {unit_id, reason} for the log and CONTINUE
```

If the output file already exists, skip the unit and record it as skipped.

### Step 3: Write the log

Write `handoff.outputs.log_path`:

```markdown
# Batch [batch_id] Execution Log

## Summary
- Units assigned: N
- Written: N
- Skipped (file existed): N
- Failed: N
- Humanizer contract version: [from sidecar]

## Failed Units
| Unit ID | Reason |
|---------|--------|

## Written Units
- unit_id -> output_path
```

### Step 4: Return

```
DONE
Log: [handoff.outputs.log_path]
```

Nothing else in the return. The orchestrator reads the log and syncs the manifest with `_shared/scripts/sync-manifest.sh`.

## Error Handling

- A unit that cannot be written is recorded in the log and the batch continues.
- Abort the whole batch only if the sidecar, `kit/quickref.md`, `kit/contracts.md`, or the output directory is unavailable. Report `HALT` with the exact error.
- Never retry a unit with a different tool or a script. One Write per page.

## Validation

- [ ] Every unit in `units` has a page file or a logged failure
- [ ] No Read of manifest, batch assignments, business data, IA, directives, libraries or templates
- [ ] No Bash reads of files, no `ls`, `find`, `grep -r`, `cat`
- [ ] No Agent spawns
- [ ] Log written, return is `DONE` plus the log path

## Unit Type Routing

Map `unit_type` to subroutine:

| unit_type | Subroutine to Execute Inline | Scope |
|-----------|------------------------------|-------|
| `service-page` | `subroutines/units/service-page.md` | Local |
| `location-page` | `subroutines/units/location-page.md` | Local |
| `core-homepage` | `subroutines/units/core-homepage.md` | All |
| `core-about` | `subroutines/units/core-about.md` | All |
| `core-contact` | `subroutines/units/core-contact.md` | All |
| `legal-page` | `subroutines/units/legal-page.md` | All |
| `solution-page` | `subroutines/units/solution-page.md` | National |
| `industry-page` | `subroutines/units/industry-page.md` | National |
| `resource-page` | `subroutines/units/resource-page.md` | National |
| `case-study-page` | `subroutines/units/case-study-page.md` | National |
| `core-pricing` | `subroutines/units/core-pricing.md` | National |
| `product-page` | `subroutines/units/product-page.md` | E-commerce |
| `category-page` | `subroutines/units/category-page.md` | E-commerce |
| `buying-guide` | `subroutines/units/buying-guide.md` | E-commerce |
| `comparison-page` | `subroutines/units/comparison-page.md` | E-commerce |
| `commerce-functional` | `subroutines/units/commerce-functional.md` | E-commerce |

Unknown unit types: log as failed with reason "Unknown unit_type: [value]".
