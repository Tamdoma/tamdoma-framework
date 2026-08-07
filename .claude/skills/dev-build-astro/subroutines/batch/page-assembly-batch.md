---
name: batch/page-assembly-batch
parent_skill: dev-build-astro
version: "1.0.0"
handoff_output_mode: log-only
description: |
  Processes a batch of pages for Astro page assembly within a single agent context.
  Part of bounded parallelization — parallel_max agents × N/5 pages instead of N agents.
  Executes page assembly logic INLINE (not via Agent spawn) for token efficiency.
  PRECONDITION: All Astro components must exist before page assembly begins.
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
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Astro project root"
  optional:
    - key: composition_maps_path
      type: path
      description: "Path to composition maps"
    - key: writer_content_path
      type: path
      description: "Path to content deliverables"
    - key: component_library_path
      type: path
      description: "Path to component library"
outputs:
  - key: log_path
    type: path
    description: "Path to the batch summary log"
---

# Page Assembly Batch

## Purpose

Processes an assigned batch of pages for Astro page assembly sequentially, executing the assembly logic inline. Each page is assembled from existing Astro components, content data, and composition maps. This runs AFTER the sequential component-build phase completes.

**Precondition:** All Astro components must exist before this subroutine runs. The prep subroutine (`prep/compute-batch-assignments`) enforces this gate.

## When to Use

- Orchestrator dispatches with `subroutine: batch/page-assembly-batch`
- Part of bounded parallel execution (see `orchestrator/parallel.md`)
- All components from `phases/component-build` are complete
- Batch assignments exist at `batch_assignments_path`

---

## Batch Execution Contract

**This subroutine processes multiple pages sequentially within a single agent context.**

### Key Principles

1. **INLINE execution:** Execute page assembly logic directly (not via Agent tool)
2. **Continue on failure:** If a page fails, mark it failed and continue
3. **Manifest sync:** Update manifest after each page completes
4. **Components are read-only:** Never modify existing Astro components during page assembly

### Allowed Operations

| Operation | Purpose |
|-----------|---------|
| Read _batch-assignments.yaml | Get list of pages for this batch |
| Read composition maps | Section-to-component mapping per page |
| Read content data files | Page content (JSON/YAML) |
| Read existing Astro components | Import references |
| Read manifest.yaml | Status tracking |
| Write Astro page files | One per page route |
| Update manifest | After each page |

### Forbidden Operations

| Operation | Why Forbidden |
|-----------|---------------|
| Agent spawn for pages | Defeats purpose of bounded parallelization |
| Modify Astro components | Components are read-only during assembly |
| Cross-batch coordination | Each batch is independent |

---

## Input

**Required (from handoff):**
- `batch_id`: Batch number to process (1-based)
- `manifest_path`: Path to manifest.yaml
- `batch_assignments_path`: Path to _batch-assignments.yaml

**Shared (from handoff):**
- `output_path`: Astro project root
- `composition_maps_path`: Path to composition maps
- `writer_content_path`: Path to content deliverables
- `component_library_path`: Path to component library

---

## Process

### Step 1: Load Batch Assignments

Read `batch_assignments_path` and find this batch:

```yaml
batch = batches.find(b => b.batch_id === inputs.batch_id)
page_ids = batch.page_ids
page_count = batch.page_count
page_fidelity_sources = batch.page_fidelity_sources || {}
```

**Validation:**
- If batch not found: `HALT: Invalid batch_id`
- If `page_fidelity_sources` contains a key not listed in `page_ids`: `HALT: Invalid page_fidelity_sources page_id`

### Step 2: Load Shared Context

1. Read Astro project structure (layouts, components directory)
2. Read composition maps index
3. Read content manifest

### Step 3: Process Each Page Sequentially

**CRITICAL: Execute page assembly INLINE, not via Agent spawn.**

```
FOR page_id IN page_ids:
  // Step 3.1: Check page status in manifest
  IF page.status !== 'pending':
    CONTINUE

  // Step 3.2: Update manifest (in_progress)
  UPDATE manifest: page.status = 'in_progress'

  // Step 3.3: Execute page assembly INLINE
  TRY:
    page_fidelity_source = page_fidelity_sources[page_id]

    // Follow phases/page-assembly.md logic directly:
    // 1. Read composition map for this page
    // 2. Read content data file
    // 3. Map composition sections to Astro component imports
    // 4. Build Astro page file with layout, imports, and content props
    // 5. Write to src/pages/{route}.astro
    EXECUTE_INLINE: phases/page-assembly logic
      WITH: page_id, composition_map, content_data, components
      AND IF page_fidelity_source EXISTS:
        fidelity_sources = [page_fidelity_source]
        libraries.force_load includes "../_shared/libraries/html-artifact-fidelity.md"

    // Step 3.4: Update manifest (complete)
    UPDATE manifest: page.status = 'complete'
    completed_count++

  CATCH error:
    UPDATE manifest: page.status = 'failed', reason = error.message
    failed_count++
    LOG: "Page {page_id} failed: {error.message}"
    CONTINUE
```

### Step 4: Write Batch Summary to Log

### Step 5: Return Minimal Output

```
DONE
Log: [handoff.outputs.log_path]
```

---

## Error Handling

### Page-Level Failures

**Do NOT abort the batch.** Mark the page failed and continue.

### Recovery Pattern

Re-run with same `batch_id` — skips pages already `complete` or `failed`.

---

## Validation

- [ ] All pending pages in batch attempted
- [ ] Each page has manifest status update
- [ ] Astro page files written for all completed pages
- [ ] All component imports reference existing components
- [ ] No Agent spawns within batch execution
- [ ] Page-level `fidelity_sources` entries are passed into inline page assembly only for their matching `page_id`
- [ ] Pages without a `page_fidelity_sources` entry execute the original no-fidelity path
