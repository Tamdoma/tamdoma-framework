---
name: targeted/apply-change
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Focused modification to an existing Astro project without running the
  full build pipeline. Reads the handoff objective for change description.
inputs:
  required:
    - key: output_path
      type: path
      description: "Astro project root directory"
    - key: project_name
      type: string
      description: "Project identifier"
outputs:
  - key: affected_files
    type: array
    description: "List of modified file paths relative to the project root"
---

# Subroutine: targeted/apply-change

## Purpose

Execute a focused modification within an existing Astro project without running the full build pipeline DAG.

## Required Context

- Read the top-level `objective` field from the handoff JSON. It is the authoritative change description for this subroutine.
- Use `output_path` as the Astro project root to inspect and modify.
- Use `project_name` as the project identifier for logs and reporting.

## Process

### Step 1: Load Required Libraries

Load the same `libraries.required` references declared by the parent `dev-build-astro` skill.

### Step 2: Load Dev Principles

Read `_principles/principles-dev.md` before making any change.

### Step 3: Read the Objective

Read `objective` from the handoff JSON and treat it as the exact change request to implement.

### Step 4: Inspect the Existing Project

Inspect the Astro project under `output_path` to find the relevant files, current architecture patterns, and touched surfaces before editing.

### Step 5: Apply the Targeted Change

Make only the focused change requested by `objective`, following the same component-first, data-separation, Svelte-islands, and project-style standards enforced by the parent skill.

### Step 6: Collect the Modified File List

Collect the list of all file paths modified during the targeted change, relative to `output_path`. This list is the required `affected_files` output for downstream verification.

### Step 7: Write the Standard Execution Log

Produce the standard execution log with these sections:

- Summary
- Deliverables
- Decisions
- Affected Files
- Handoff Notes

The `## Affected Files` section must contain one relative file path per line and no prose or decorators.

## Constraints

- Do not run the full pipeline DAG.
- Do not require `mockup_path`, `design_system_path`, or `writer_content_path`.
- Do not run `phases/mockup-analysis`.
- Do not run `phases/content-extraction`.
- Do not require mockup-analysis or content-extraction outputs unless the handoff already provides them and the requested change genuinely needs them.

## Quality Bar

The targeted change must meet the same code quality, architecture, and verification standards the parent skill applies to full-pipeline output for the files it touches.
