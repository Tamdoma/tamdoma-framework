---
name: admin-fetchmerge
model: claude-opus-4-8
effort: medium
description: |
  Fetches and merges tamdoma-framework updates from the pull-only tamdomasource remote. Repairs remotes, preserves consumer-owned .spec paths, resolves the five protected root artifacts through an evidenced pre-commit ownership transaction, regenerates the Bun lockfile, and halts with the merge uncommitted instead of silently replacing divergent consumer content.
lane: script
user-invocable: true
argument-kind: positional
---

# admin-fetchmerge

Fetch and merge the latest tamdoma-framework updates. Repairs remotes to the canonical shape on every run.

## Steps

This command takes no arguments; `$ARGUMENTS` is empty.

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

1. Capture `pre_merge_sha=$(git rev-parse HEAD)`, run `git fetch tamdomasource`, and capture `upstream_sha=$(git rev-parse tamdomasource/release)`. `release` is `main` published without `issues/` by the framework's `release branch` workflow; never merge `tamdomasource/main`, which carries the framework's own akrogon records.
2. If `upstream_sha` is already an ancestor of `HEAD`, report "already up to date" and continue to the no-change summary without creating a commit.
3. Run the blocking preflight against the exact captured objects:
   ```bash
   admin-pre-update-check "$pre_merge_sha" "$upstream_sha"
   ```
   Proceed only after `VERIFIED_CLEAR`, `LOCAL_DIVERGENCE`, or an explicitly accepted committed-only `AT_RISK` result. A nonzero analyzer exit, `NOT_DETERMINED`, mutable at-risk overlap, or declined confirmation halts before a merge starts. After cleanup, run a fresh preflight; never reuse a prior result or confirmation. Do not fetch again or re-resolve the upstream ref between this analysis and the merge.
4. Immediately before merging, capture `current_sha=$(git rev-parse HEAD)` and halt if it differs from `pre_merge_sha`. Then start one paused transaction over the exact analyzed upstream object:
   ```bash
   git merge "$upstream_sha" --allow-unrelated-histories -X theirs --no-commit --no-ff
   ```
5. Partition every path from `git diff --name-only --diff-filter=U`:
   - `.spec/**`: `git checkout --ours -- <path>`.
   - `issues/**`: `git checkout --ours -- <path>`; the consumer's own akrogon records are never upstream-owned.
   - `package.json`, `bun.lock`, `tsconfig.hooks.json`, `tsconfig.skills.json`, and `tsconfig.tests.json`: do not check out either side; the connector owns these paths.
   - every other conflicted path: `git checkout --theirs -- <path>`.
   Stage only the resolved non-protected conflicts at this point. Never run a blanket `git checkout --theirs` over the protected paths.
6. Resolve the protected root artifacts exclusively from Git object refs:
   ```bash
   bun .claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts "$pre_merge_sha" "$upstream_sha"
   ```
   The connector calculates all structured-file resolutions before writing, preserves or reports local-owned content, regenerates the Bun lockfile with lifecycle scripts disabled, and prints a typed per-file result.
7. Stage all resolved conflicts and all five protected paths. Verify `git diff --name-only --diff-filter=U` is empty, then create exactly one merge commit with `git commit --no-edit`.
8. If conflict resolution, parsing, Git inspection, or lockfile regeneration fails, show the connector evidence and halt with the merge uncommitted. Tell the operator to run `git reset --hard <pre_merge_sha>` using the sha captured in step 1 of this section, then re-run the merge; the halted tree stays inspectable until reset. Do not push and do not emit a successful factory-update reminder after a halt. A preflight halt happens before the transaction, so no reset is needed.

**Why this ownership rule:** `.claude/**` remains upstream-preferred and `.spec/**` remains consumer-preferred. The five protected root artifacts cross that broad boundary, so the connector applies their explicit co-ownership and provenance rules before the single merge commit can exist.

### 3. Summary

- Show current remotes
- Show `Protected root files` first, rendering every per-file action, preserved path, and collision from the connector result on both success and halt paths.
- Show files changed in merge
- If `origin` exists and does not point at the canonical framework repo, remind the user to `git push origin main` when ready. Never emit this reminder when `origin` is absent or points at the canonical framework repo.
- Next step (non-binding reminder): if this merge changed skills, blueprints, or schemas, run `/admin-factory-update` so workspace runtime state is reconciled against the merged framework contract. The gate lives in `/admin-factory-update`, not here; this is a secondary safety surface for direct invocations of this command.
