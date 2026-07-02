---
name: admin-fetchmerge
description: |
  Fetches and merges the latest tamdoma-framework updates from the tamdomasource remote, setting up remotes on first run. Prefers upstream on merge conflicts because framework files should match the canonical source, reports the files changed by the merge, and reminds the operator to push and to run /admin-factory-update when skills, blueprints, or schemas changed so workspace runtime state gets reconciled.
disable-model-invocation: true
user-invocable: true
---

# admin-fetchmerge

Fetch and merge the latest tamdoma-framework updates. Sets up remotes on first run.

## Steps

### 1. Check/Setup Remotes

Check if `tamdomasource` remote exists:
- If missing: Add it with `git remote add tamdomasource https://github.com/Tamdoma/tamdoma-framework.git`

Check if `origin` remote exists:
- If missing: Ask user for their project repo URL, then `git remote add origin <user-provided-url>`

### 2. Fetch and Merge

1. Run `git fetch tamdomasource`
2. Run `git merge tamdomasource/main --allow-unrelated-histories -X theirs`
3. If the merge still reports conflicts (possible with `--allow-unrelated-histories`), resolve every conflict by accepting the `tamdomasource` version:
   ```bash
   git checkout --theirs -- <conflicted-file>
   git add <conflicted-file>
   ```
   Repeat for each conflicted file, then `git commit --no-edit`.
4. Report what files were updated

**Why always accept upstream:** The `tamdomasource` remote is the canonical framework source. Project-specific customizations live outside framework files (in `.spec/`, `src/`, etc.), so framework files should always match upstream.

### 3. Summary

- Show current remotes
- Show files changed in merge
- Remind user to `git push origin main` when ready
- Next step (non-binding reminder): if this merge changed skills, blueprints, or schemas, run `/admin-factory-update` so workspace runtime state is reconciled against the merged framework contract. The gate lives in `/admin-factory-update`, not here; this is a secondary safety surface for direct invocations of this command.
