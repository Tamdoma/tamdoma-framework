---
name: batch/variant-batch
parent_skill: design-create-mockup
version: "1.0.0"
description: |
  Processes a batch of mockup variants within a single agent context.
  Part of bounded parallelization — parallel_max agents × N/5 variants instead of N agents.
  Executes variant building logic INLINE (not via Agent spawn) for token efficiency.
inputs:
  required:
    - key: batch_id
      type: number
      description: "Batch number to process (1-based)"
    - key: manifest_path
      type: path
      description: "Path to manifest.yaml for status tracking"
    - key: batch_assignments_path
      type: path
      description: "Path to _batch-assignments.yaml with variant-to-batch mapping"
    - key: content_path
      type: path
      description: "Path to content deliverables"
    - key: design_system_path
      type: path
      description: "Path to design system with tokens.yaml"
    - key: output_path
      type: path
      description: "Where to write variant HTML files"
  optional:
    - key: ia_path
      type: path
      description: "Path to IA (for navigation structure)"
    - key: brand_assets_path
      type: path
      description: "Path to logo/images"
    - key: media_path
      type: path
      description: "Path to user-provided photos directory"
outputs:
  - key: variant_html_files
    type: array
    description: "One HTML file per completed variant in batch, written to output_path"
  - key: execution_log
    type: path
    description: "Batch summary with per-variant results, written to outputs.log_path"
---

# Variant Batch

## Purpose

Processes an assigned batch of mockup variants sequentially, executing the variant build logic inline without spawning additional Agent workers. Each variant is an independent HTML file with its own aesthetic direction — no cross-variant dependencies during build.

## When to Use

- Orchestrator dispatches with `subroutines: ["batch/variant-batch"]`
- Part of bounded parallel execution (see `orchestrator/parallel.md`)
- Batch assignments exist at `batch_assignments_path`

---

## Batch Execution Contract

**This subroutine processes multiple variants sequentially within a single agent context.**

### Key Principles

1. **INLINE execution:** Execute variant building logic directly (not via Agent tool)
2. **Continue on failure:** If a variant fails, mark it failed and continue
3. **Manifest sync:** Update manifest after each variant completes
4. **No cross-variant reads:** Each variant is self-contained via its DNA dimensions and assigned style

### Allowed Operations

| Operation | Purpose |
|-----------|---------|
| Read _batch-assignments.yaml | Get list of variants for this batch |
| Read variant assignments | DNA dimensions and style for each variant |
| Read content files | Content for variant building |
| Read design system | Tokens and brand assets |
| Read manifest.yaml | Status tracking |
| Write variant HTML | One per variant |
| Update manifest | After each variant |

### Forbidden Operations

| Operation | Why Forbidden |
|-----------|---------------|
| Agent spawn for variants | Defeats purpose of bounded parallelization |
| Cross-batch coordination | Each batch is independent |

---

## Input

**Required (from handoff):**
- `batch_id`: Batch number to process (1-based)
- `manifest_path`: Path to manifest.yaml
- `batch_assignments_path`: Path to _batch-assignments.yaml

**Shared (from handoff):**
- `content_path`: Path to content deliverables
- `design_system_path`: Path to design system with tokens.yaml
- `output_path`: Where to write variant HTML files

**Optional (from handoff):**
- `ia_path`: Path to IA (for navigation structure)
- `brand_assets_path`: Path to logo/images
- `media_path`: Path to user-provided photos directory

---

## Process

### Step 1: Load Batch Assignments

Read `batch_assignments_path` and find this batch:

```yaml
batch = batches.find(b => b.batch_id === inputs.batch_id)
variant_ids = batch.variant_ids
variant_count = batch.variant_count
```

**Validation:**
- If batch not found: `HALT: Invalid batch_id`

**Note:** `_batch-assignments.yaml` is IMMUTABLE during execution.

### Step 2: Load Shared Context

1. Read design system tokens
2. Read content for the target page(s)
3. Load brand assets if available

### Step 3: Process Each Variant Sequentially

Execute variant building logic inline in this context. Do not spawn an Agent for it.

```
FOR variant_id IN variant_ids:
  // Step 3.1: Check variant status in manifest
  variant = manifest.variants.find(v => v.variant_id === variant_id)
  IF variant.status !== 'pending':
    LOG: "Skipping {variant_id}: status is {variant.status}"
    CONTINUE

  // Step 3.2: Update manifest (in_progress)
  UPDATE manifest: variant.status = 'in_progress'

  // Step 3.3: Execute variant building INLINE
  TRY:
    // Get variant assignment (DNA dimensions, style)
    assignment = batch.assignments.find(a => a.variant_id === variant_id)

    // Follow build/variant-builder.md logic directly:
    // 1. Apply DNA dimensions (typography scale, color approach, layout density, etc.)
    // 2. Build responsive HTML with Tailwind classes
    // 3. Apply tiered animation strategy
    // 4. Write variant HTML to output_path/variant-{N}.html
    EXECUTE_INLINE: build/variant-builder logic
      WITH: assignment.dna_dimensions, assignment.style, content, design_system

    // Step 3.4: Update manifest (complete)
    UPDATE manifest: variant.status = 'complete'
    completed_count++

  CATCH error:
    // Step 3.5: Mark failed and CONTINUE
    UPDATE manifest: variant.status = 'failed', reason = error.message
    failed_count++
    LOG: "Variant {variant_id} failed: {error.message}"
    CONTINUE

  // Step 3.6: Log progress
  LOG: "Batch {batch_id}: {completed_count + failed_count}/{variant_count} processed"
```

### Step 4: Write Batch Summary to Log

Write to `handoff.outputs.log_path`.

### Step 5: Return Minimal Output

```
DONE
Log: [handoff.outputs.log_path]
```

---

## Error Handling

### Variant-Level Failures

**Do NOT abort the batch.** Mark the variant failed and continue.

### Recovery Pattern

Re-run with same `batch_id` — skips variants already `complete` or `failed`.

---

## Validation

- [ ] All pending variants in batch attempted
- [ ] Each variant has manifest status update
- [ ] Failed variants have reason recorded
- [ ] Variant HTML files written for all completed variants
- [ ] No Agent spawns within batch execution
