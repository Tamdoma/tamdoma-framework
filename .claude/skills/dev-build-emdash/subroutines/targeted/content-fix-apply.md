---
name: targeted/content-fix-apply
parent_skill: dev-build-emdash
version: "1.0.0"
description: |
  Apply an approved content-fix plan to EmDash and write the receipt.
inputs:
  required:
    - key: site_url
      type: string
      description: Canonical site URL for REST writes.
    - key: entry_map_path
      type: path
      description: Page-entry map path from conversion evidence.
    - key: plan_path
      type: path
      description: Approved content-fix-plan.json path.
outputs:
  - key: receipt_path
    type: path
    description: Written content-fix-receipt.json path.
---

# Subroutine: targeted/content-fix-apply

## Purpose

Apply an approved content-fix plan to EmDash through REST writes with recorded revisions. Conflicts, locks, and pending drafts return for review without further writes for that entry.

## Process

The plan at `plan_path` was resolved against `entry_map_path`; this route applies it as approved.

Run:

```bash
bun .claude/skills/dev-build-emdash/scripts/run-content-fix-apply.ts \
  --site <site_url> \
  --plan <plan_path> \
  --out <receipt_path>
```

Halt on non-zero with its code and detail. The plan is produced by `targeted/content-fix-plan` through `scripts/run-content-fix-plan.ts`.

## Constraints

- Do not edit `src/data`; stored values are written through REST only.
- Do not pass `overrideLock`; locked items return for review.
- Do not publish SEO-only writes; they are live on save.
