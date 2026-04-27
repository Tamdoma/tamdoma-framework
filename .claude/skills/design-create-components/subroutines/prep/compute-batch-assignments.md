---
name: prep/compute-batch-assignments
parent_skill: design-create-components
version: "1.0.0"
description: |
  Partitions pages into batches for bounded parallel content-shape-extraction.
  Writes _batch-assignments.yaml and initial manifest.yaml before batch subroutines run.
inputs:
  required:
    - key: pages
      type: array
      description: "Page types to process (strings, e.g., ['homepage', 'about', 'service']) — used as coverage scope"
    - key: content_path
      type: path
      description: "Root content deliverable directory (contains manifest.yaml and page files)"
    - key: output_path
      type: path
      description: "Component output directory (where batch manifest lives)"
outputs:
  - key: batch_assignments
    type: path
    description: "_batch-assignments.yaml — immutable batch assignments at output_path"
  - key: manifest
    type: path
    description: "manifest.yaml — initial manifest with all page statuses set to pending"
---

# Compute Batch Assignments

## Purpose

Distribute pages across batches for bounded parallel execution of content-shape-extraction. Instead of spawning N agents for N pages, the orchestrator spawns `parallel_max` batch agents that each process ~N/parallel_max pages.

## When to Use

- Orchestrator dispatches with `subroutines: ["prep/compute-batch-assignments"]`
- Runs BEFORE `batch/shape-extraction-batch` — batch subroutines require `_batch-assignments.yaml` to exist

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `pages` | array | Yes | Page types to process (strings, e.g., `["homepage", "about", "service"]`) — used as coverage scope |
| `content_path` | string | Yes | Root content deliverable directory (contains `manifest.yaml` and page files) |
| `output_path` | string | Yes | Component output directory (where batch manifest lives) |

**From parent SKILL.md:**
- `parallel_max`: 5 (max concurrent agents)
- `unit_execution.batching.units_per_agent_per_round`: 5 (pages per agent per round)

## Process

### Step 1: Read Configuration

From parent SKILL.md frontmatter:
```yaml
parallel_max: 5
batching:
  units_per_agent_per_round: 5
```

### Step 2: Discover Written Page Files

Read `content_path/manifest.yaml` to discover all written page files. The manifest is the authoritative source for page file paths — do NOT construct paths from the `pages` input array.

The content manifest uses `write-content` schema (see `write-content/kit/contracts.md`):
```python
content_manifest = read_yaml(content_path + "/manifest.yaml")
# Schema: each unit has unit_id (slug), unit_type, path (relative), status
written_pages = [u for u in content_manifest.units if u.status == "complete"]
```

Normalize the `pages` coverage scope to manifest `unit_type` vocabulary before filtering:

```python
def normalize_scope(value):
    v = str(value).strip().lower()
    aliases = {
        "home": "core-homepage",
        "homepage": "core-homepage",
        "about": "core-about",
        "contact": "core-contact",
        "legal": "legal-page",
        "service": "service-page",
        "location": "location-page",
        "solution": "solution-page",
        "industry": "industry-page",
        "resource": "resource-page",
        "case-study": "case-study-page",
        "pricing": "core-pricing",
        "product": "product-page",
        "category": "category-page",
        "buying-guide": "buying-guide",
        "comparison": "comparison-page",
        "commerce-functional": "commerce-functional"
    }
    if v in aliases:
        return aliases[v]
    if v.startswith("core-") or v.endswith("-page"):
        return v
    return f"{v}-page"

requested_types = {normalize_scope(p) for p in pages}
scoped_pages = [u for u in written_pages if normalize_scope(u.unit_type) in requested_types]
```

If `scoped_pages` is empty but `written_pages` is non-empty, warn and fall back to all completed written pages so batching still proceeds safely:

```python
if len(scoped_pages) == 0 and len(written_pages) > 0:
    warn("No unit_type matched requested pages scope; falling back to all completed written pages",
         requested_types=requested_types,
         available_types=sorted({u.unit_type for u in written_pages}))
    scoped_pages = written_pages
```

### Step 3: Compute Batch Distribution

