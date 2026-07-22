---
name: batch/shape-extraction-batch
parent_skill: design-create-components
version: "1.0.0"
description: |
  Processes a batch of pages for content-shape-extraction within a single agent context.
  Part of bounded parallelization — parallel_max agents × N/5 pages instead of N agents.
  Executes content-shape-extraction logic INLINE (not via Agent spawn) for token efficiency.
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
    - key: content_path
      type: path
      description: "Root content deliverable directory"
  optional:
    - key: design_system_path
      type: path
      description: "Path to design system (passed through, not used directly)"
    - key: chosen_variant_path
      type: path
      description: "Path to variant HTML (passed through, not used directly)"
outputs:
  - key: shape_manifests
    type: array
    description: "Per-page shape manifest YAML files written to the working directory"
  - key: manifest
    type: path
    description: "Updated manifest.yaml with page statuses"
  - key: execution_log
    type: path
    description: "Batch summary with per-page results, written to outputs.log_path"
---

# Shape Extraction Batch

## Purpose

Processes an assigned batch of pages for content-shape-extraction sequentially, executing the extraction logic inline without spawning additional Agent workers. This is the core of bounded parallelization — instead of spawning N agents for N pages, the orchestrator spawns `parallel_max` (default 5) batch agents that each process ~N/5 pages.

## When to Use

- Orchestrator dispatches with `subroutines: ["batch/shape-extraction-batch"]`
- Part of bounded parallel execution (see `orchestrator/parallel.md`)
- Batch assignments exist at `batch_assignments_path`

---

## Batch Execution Contract

**This subroutine processes multiple pages sequentially within a single agent context.**

### Key Principles

1. **INLINE execution:** Execute content-shape-extraction logic directly (not via Agent tool)
2. **Continue on failure:** If a page fails, mark it failed and continue to next page
3. **Manifest sync:** Update manifest after each page completes
4. **No cross-page reads:** Each page is self-contained via its content file

### Allowed Operations

| Operation | Purpose |
|-----------|---------|
| Read _batch-assignments.yaml | Get list of pages for this batch |
| Read page content files | Content for shape extraction |
| Read manifest.yaml | Status tracking |
| Write shape manifest | One per page |
| Update manifest | After each page |

### Forbidden Operations

| Operation | Why Forbidden |
|-----------|---------------|
| Agent spawn for pages | Defeats purpose of bounded parallelization |
| Cross-batch coordination | Each batch is independent |

---

## Input

**Required (from handoff):**
- `batch_id`: Batch number to process (1-based, e.g., 3)
- `manifest_path`: Path to manifest.yaml
- `batch_assignments_path`: Path to _batch-assignments.yaml

**Shared (from handoff):**
- `content_path`: Root content deliverable directory
- `design_system_path`: Path to design system (passed through, not used directly)
- `chosen_variant_path`: Path to variant HTML (passed through, not used directly)

**Derived:**
- `page_paths`: List of page file paths from batch assignments

---

## Process

### Step 1: Load Batch Assignments

Read `batch_assignments_path` and find this batch:

```yaml
# Find batch entry
batch = batches.find(b => b.batch_id === inputs.batch_id)

# Extract page list
page_paths = batch.page_paths
page_count = batch.page_count
```

**Validation:**
- If batch not found: `HALT: Invalid batch_id`

**Note:** `_batch-assignments.yaml` is IMMUTABLE during execution. Do NOT write to it — manifest is the single source of truth for status tracking.

### Step 2: Process Each Page Sequentially

**CRITICAL: Execute content-shape-extraction logic INLINE, not via Agent spawn.**

