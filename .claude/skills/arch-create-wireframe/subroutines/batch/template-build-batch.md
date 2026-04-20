---
name: batch/template-build-batch
parent_skill: arch-create-wireframe
version: "1.0.0"
description: |
  Batch writer for per-template wireframe building. Processes section
  definition and pattern referencing for a batch of template types.
  Deterministic template-local work only — no external research.
inputs:
  required:
    - key: batch_id
      type: number
      description: "Batch identifier"
    - key: manifest_path
      type: path
      description: "Status tracking manifest"
    - key: batch_assignments_path
      type: path
      description: "Immutable batch assignments"
    - key: output_path
      type: path
      description: "Wireframe deliverables directory"
    - key: section_research_path
      type: path
      description: "Path to _section-research.yaml"
    - key: ia_sections
      type: object
      description: "Sections per template type from IA"
outputs:
  - key: wireframe_files
    type: path
    description: "Per-template wireframe files written to output_path"
  - key: manifest
    type: path
    description: "Updated manifest with template type statuses"
  - key: log
    type: path
    description: "Batch summary log at handoff.outputs.log_path"
---

# Template Build Batch Writer

## Purpose

Processes definition and pattern-referencing steps for a batch of template types. Each template type receives its slice of `_section-research.yaml` as read-only input. This is deterministic template-local work only.

**Contract:** See `/.claude/skills/_shared/subroutines/batch/batch-writer-base.md`

## Batch Execution Contract

1. **INLINE** — Execute each template type's definition + patterns in current context.
2. **Continue-on-failure** — Mark failed types in manifest, continue.
3. **Manifest sync** — Update after each template type.

## Scope Restriction

**Template-local deterministic work only.**

| Operation | Allowed? | Reason |
|-----------|----------|--------|
| Read `_section-research.yaml` | Yes | Read-only shared context |
| Read section patterns library | Yes | Read-only reference |
| Write per-template wireframe file | Yes | Template-local output |
| Execute `definition/section-skeleton` | Yes | Template-local |
| Execute `patterns/section-referencing` | Yes | Template-local |
| Execute `research/page-section-intelligence` | **NO** | External fan-out — prep only |
| Write `_section-research.yaml` | **NO** | Shared artifact — immutable |
| Write `_wireframe-notes.md` | **NO** | Shared artifact — finalize only |
| Use WebSearch or browser automation | **NO** | External research — prep only |
| Spawn Task for individual types | **NO** | Inline execution only |

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `batch_id` | number | Yes | Batch identifier |
| `manifest_path` | path | Yes | Status tracking manifest |
| `batch_assignments_path` | path | Yes | Immutable batch assignments |
| `output_path` | path | Yes | Wireframe deliverables directory |
| `section_research_path` | path | Yes | Path to `_section-research.yaml` |
| `ia_sections` | object | Yes | Sections per template type from IA |

## Process

### Step 1: Load Batch Assignments

Read batch for `batch_id`, extract `template_types`.

### Step 2: Load Shared Context (Once)

- Read `_section-research.yaml` (read-only)
- Read section patterns library (read-only)

### Step 3: Process Each Template Type

```
FOR each template_type in this batch:
  1. Read manifest — skip if not "pending"
  2. Set status → "in_progress"
  3. EXECUTE INLINE:
     a. Extract this template's research slice from _section-research.yaml
     b. Run definition/section-skeleton:
        - Define section contracts with Required/Optional elements
        - Apply research tiers (must-have, recommended, opportunity, anti-pattern)
     c. Run patterns/section-referencing:
        - Match sections to library patterns
        - Document pattern choices and deviations
     d. Write per-template wireframe file to output_path
  4. Set status → "complete"
  5. CATCH: set "failed" + continue
```

### Step 4: Write Batch Summary Log

### Step 5: Return

```
DONE
Log: [handoff.outputs.log_path]
```

## Validation Checklist

- [ ] No external research (WebSearch, browser automation)
- [ ] No writes to `_section-research.yaml` or `_wireframe-notes.md`
- [ ] No Task spawns for individual template types
- [ ] Research tiers applied per section-skeleton contract
- [ ] Manifest updated after each template type
