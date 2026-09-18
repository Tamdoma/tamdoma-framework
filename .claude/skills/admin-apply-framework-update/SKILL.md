---
name: admin-apply-framework-update
version: "1.0.0"
description: |
  Forward to admin-factory-update for apply results. The merge step already ran version checks, minor and major gates, reconciliation writes, commit, and report before this entry. This entry only names the report for the current HEAD and exits zero. It never runs the update program. Kept for one release for callers of the old chain.
argument-kind: positional
lane: script
user-invocable: true
forward_to: admin-factory-update
remove_after: one release
---

<!-- Forward kept for one release; remove after known consumers update once. -->

# admin-apply-framework-update (forward)

This entry is a forward to admin-factory-update, kept for one release for callers of the old chain.

## Steps

This command takes no arguments.

### 1. Forward no-op (only step)

Gates and runtime writes already ran inside the merge step. No action is needed here. Print the report path for the current HEAD and exit 0. Do not run the update program.

```bash
pre=$(git rev-parse HEAD^1 2>/dev/null || echo "none")
second=$(git rev-parse HEAD^2 2>/dev/null || echo "none")
if [ "$pre" = "none" ]; then echo "HEAD is not a merge; no factory report expected"; exit 0; fi
pre12=$(echo "$pre" | cut -c1-12)
up12=$(echo "$second" | cut -c1-12)
ls /.spec/administration/logs/admin-factory-update/*-"$pre12"-"$up12".md 2>/dev/null || echo "No report yet"
exit 0
```