```python
total_pages = len(scoped_pages)
parallel_max = skill.parallel_max  # 5

# Fail fast when there are no completed pages to process
if total_pages == 0:
    HALT: NO_COMPLETED_PAGES_FOR_BATCHING
    DETAILS:
      requested_pages: pages
      requested_types: requested_types
      available_types: sorted({u.unit_type for u in content_manifest.units})

# Actual batch count (no more batches than pages)
total_batches = min(total_pages, parallel_max)

# Pages per batch (approximately equal distribution)
pages_per_batch = ceil(total_pages / total_batches)

# Round computation
pages_per_round = parallel_max * units_per_agent_per_round  # 25
total_rounds = ceil(total_pages / pages_per_round)
```

### Step 4: Assign Pages to Batches (Round-Robin)

```python
batches = [[] for _ in range(total_batches)]

for index, unit in enumerate(scoped_pages):
    batch_id = (index % total_batches) + 1  # 1-based
    # Resolve absolute page path from content manifest's relative path
    page_path = content_path + "/" + unit.path
    batches[batch_id - 1].append({
        "unit_id": unit.unit_id,       # from content manifest (slug)
        "path": page_path              # resolved from content_path + unit.path
    })
```

### Step 5: Write `_batch-assignments.yaml`

Write to `[output_path]/_batch-assignments.yaml`:

**Note:** This file is IMMUTABLE after creation. Do NOT include status fields — status is tracked in manifest.

```yaml
config:
  parallel_max: 5
  units_per_agent_per_round: 5
  total_pages: 20
  total_batches: 5
  total_rounds: 1

batches:
  - batch_id: 1
    page_paths:
      - /.spec/workspaces/[workspace]/deliverables/writing/pages/project/homepage.md
      - /.spec/workspaces/[workspace]/deliverables/writing/pages/project/services-plumbing.md
      # ... every 5th page (paths resolved from content manifest)
    page_count: 4

  - batch_id: 2
    page_paths:
      - /.spec/workspaces/[workspace]/deliverables/writing/pages/project/about.md
      - /.spec/workspaces/[workspace]/deliverables/writing/pages/project/services-electrical.md
    page_count: 4

  # ... batches 3-5

rounds:
  - round_number: 1
    batch_ids: [1, 2, 3, 4, 5]
    pages_in_round: 20
```

### Step 6: Write Initial `manifest.yaml`

Write to `[output_path]/manifest.yaml`:

```yaml
skill: design-create-components
phase: prep
status: in_progress
batching:
  parallel_max: 5
  total_batches: 5

pages:
  - unit_id: homepage
    unit_type: core-homepage
    batch_id: 1
    status: pending
  - unit_id: about
    unit_type: core-about
    batch_id: 2
    status: pending
  # ... all pages (unit_id and unit_type from content manifest)
```

### Step 7: Return Summary

```
BATCH ASSIGNMENTS
=================
Total batches: 5
Pages per batch: ~4
Batch assignments: [output_path]/_batch-assignments.yaml
Manifest: [output_path]/manifest.yaml
```

## Output

- `[output_path]/_batch-assignments.yaml` — immutable batch assignments
- `[output_path]/manifest.yaml` — initial manifest with page statuses

## Validation

- [ ] `pages` scope values are normalized to write-content `unit_type` vocabulary before filtering
- [ ] If normalized filtering yields zero matches but completed pages exist, fallback to all completed pages with warning
- [ ] Every selected page appears in exactly one batch
- [ ] Page paths in `_batch-assignments.yaml` resolved from content manifest `path` field (not constructed from `pages` strings)
- [ ] Field names match write-content manifest schema: `unit_id` (not `slug`), `unit_type` (not `page_type`), `path` (not `file_path`)
- [ ] `_batch-assignments.yaml` written with all batches
- [ ] `manifest.yaml` written with all pages at `pending` status
- [ ] If no completed pages exist after scope resolution: HALT with actionable diagnostics (`NO_COMPLETED_PAGES_FOR_BATCHING`)
- [ ] `total_batches <= parallel_max`
- [ ] All page paths resolve to existing content files