```
FOR page_path IN page_paths:
  // Step 2.1: Check page status in manifest
  page = manifest.pages.find(p => p.unit_id === unit_id_from(page_path))
  IF page.status !== 'pending':
    LOG: "Skipping {page_path}: status is {page.status}"
    CONTINUE

  // Step 2.2: Update manifest (in_progress)
  UPDATE manifest: page.status = 'in_progress'

  // Step 2.3: Execute shape extraction INLINE
  TRY:
    // Follow prep/content-shape-extraction.md logic directly:
    // 1. Read the markdown file
    // 2. Parse YAML frontmatter for page metadata
    // 3. Extract body content
    // 4. Identify content shapes (semantic naming)
    // 5. Extract representative samples
    // 6. Write per-page shape manifest

    EXECUTE_INLINE: content-shape-extraction logic
      WITH: page_path, content_path

    // Step 2.4: Update manifest (complete)
    UPDATE manifest: page.status = 'complete'
    completed_count++

  CATCH error:
    // Step 2.5: Mark failed and CONTINUE (don't abort batch)
    UPDATE manifest: page.status = 'failed', reason = error.message
    failed_count++
    LOG: "Page {page_path} failed: {error.message}"
    CONTINUE

  // Step 2.6: Log progress
  LOG: "Batch {batch_id}: {completed_count + failed_count}/{page_count} processed"
```

### Step 3: Inline Shape Extraction

**What "execute inline" means:**

Instead of:
```javascript
// DON'T DO THIS — spawns new agent
ExternalAgentExample({
  subagent_type: "general-purpose",
  prompt: "Execute prep/content-shape-extraction for homepage..."
})
```

Do this:
```markdown
// DO THIS — execute within current context
1. Read page file at page_path
2. Follow prep/content-shape-extraction.md instructions directly:
   - Step 1: Read written page, parse frontmatter
   - Step 2: Identify content shapes (semantic naming — by purpose, not layout)
   - Step 3: Extract representative samples
   - Step 4: Write per-page shape manifest YAML
3. Continue to next page in batch
```

The batch agent reads the content-shape-extraction subroutine instructions and executes them directly for each assigned page.

### Step 4: Compute Batch Results

```yaml
batch_summary:
  batch_id: 3
  total_pages: 4
  completed: 3
  failed: 1
  skipped: 0
  failed_pages:
    - page: services-hvac
      reason: "Content file not found"
```

**Note:** Do NOT update `_batch-assignments.yaml` — it is immutable during execution.

### Step 5: Write Batch Summary to Log

Write detailed batch summary to `handoff.outputs.log_path`:

```markdown
# Shape Extraction Batch 3 Log

## Summary
- Batch: 3/5
- Pages processed: 4
- Completed: 3
- Failed: 1
- Skipped: 0

## Shape Extraction Results
| Page | Shapes Found | Types |
|------|-------------|-------|
| homepage | 5 | hero-banner, stat-callouts, feature-list, testimonial, cta-block |
| services-plumbing | 4 | heading-plus-prose, pricing-table, faq, cta-block |
| services-electrical | 3 | heading-plus-prose, credentials-list, cta-block |

## Failed Pages
| Page | Reason |
|------|--------|
| services-hvac | Content file not found |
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

### Page-Level Failures

**Do NOT abort the batch.** Mark the page failed and continue:

```
Page "services-hvac" failed:
  1. UPDATE manifest: status = 'failed', reason = "[error]"
  2. LOG: "Page services-hvac failed: [error]"
  3. INCREMENT failed_count
  4. CONTINUE to next page
```

### Batch-Level Failures

Only abort the entire batch for critical errors:
- Manifest file unreadable/corrupt
- Batch assignments file missing
- Output directory not writable

### Recovery Pattern

If a batch is interrupted mid-execution:
1. Re-run with same `batch_id`
2. Step 2.1 skips pages that are already `complete` or `failed` in manifest
3. Only `pending` pages are processed

---

## Output

- Per-page shape manifest YAML files in the working directory
- Updated manifest.yaml with page statuses
- Execution log at `handoff.outputs.log_path`

**Note:** `_batch-assignments.yaml` is NOT modified during execution — it is read-only.

## Validation

- [ ] All pending pages in batch attempted
- [ ] Each page has manifest status update
- [ ] Failed pages have reason recorded
- [ ] Per-page shape manifests written for all completed pages
- [ ] Shape types use semantic kebab-case identifiers (not limited to canonical table)
- [ ] No Agent spawns within batch execution
