---
name: admin-schema-sync
model: claude-opus-4-8
effort: medium
description: |
  Verifies schema changes across an explicit merge range before applying version-aware update logic: patch versions auto-update, minor versions require diff confirmation, major versions require migration decisions, and content edits without a version bump require one aggregate operator confirmation. Agent workspace folders in .spec/ are never auto-deleted.
lane: script
user-invocable: true
argument-hint: "<pre_merge_sha> <post_merge_sha>"
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-schema-sync "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# admin-schema-sync

Verify and apply schema updates from an explicit merge range.

## Usage

```
/admin-schema-sync <pre_merge_sha> <post_merge_sha>
```

A bare call or any call without exactly two refs HALTS. Never infer or guess a
merge range.

## Process

### 1. Verify schema evidence (BLOCKING)

Run the deterministic checker over the exact merge range:

```bash
bun .claude/skills/admin-schema-sync/scripts/run-version-check.ts "<pre_merge_sha>" "<post_merge_sha>"
```

The checker resolves both refs, captures `.claude/schemas/` changes with rename
detection, validates every extant schema's own top-level `version: "N.N.N"`, and
returns `{ merge_range, evidence, unbumped_paths, confirmation_required }`.
Any usage, ref, Git-record, YAML-shape, or version-format error HALTS with a
structured diagnostic.

### 2. Gate unbumped content changes (BLOCKING)

If `confirmation_required` is true, show the diffs for the complete sorted
`unbumped_paths` set and ask once for aggregate confirmation using the Minor
version confirmation gate. Do not auto-apply any path in that set. If the
operator declines, HALT: the merge remains intact, schema sync is unresolved,
and framework reconciliation is still pending.

### 3. Apply version-aware updates

For evidence with a declared version bump, compare the parsed pre/post versions
and apply the existing tier behavior below. A confirmed unbumped set follows
the same show-diff-and-apply path as Minor updates.

## Version Logic

- **Patch (1.0.x):** Auto-update, typos/clarifications
- **Minor (1.x.0):** Show diff, confirm before applying
- **Major (x.0.0):** Show migration guide, require explicit decisions

Renames whose old or new path falls outside `.claude/schemas/` appear as a
delete or add because the Git path filter sees only one side. The read-only
producer gate evaluates both index and working-tree snapshots. It treats an
uncommitted tracked-delete plus edited untracked destination as delete plus add;
once committed, rename detection and this consumer check catch the equal-version
edit.

## Protection

Agent workspace folders in `.spec/` are never auto-deleted, even if agent removed from schema.
