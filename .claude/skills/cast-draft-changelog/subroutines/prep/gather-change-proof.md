---
name: gather-change-proof
parent_skill: cast-draft-changelog
inputs:
  required:
  - key: workspace_root
    type: path
    description: Workspace root containing the change evidence.
  optional: []
  variants: []
---

# Gather Change Proof

Build the only proof set the changelog may use. Every `proof_source` mode produces the same normalized `ProofResult` (repo-relative changed files plus an evidence tier); downstream stages never see which mode ran.

## Per-Mode Contract

| Proof source | Evidence gathered | Halts | Tier |
|---|---|---|---|
| `git-workspace` | Observe real working-tree changes via git status and diff. | `NO_CHANGED_FILES` when the tree is clean. | `working-tree` |
| `provided-file-list` | Every listed file must exist; in git workspaces each must also be changed in the working tree. | `CLAIMED_FILE_MISSING`, `CLAIMED_FILE_UNCHANGED` | `working-tree` |
| `committed-range` | Validate both endpoints resolve to commits, then observe the two-tree diff `git diff <pre_ref> <post_ref> --name-only`. The working tree is never consulted; no on-disk existence check (ranges legitimately contain deletions). `post_ref` defaults to `HEAD`. | `GIT_REF_INVALID`, `COMMITTED_RANGE_EMPTY`, `NOT_GIT_WORKSPACE` | `git-verified-range` |
| `attested-file-list` | Every listed file must exist on disk AND appear in committed history within the last `lookback_commits` commits (default 50) via `git log -n <lookback_commits> --name-only`. Strictly committed history; never degrades to existence-only. | `CLAIMED_FILE_MISSING`, `ATTESTED_FILE_NOT_IN_LOOKBACK`, `NOT_GIT_WORKSPACE` | `attested-list` |
| `trusted-claim-set` | Existence floor only: every listed file must exist on disk. Never reads `change_narrative`; it verifies file existence, not the truth of operator prose. | `CLAIMED_FILE_MISSING` | `trusted-claim-set` |

Both git-backed modes (`committed-range`, `attested-file-list`) are git-required: they halt with `NOT_GIT_WORKSPACE` on non-git roots and never silently degrade.

## Evidence Tier Ranking

Strongest to weakest:

1. `git-verified-range` — every file is proven by immutable committed history between two verified refs.
2. `working-tree` — every file is directly observed as changed by git right now.
3. `attested-list` — the operator's list is corroborated against recent committed history, but the operator chose the list.
4. `trusted-claim-set` — files are only proven to exist; the change claim itself is trusted.

The tier is stamped in the execution log for every completed run and never appears in the client deliverable.

## Lookback Caveats

- `git log -n <lookback_commits>` counts commits along the current branch's history traversal; merge topology can exclude commits the operator expects to be "recent".
- `--name-only` reports historical path names: a file renamed after its attested change will not match under its new name. Widen the lookback or use `committed-range` across the rename instead.

Script owner: `scripts/reconcile.ts`.
