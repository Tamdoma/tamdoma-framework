---
name: phases/rebuild
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Run the production build of an existing Astro project and record the
  result. Carries no verification gates.
inputs:
  required:
    - key: project_path
      type: path
      description: "Path to the Astro project root to rebuild"
outputs:
  - key: build_report
    type: string
    description: "Build result record (command run, exit status, dist root)"
  - key: dist_root
    type: path
    description: "Project build output root (<project_path>/dist)"
---

# Subroutine: phases/rebuild

## Purpose

Rebuild an existing Astro project from its current sources: run the production build and record the result. This route binds no verification gates; the dispatching phase's downstream checks (for example `redirect-continuity-verify`) own the build's correctness.

## Process

### Step 0: Runtime Scripts Pre-Check (BLOCKING)

Read `<project_path>/package.json` and confirm `scripts.build` exists. Stop before changing `dist/` when it is missing.

### Step 1: Run Production Build

```bash
cd <project_path> && npm run build
```

### Step 2: Record the Result

Log the build outcome in the execution log: the command run, its exit status, and `dist_root` as `<project_path>/dist`. Do not write `.build-published.json`; nothing under this route consumes a published-build record.

## Validation

- [ ] `scripts.build` exists in `<project_path>/package.json` before the run.
- [ ] `npm run build` exits 0.
- [ ] The execution log records the command, exit status, and dist root.

## Failure Recovery

| Failure | Action |
|---------|--------|
| `scripts.build` missing | Refuse before touching `dist/`; the project carries no build script. |
| Non-zero build exit | Stop and report the build's own error output; do not report the rebuild complete. |
