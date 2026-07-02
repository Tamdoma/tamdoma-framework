---
name: admin-schema-sync
description: Check for and apply schema updates with version-aware update logic (patch auto-update, minor show diff, major show migration guide)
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
