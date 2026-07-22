---
name: batch/batch-writer
parent_skill: write-content
version: "1.0.0"
description: |
  Processes a batch of units sequentially within single agent context.
  Part of bounded parallelization - parallel_max agents × N units instead of N agents.
  Executes unit subroutines INLINE (not via Agent spawn) for token efficiency.
inputs:
  required:
    - key: batch_id
      type: number
      description: "Batch number to process (1-based)"
    - key: manifest_path
      type: path
      description: "Path to manifest.yaml"
    - key: batch_assignments_path
      type: path
      description: "Path to _batch-assignments.yaml"
outputs:
  - key: artifact_files
    type: path
    description: "Written artifact files for each completed unit"
  - key: manifest
    type: path
    description: "Updated manifest.yaml with unit statuses"
  - key: log
    type: path
    description: "Execution log at handoff.outputs.log_path"
---

# Batch Writer

## Purpose

Processes an assigned batch of units sequentially, executing each unit's subroutine inline without spawning additional Agent workers. This is the core of bounded parallelization - instead of spawning N agents for N units, the orchestrator spawns `parallel_max` (default 5) batch-writer agents that each process ~N/5 units.

**Token savings:** ~90% reduction in spawn overhead (5 spawns vs N spawns).

## When to Use

- Orchestrator dispatches with `subroutine: batch/batch-writer`
- Part of bounded parallel execution (see `orchestrator/parallel.md`)
- Batch assignments exist at `batch_assignments_path`

---

## Batch Execution Contract

**This subroutine processes multiple units sequentially within a single agent context.**

### Key Principles

1. **INLINE execution:** Execute unit subroutines directly (not via Agent tool)
2. **Continue on failure:** If a unit fails, mark it failed and continue to next unit
3. **Manifest sync:** Update manifest after each unit completes
4. **No cross-unit reads:** Each unit is self-contained via its unit spec
5. **Paragraph validation included:** Each unit subroutine includes a Paragraph Validation Pass step before metadata output. This runs automatically during inline execution — the batch writer does not need a separate validation step.

### Allowed Operations

| Operation | Purpose |
|-----------|---------|
| Read _batch-assignments.yaml | Get list of units for this batch |
| Read unit spec YAML | All data for current unit |
| Read manifest.yaml | Status tracking |
| Write artifact | One per unit |
| Update manifest | After each unit |

### Forbidden Operations

| Operation | Why Forbidden |
|-----------|---------------|
| Agent spawn for units | Defeats purpose of bounded parallelization |
| Read shared files (IA, meta-mapping) | Data should be in unit specs |
| Cross-batch coordination | Each batch is independent |

---

## Input

**Required (from handoff):**
- `batch_id`: Batch number to process (1-based, e.g., 3)
- `manifest_path`: Path to manifest.yaml
- `batch_assignments_path`: Path to _batch-assignments.yaml

**Derived:**
- `unit_ids`: List of unit IDs from batch assignments
- `unit_spec_base_path`: Base path for unit specs (from manifest)

**From Kit (pre-loaded):**
- `kit/quickref.md`: SEO principles summary
- `kit/contracts.md`: Parallel Unit Contract rules

---

## Process

### Step 1: Load Batch Assignments

Read `batch_assignments_path` and find this batch:

```yaml
# Find batch entry
batch = batches.find(b => b.batch_id === inputs.batch_id)

# Extract unit list
unit_ids = batch.unit_ids
unit_count = batch.unit_count
```

**Validation:**
- If batch not found: `HALT: Invalid batch_id`

**Note:** `_batch-assignments.yaml` is IMMUTABLE during execution. Do NOT write to it - manifest is the single source of truth for status tracking.

### Step 2: Process Each Unit Sequentially

**CRITICAL: Execute unit subroutines INLINE, not via Agent spawn.**

```
FOR unit_id IN unit_ids:
  // Step 2.1: Check unit status in manifest
  unit = manifest.units.find(u => u.unit_id === unit_id)
  IF unit.status !== 'pending':
    LOG: "Skipping {unit_id}: status is {unit.status}"
    CONTINUE

  // Step 2.2: Load unit spec
  unit_spec = READ("{spec_base_path}/{unit_id}.yaml")

  // Step 2.3: Update manifest (in_progress)
  UPDATE manifest: unit.status = 'in_progress'

  // Step 2.4: Execute unit subroutine INLINE
  TRY:
    EXECUTE_INLINE: subroutines/units/{unit_spec.unit_type}.md
      WITH: unit_spec, output_path, manifest_path

    // Step 2.5: Update manifest (complete)
    UPDATE manifest: unit.status = 'complete'
    completed_count++

  CATCH error:
    // Step 2.6: Mark failed and CONTINUE (don't abort batch)
    UPDATE manifest: unit.status = 'failed', reason = error.message
    failed_count++
    LOG: "Unit {unit_id} failed: {error.message}"
    CONTINUE  // Process next unit

  // Step 2.7: Log progress
  LOG: "Batch {batch_id}: {completed_count + failed_count}/{unit_count} processed"
```

