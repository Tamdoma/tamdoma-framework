---
name: batch/composition-batch
parent_skill: design-create-compositions
version: "1.0.0"
description: |
  Processes a batch of pages for composition building within a single agent context.
  Part of bounded parallelization — parallel_max agents × N/5 pages instead of N agents.
  Executes composition logic INLINE (not via Agent spawn) for token efficiency.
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
      description: "Path to _batch-assignments.yaml with page-to-batch mapping"
    - key: component_library_path
      type: path
      description: "Path to component library (_component-library.html + _component-map.json)"
    - key: content_path
      type: path
      description: "Path to content deliverables"
    - key: design_system_path
      type: path
      description: "Path to design system tokens"
    - key: output_path
      type: path
      description: "Where to write composition JSONs"
  optional:
    - key: media_path
      type: path
      description: "Path to user-provided photos directory"
outputs:
  - key: composition_jsons
    type: array
    description: "Composition JSON files written for all completed pages in the batch"
  - key: execution_log
    type: path
    description: "Batch summary with per-page results, written to outputs.log_path"
---

# Composition Batch

## Purpose

Processes an assigned batch of pages for composition building sequentially, executing the build logic inline without spawning additional Agent workers. Instead of spawning N agents for N pages, the orchestrator spawns `parallel_max` (default 5) batch agents that each process ~N/5 pages.

## When to Use

- Orchestrator dispatches with `subroutine: batch/composition-batch`
- Part of bounded parallel execution (see `orchestrator/parallel.md`)
- Batch assignments exist at `batch_assignments_path`

---

## Batch Execution Contract

**This subroutine processes multiple pages sequentially within a single agent context.**

### Key Principles

1. **INLINE execution:** Execute composition logic directly (not via Agent tool)
2. **Continue on failure:** If a page fails, mark it failed and continue to next page
3. **Manifest sync:** Update manifest after each page completes
4. **No cross-page reads:** Each page is self-contained via its content file and component map

### Allowed Operations

| Operation | Purpose |
|-----------|---------|
| Read _batch-assignments.yaml | Get list of pages for this batch |
| Read page content files | Content for composition mapping |
| Read _component-map.json | Component library reference |
| Read manifest.yaml | Status tracking |
| Write composition JSON | One per page |
| Update manifest | After each page |

### Forbidden Operations

| Operation | Why Forbidden |
|-----------|---------------|
| Agent spawn for pages | Defeats purpose of bounded parallelization |
| Cross-batch coordination | Each batch is independent |

---

## Input

**Required (from handoff):**
- `batch_id`: Batch number to process (1-based)
- `manifest_path`: Path to manifest.yaml
- `batch_assignments_path`: Path to _batch-assignments.yaml

**Shared (from handoff):**
- `component_library_path`: Path to component library (_component-library.html + _component-map.json)
- `content_path`: Path to content deliverables
- `design_system_path`: Path to design system tokens
- `output_path`: Where to write composition JSONs

**Optional (from handoff):**
- `media_path`: Path to user-provided photos directory

---

## Process

### Step 1: Load Batch Assignments

Read `batch_assignments_path` and find this batch:

```yaml
batch = batches.find(b => b.batch_id === inputs.batch_id)
page_ids = batch.page_ids
page_count = batch.page_count
```

**Validation:**
- If batch not found: `HALT: Invalid batch_id`

**Note:** `_batch-assignments.yaml` is IMMUTABLE during execution. Do NOT write to it — manifest is the single source of truth for status tracking.

### Step 2: Load Shared Context

1. Read `_component-map.json` from `component_library_path`
2. Read design system tokens from `design_system_path`
3. Load kit/quickref.md and kit/contracts.md

### Step 3: Process Each Page Sequentially

Execute composition logic inline in this context. Do not spawn an Agent for it.

```
FOR page_id IN page_ids:
  // Step 3.1: Check page status in manifest
  page = manifest.pages.find(p => p.page_id === page_id)
  IF page.status !== 'pending':
    LOG: "Skipping {page_id}: status is {page.status}"
    CONTINUE

  // Step 3.2: Update manifest (in_progress)
  UPDATE manifest: page.status = 'in_progress'

  // Step 3.3: Execute composition INLINE
  TRY:
    // Determine page type from batch assignment
    IF page.pageType === 'CUSTOM':
      // Follow build/page-composition.md logic directly:
      // 1. Read the page content file
      // 2. Analyze content sections
      // 3. Match sections to components from _component-map.json
      // 4. Assign images, backgrounds, decorations
      // 5. Write composition JSON to output_path/custom/{page_id}.json
      EXECUTE_INLINE: build/page-composition logic
    ELSE IF page.pageType is a named template type:
      // Follow build/template-composition.md logic
      EXECUTE_INLINE: build/template-composition logic

    // Step 3.4: Update manifest (complete)
    UPDATE manifest: page.status = 'complete'
    completed_count++

  CATCH error:
    // Step 3.5: Mark failed and CONTINUE
    UPDATE manifest: page.status = 'failed', reason = error.message
    failed_count++
    LOG: "Page {page_id} failed: {error.message}"
    CONTINUE

  // Step 3.6: Log progress
  LOG: "Batch {batch_id}: {completed_count + failed_count}/{page_count} processed"
```

### Step 4: Compute Batch Results

```yaml
batch_summary:
  batch_id: 3
  total_pages: 4
  completed: 3
  failed: 1
  skipped: 0
  failed_pages:
    - page: pricing
      reason: "No matching components for section type"
```

### Step 5: Write Batch Summary to Log

Write to `handoff.outputs.log_path`:

```markdown
# Composition Batch 3 Log

## Summary
- Batch: 3/5
- Pages processed: 4
- Completed: 3
- Failed: 1

## Completed Pages
| Page | Type | Sections |
|------|------|----------|
| about | CUSTOM | 6 |
| services-plumbing | SERVICE | 4 |
| services-electrical | SERVICE | 4 |

## Failed Pages
| Page | Reason |
|------|--------|
| pricing | No matching components for section type |
```

### Step 6: Return Minimal Output

```
DONE
Log: [handoff.outputs.log_path]
```

---

## Error Handling

### Page-Level Failures

**Do NOT abort the batch.** Mark the page failed and continue.

### Batch-Level Failures

Only abort for: manifest unreadable, batch assignments missing, output directory not writable.

### Recovery Pattern

Re-run with same `batch_id` — Step 3.1 skips pages already `complete` or `failed`.

---

## Validation

- [ ] All pending pages in batch attempted
- [ ] Each page has manifest status update
- [ ] Failed pages have reason recorded
- [ ] Composition JSONs written for all completed pages
- [ ] All component references are valid IDs from _component-map.json
- [ ] No Agent spawns within batch execution
