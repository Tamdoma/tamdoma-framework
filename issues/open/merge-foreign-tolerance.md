# Seeded Framework Issue

> Portable pre-planning seed. Import via base `consult-issue` (point it at this file). Diagnosis + recommended direction only — stops before dual-consult planning.
>
> Standalone (non-series) issue. Shares the out-of-repo two-tree skill-edit shape of `stale-state-read` and `check-verdict-ownership`; the edit site is the unified merge skill's `## Merge Workflow` step 1 (NORMALIZE) in both global trees.

## User Intent Snapshot

- **Requested change:** Make the merge skill's NORMALIZE foreign-change gate tolerant of unrelated in-flight work on `main`. Instead of halting whenever `main` carries any other-issue uncommitted/untracked change, the merge proceeds and ignores everything outside its own owned paths.
- **Outcome sought:** Under parallel-agent operation — where `main` routinely carries unrelated WIP for other issues — a merge for issue X runs to completion without operator intervention, never staging, stashing, committing, or otherwise touching another issue's work.
- **Why this matters now:** Parallel agents make a pristine `main` the rare exception, not the rule, so the current stop-on-any-foreign-change gate fires as a near-constant false positive that forces a manual stash round-trip on every merge.
- **Constraints and exclusions:** No weakening of the real data-loss protection — foreign work must still never be captured or clobbered. No change to conflict-resolution file classes, lifecycle phases/transitions, or worktree isolation. Out-of-repo skill-text change only (both trees).

## Observed Symptom

During a merge whose branch had no in-repo deliverable to merge, NORMALIZE halted because `main` carried uncommitted `state.yaml`/`plan.md` edits belonging to three unrelated issues. The merge's only repository write was a strictly path-scoped folder+seed removal that provably could not touch those files; the halt produced a manual-stash round-trip that bought no safety. Mid-run, a parallel agent modified yet another unrelated issue's `state.yaml`, and the scoped `git commit` left it untouched — concretely demonstrating the foreign changes were never at risk.

## Expected Behavior

- NORMALIZE attributes working-tree changes by path: anything under the issue's `issues/<slug>/` root or its declared deliverables is **own**; everything else is **foreign**.
- Foreign uncommitted **and** untracked changes (including new files/folders the worktree does not contain) are **ignored** by default — never staged, stashed, committed, or reverted — and the merge proceeds.
- The merge halts on foreign changes in exactly **one** case: a genuine path overlap, where a foreign uncommitted change touches a path this merge must itself write (e.g. a parallel agent mid-edit on the same `reference-index.md` / `SERIES.md` row-set the merge will union-update).

## Violated Framework Intent

The framework intends merge-issue to be a **scoped finalizer of one issue**, operating only on that issue's owned surfaces, in a repo explicitly designed for many issues in flight at once (managed worktrees, per-issue branches). The current NORMALIZE gate contradicts that intent by demanding a globally clean `main` — a whole-repo precondition imposed by a single-issue operation. The data-loss concern the gate addresses is real but mis-scoped: the only way foreign work gets captured is through **unscoped** git operations inside merge-issue itself (`git add -A`, `git commit -a`, bare `git stash`, `git checkout .`). The intent is satisfied far more precisely by guaranteeing scoped operations than by halting on mere coexistence.

## Why This Is Framework-Owned

Every affected surface is a framework surface: the unified merge skill's NORMALIZE step and its commit/stash/cleanup operations, in both global skill trees. No consumer-app internals are needed to reproduce or fix it — the symptom surfaced inside the framework repo's own issue lifecycle.

## Broken Systemic Contract

**Contract — a single-issue merge touches only that issue's owned paths, and tolerates unrelated repository state.** *Broken because* NORMALIZE escalates any foreign uncommitted change anywhere in `main` into a hard stop, conflating "the repo isn't pristine" with "this merge is unsafe," even though a properly scoped merge is provably independent of paths it does not write.

## Scope Of The Framework Problem

- **NORMALIZE gate (both trees):** replace stop-on-any-foreign with ignore-foreign-by-default + stop-only-on-path-overlap; reuse the path attribution already applied to the issue's own dirty target worktree.
- **Operation scoping audit (both trees):** assert every git write in the skill (merge, docs commit, folder-removal commit, conflict-resolution `git add`) is path-scoped to owned / shared-registry surfaces; ban `git add -A` and `git commit -a` explicitly.
- **Vocabulary reuse:** align the foreign/own distinction with the skill's existing MERGE-step file classes (`OWNED`, `SHARED-REGISTRY`, `SHARED-LOGIC`); the path-overlap stop is the NORMALIZE-time analog of a `SHARED-REGISTRY` / `SHARED-LOGIC` collision.

## Recommended Direction

Same out-of-repo, two-tree shape as `stale-state-read` / `check-verdict-ownership`: edit the unified merge skill's `## Merge Workflow` step 1 (NORMALIZE) byte-identically in `~/.claude/skills/merge-issue/` and `~/.codex/skills/merge-issue/`.