### Step 3: Inline Unit Execution

**What "execute inline" means:**

Do not call the Agent tool or spawn another agent for each unit. That defeats bounded parallelization and violates the leaf-executor contract.

Do this:
```markdown
// DO THIS - execute within current context
1. Read unit spec for "homepage"
2. Follow units/service-page.md instructions directly:
   - Step 1: Validate unit spec fields
   - Step 2: Update manifest (in_progress)
   - Step 3: Apply kit context
   - Step 4-9: Write content sections
   - Step 9a: Paragraph Validation Pass
   - Step 9b: Output Metadata Delimiter
   - Step 10: Generate SEO evidence
   - Step 11: Add Handoff Notes
   - Step 12: Validate Output
   - Step 13: Write output file
   - Step 14: Update manifest (complete)
3. Continue to next unit in batch
```

The batch-writer agent reads the unit subroutine instructions and executes them directly, without spawning a child agent.

### Step 4: Compute Batch Results

```yaml
batch_summary:
  batch_id: 3
  total_units: 10
  completed: 8
  failed: 2
  skipped: 0  # Already processed by previous attempt
  humanizer_contract_version: "2.5.1"
  failed_units:
    - unit_id: services-hvac
      reason: "Missing inputs.seo.title"
    - unit_id: locations-westside
      reason: "Write failed: disk full"
```

**Note:** Do NOT update `_batch-assignments.yaml` - it is immutable during execution. Batch status is determined by aggregating unit statuses in the manifest.

### Step 5: Write Batch Summary to Log

Write detailed batch summary to `handoff.outputs.log_path`:

```markdown
# Batch 3 Execution Log

## Summary
- Batch: 3/5
- Units processed: 10
- Completed: 8
- Failed: 2
- Skipped: 0
- Humanizer contract version: 2.5.1

## Failed Units
| Unit ID | Reason |
|---------|--------|
| services-hvac | Missing inputs.seo.title |
| locations-westside | Write failed: disk full |

## Completed Units
- homepage
- about
- services-plumbing
- ...
```

### Step 6: Return Minimal Output

**CRITICAL: Return ONLY this format (per SKILL.md contract):**

```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include batch details in the return. Orchestrator reads the log file for details.

---

## Error Handling

### Unit-Level Failures

**Do NOT abort the batch.** Mark the unit failed and continue:

```
Unit "services-hvac" failed:
  1. UPDATE manifest: status = 'failed', reason = "[error]"
  2. LOG: "Unit services-hvac failed: [error]"
  3. INCREMENT failed_count
  4. CONTINUE to next unit
```

### Batch-Level Failures

Only abort the entire batch for critical errors:
- Manifest file unreadable/corrupt
- Batch assignments file missing
- Output directory not writable
- Kit files missing

### Recovery Pattern

If a batch is interrupted mid-execution:
1. Re-run with same `batch_id`
2. Step 2.1 skips units that are already `complete` or `failed` in manifest
3. Only `pending` units are processed

---

## Output

- Artifact files for each completed unit
- Updated manifest.yaml with unit statuses
- Execution log at `handoff.outputs.log_path`

**Note:** `_batch-assignments.yaml` is NOT modified during execution - it is read-only.

## Validation

- [ ] All pending units in batch attempted
- [ ] Each unit has manifest status update
- [ ] Failed units have reason recorded
- [ ] Batch status reflects actual results
- [ ] Batch summary records humanizer-contract version observed
- [ ] No Agent spawns within batch execution

## Notes

- Single agent processes entire batch
- Token budget: ~45K per batch (including all unit writes)
- Recovery: re-running same batch_id skips completed units
- Orchestrator spawns `parallel_max` (default 5) batch-writers in parallel for full coverage
- Round-based execution: when units exceed 75 (5×15), orchestrator runs multiple rounds
  - Round 1: processes first 75 units across 5 batches
  - Round 2: processes next 75 units (or remaining)
  - Batch-writer is unaware of rounds - it just processes its assigned units

---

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

Unknown unit types: Mark as failed with reason "Unknown unit_type: [value]"
