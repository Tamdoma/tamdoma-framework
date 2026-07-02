---
name: admin-schema-sync
description: |
  Checks for and applies schema updates with version-aware update logic: patch versions auto-update for typos and clarifications, minor versions show a diff and confirm before applying, and major versions show a migration guide and require explicit decisions. Agent workspace folders in .spec/ are never auto-deleted, even when an agent is removed from the schema.
disable-model-invocation: true
user-invocable: true
---

# admin-schema-sync

Check for and apply schema updates.

## Usage

```
/admin-schema-sync
```

## Version Logic

- **Patch (1.0.x):** Auto-update, typos/clarifications
- **Minor (1.x.0):** Show diff, confirm before applying
- **Major (x.0.0):** Show migration guide, require explicit decisions

## Protection

Agent workspace folders in `.spec/` are NEVER auto-deleted, even if agent removed from schema.