1. **Reframe the gate.** Rewrite the "if `main` carries foreign uncommitted changes … stop" sentence to: ignore foreign uncommitted/untracked changes (attributed by path as not-owned), never auto-commit/auto-stash them, and proceed. Keep the existing "make state committed" handling for the issue's **own** dirty target worktree.
2. **Add the single carve-out.** Stop only when a foreign uncommitted change overlaps a path the merge must write — a shared-registry/index row-set collision — surfaced with the offending path named. This reuses the skill's existing SHARED-REGISTRY / SHARED-LOGIC reasoning, now applied pre-merge.
3. **Lock scoping.** State explicitly that all merge-issue git writes are path-scoped to owned + resolved-index surfaces and that `git add -A` / `git commit -a` are banned — this is what makes ignoring foreign work safe.
4. **Verify out-of-repo, both trees.** A repo `git diff` cannot see the skill edits; verify with an `rg` substring across both trees plus a per-tree cross-check, mirroring the verification correction locked in `stale-state-read`.

## Acceptance Criteria

- A merge runs to completion while `main` carries unrelated other-issue uncommitted/untracked changes; none are staged, stashed, committed, or reverted, and all survive the merge untouched.
- The merge still halts — with the offending path named — when a foreign uncommitted change overlaps a shared-registry/index path the merge must write.
- The issue's own dirty target worktree is still committed as today; own-vs-foreign is decided by path attribution.
- No `git add -A` / `git commit -a` remains in the skill; every write is path-scoped.
- The NORMALIZE wording is byte-identical across both global trees.

## Constraints And Exclusions

- Out-of-repo skill-text change only, in both trees; no in-repo behavior change, no `lifecycle.ts` change.
- No change to conflict-resolution file classes, the eight phases / transitions, or worktree isolation.
- The data-loss guarantee is preserved, not relaxed: foreign work is never captured or clobbered — the protection moves from a blunt whole-repo precondition to guaranteed scoping plus a precise overlap stop.
- Does not address the `issues/open/` relocation (separate `relocate-issues-open` issue) or harness-level push gating.

## Sanitized Evidence Summary

- A merge whose branch carried no in-repo deliverable halted at NORMALIZE solely because `main` held unrelated other-issue WIP; the merge's only write was a path-scoped folder+seed removal independent of those files.
- A parallel agent mutated an unrelated issue's state file mid-merge; the scoped commit captured only the merging issue's own deletions and left the foreign change intact — demonstrating the halt protected against a non-risk.
- The skill already classifies merge-time files as OWNED / SHARED-REGISTRY / SHARED-LOGIC for conflict resolution, so the own/foreign + overlap-stop model reuses established vocabulary rather than introducing new concepts.

## Framework Context Anchors

### Skills

- `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` — `## Merge Workflow` step 1 (NORMALIZE) is the edit site; `## Merge Workflow` step 3 supplies the OWNED / SHARED-REGISTRY / SHARED-LOGIC file-class vocabulary the fix reuses.
- `~/.claude/skills/seed-issue/SKILL.md` — this seed's authoring skill; its Output Contract placement is recorded under Doc/Code Tensions.

### Documentation

- `.claude/docs/reference-index.md` — index consulted for merge-issue surfaces; rows for `classify-merged-issue-roots.ts`, `issues/config.yaml`, and the merge-issue fixtures.

### Workflow

- `.claude/workflow/scripts/classify-merged-issue-roots.ts` — the conservative MERGED-only residue sweep; cited to contrast deterministic scoped cleanup against post-hoc classification.
- `.claude/workflow/fixtures/tamdoma-merge-issue/` — merge-issue transcript fixtures; happy/conflict coverage that should gain a foreign-change-present recipe.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/.scripts/lifecycle.ts` — establishes path-based issue identity (slug-only roots) that the own-vs-foreign attribution relies on; not modified by this issue.
- `issues/config.yaml` — declares `issues_root` / `worktree_root` used for path attribution.

## Doc/Code Tensions

- **Seed placement.** `seed-issue`'s Output Contract says write to `issues/open/<slug>.md` when `issues/config.yaml` exists, but `issues/open/` does not exist in the live repo and every current seed sits flat at `issues/<slug>.md`. The `issues/open/` home is the not-yet-implemented target of the `relocate-issues-open` issue. Resolved to the live convention: this seed is written to `issues/<slug>.md`. The skill's contract becomes correct only after `relocate-issues-open` lands.
- **NORMALIZE's own data-loss rationale.** The skill text presents stop-on-foreign as the safety mechanism, but the live mechanics show safety actually comes from scoped operations, not from the stop — the stop is neither necessary (scoped ops suffice) nor sufficient (an unscoped op would capture foreign work even from a "clean enough" `main`). This seed exists to reconcile the stated contract with the real safety boundary.
