---
name: admin-fetchmerge
description: |
  Fetches and merges the latest tamdoma-framework updates from the pull-only tamdomasource remote, repairing remotes to the canonical shape on every run (tamdomasource = canonical framework repo, origin = the consumer's project repo). Resolves merge conflicts by accepting the tamdomasource version for framework files while conflicted .spec/ paths always keep the local version, reports the files changed by the merge, and reminds the operator to run /admin-factory-update when skills, blueprints, or schemas changed so workspace runtime state gets reconciled.
disable-model-invocation: true
user-invocable: true
---

# admin-fetchmerge

Fetch and merge the latest tamdoma-framework updates. Repairs remotes to the canonical shape on every run.

## Steps

### 1. Check/Repair Remotes

The canonical framework identity is `https://github.com/Tamdoma/tamdoma-framework` and `git@github.com:Tamdoma/tamdoma-framework`; treat an optional `.git` suffix or trailing slash as the same URL. Enforce the remote invariant on every run, announcing each repair before making it:

1. Inspect the existing remotes (`git remote -v`) and compare each URL against the canonical identity.
2. If `origin` points at the canonical framework repo and `tamdomasource` is absent: announce the repair, then `git remote rename origin tamdomasource`. The rename carries existing branch tracking over to the renamed remote, where the pull-only push URL below blocks a bare `git push`.
3. If `origin` points at the canonical framework repo and `tamdomasource` already exists: announce the repair, then `git remote remove origin`. Removal also clears `branch.<name>.remote` for branches tracking it, so a bare `git push` fails instead of reaching the framework repo.
4. If `tamdomasource` is still missing: `git remote add tamdomasource https://github.com/Tamdoma/tamdoma-framework.git`
5. Unconditionally, on every run, make `tamdomasource` pull-only: `git remote set-url --push tamdomasource no_push://tamdomasource`. Fetch keeps working, any push to it fails loudly, and re-running is idempotent.
6. If `origin` is absent: ask the user for their project repo URL, offering to skip. If the pasted URL matches the canonical framework identity, reject it and re-prompt — the framework repo is never a project origin. On skip, continue with no `origin`.
7. If a project `origin` is set (pre-existing or just added): re-point the current branch at it via direct config — `git config branch.<branch>.remote origin` and `git config branch.<branch>.merge refs/heads/<branch>`. Do not use `--set-upstream-to`; it fails against an empty project repo.

The inspect-then-rename order is load-bearing: adding `tamdomasource` before inspecting `origin` would make the rename branch unreachable.

### 2. Fetch and Merge

1. Run `git fetch tamdomasource`
2. Run `git merge tamdomasource/main --allow-unrelated-histories -X theirs`
3. If the merge still reports conflicts (possible with `--allow-unrelated-histories`), resolve them by ownership: conflicted paths under `.spec/**` keep the local version, and every other conflict accepts the `tamdomasource` version:
   ```bash
   git checkout --ours -- <conflicted-.spec-path>
   git checkout --theirs -- <conflicted-framework-file>
   git add <conflicted-file>
   ```
   Repeat for each conflicted file, then `git commit --no-edit`.
4. Report what files were updated

**Why this ownership rule:** The `tamdomasource` remote is the canonical framework source, so framework files should always match upstream. `.spec/` is consumer-owned runtime state that framework updates must never overwrite or delete, so conflicted `.spec/**` paths always keep the local version.

### 3. Summary

- Show current remotes
- Show files changed in merge
- If `origin` exists and does not point at the canonical framework repo, remind the user to `git push origin main` when ready. Never emit this reminder when `origin` is absent or points at the canonical framework repo.
- Next step (non-binding reminder): if this merge changed skills, blueprints, or schemas, run `/admin-factory-update` so workspace runtime state is reconciled against the merged framework contract. The gate lives in `/admin-factory-update`, not here; this is a secondary safety surface for direct invocations of this command.
