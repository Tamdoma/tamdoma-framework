---
name: targeted/content-fix-plan
parent_skill: dev-build-emdash
version: "1.0.0"
description: |
  Plan stored-value fixes on an imported EmDash site from a fixes list and the entry map.
inputs:
  required:
    - key: site_url
      type: string
      description: Canonical site URL for live entry reads.
    - key: entry_map_path
      type: path
      description: Page-entry map path from conversion evidence.
    - key: fixes_path
      type: path
      description: Fixes JSON path with dataPath, field, and newValue items.
outputs:
  - key: plan_path
    type: path
    description: Written content-fix-plan.json path.
---

# Subroutine: targeted/content-fix-plan

## Purpose

Plan stored-value fixes on an imported EmDash site. Each fix resolves to an entry ID, revision token, field path, old value, and new value, or is carried as `owner: code` when unmapped.

## Process

Run:

```bash
bun .claude/skills/dev-build-emdash/scripts/run-content-fix-plan.ts \
  --site <site_url> \
  --entry-map <entry_map_path> \
  --fixes <fixes_path> \
  --out <plan_path>
```

Halt on non-zero with its code and detail. The approved plan is applied by `targeted/content-fix-apply` through `scripts/run-content-fix-apply.ts`.

## Constraints

- Do not edit `src/data`; planning only reads the entry map and live entries.
- Do not apply fixes here; apply stays a separate explicit route.
- Do not fetch fresh tokens to push past a conflict; plan records the live revision once.
