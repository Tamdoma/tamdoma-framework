# Seeded Framework Issue

## User Intent Snapshot

The operator ran `merge-issue` on a single issue (`image-provenance-gate`) that was already clean, reviewed, and at the authoritative `D-merge` phase. The expectation was a routine merge: the worktree branch's deliverables land on `main`, the issue folder is retired, and the work is broadcast. The operator expected the merge to ignore unrelated activity that did not touch the issue, consistent with the framework's established tolerance for path-disjoint foreign work.

## Observed Symptom

The merge could not complete without manual operator/agent intervention, blocked at two distinct gates, neither of which involved any content conflict with the issue:

1. **NORMALIZE aborted twice on a moving `main`.** While the run was in progress, a *separate, concurrent* issue advanced its own lifecycle on `main` — each advance a one-line edit to a different issue's `state.yaml`. The merge-issue clause that records `git rev-parse main` at entry and aborts if it changed by merge start fired on each of these path-disjoint commits, stopping the run even though nothing the moving commits touched overlapped the issue's run write set.

2. **`merge-branch.ts` refused with "unauthorized lifecycle deltas."** After the operator overrode the abort and the branch was rebased onto the current `main`, the merge helper rejected the branch because its commits had edited a file under `issues/open/` — specifically the issue's own implementation `plan.md` (carrying implementation-synthesis text and a peer review addendum). The helper hard-stops on any non-empty `issues/open/` diff between the merge base and the branch.

The only way forward was a hand sequence: rebase onto the current `main`, reset the worktree branch's `plan.md` back to the control-root version (zeroing the `issues/open/` delta), then fast-forward merge.

## Expected Behavior

A merge-ready issue should merge without manual surgery when the only obstacles are benign, path-disjoint divergence:

- **Disjoint `main` movement should be absorbed, not aborted.** When `main` advances during a run with commits that are path-disjoint from the issue's full run write set, the merge should re-baseline (rebase onto the new `main`) and continue, stopping only when a new commit overlaps a run-write-set path — the same overlap test the foreign-*dirt* path already applies.
- **A worktree-carried `issues/open/` delta should be auto-reconciled, not hard-blocked.** Because the issue folder is removed at FINALIZE regardless, the merge should automatically realign any `issues/open/` delta on the branch to the **control-root** version before merging, then proceed. This preserves control-root authority (the worktree copy is an inert snapshot and must never win a merge) while removing the manual realign step.
- **Lifecycle state should never have been authored into the worktree branch in the first place.** If a prior phase skill wrote `plan.md` updates into the worktree's `issues/open/**` copy rather than the control root, that upstream behavior is the true source of the blocked merge and should be corrected at the source.

## Violated Framework Intent

Two established framework intents are in tension with the current behavior:

1. **Path-disjoint foreign work must not block a merge.** This was explicitly decided by `feat(merge-foreign-tolerance): tolerate path-disjoint merge dirt`, whose canonical fixture states NORMALIZE "proceeds when the foreign work is path-disjoint from the issue's run write set, and stops only when a foreign change overlaps a run-write-set path." That tolerance was implemented only for uncommitted **dirt**; the merge-start `main`-rev abort applies the *opposite* policy to disjoint **commits**, hard-stopping on movement the dirt path would have ignored. The philosophy and the rev-abort clause disagree.

2. **The control root owns lifecycle state; the worktree does not.** `llm-context.md` defines the **lifecycle control root** as the primary checkout that "owns authoritative lifecycle state writes," the **implementation root** (worktree) as one that "does not own lifecycle state writes," and any worktree `issues/open/**` copy as an **inert issue snapshot** that "must not be required as an authority." A worktree branch carrying `plan.md` lifecycle edits violates this model. The `merge-branch.ts` guard correctly *defends* this contract, but defends it with a brittle hard-stop instead of a safe auto-reconcile — and the existence of the delta points back to a phase skill that authored lifecycle state in the wrong checkout.

## Why This Is Framework-Owned

Every surface involved is framework-owned and the defect is fixable without any consumer-app internals:

- The merge-start `main`-rev abort lives in the `merge-issue` skill's NORMALIZE step.
- The lifecycle-delta hard-stop lives in `issues/.scripts/merge-branch.ts` (`branchLifecycleDeltas` / `runMerge`).
- The tolerance precedent and its acceptance surface live in `.claude/workflow/fixtures/tamdoma-merge-issue/` and the merge recipe-coverage check.
- The likely source of the worktree-carried lifecycle delta is `implement-issue` and/or `check-issue` authoring `plan.md` into the worktree rather than the control root.

This is a pure framework-contract defect surfaced by ordinary multi-issue operation (one issue merging while another advances). No application code is implicated.

## Broken Systemic Contract

**`merge-issue` hard-stops on two kinds of benign, path-disjoint divergence that its own tolerance philosophy says should be absorbed — `main` HEAD movement from unrelated concurrent issues, and a worktree branch carrying its own `issues/open/` lifecycle snapshot — instead of re-baselining and auto-reconciling to the control-root authority. The lifecycle delta additionally signals an upstream skill authoring lifecycle state into the inert worktree snapshot rather than the control root.**

The net effect: a reviewed, merge-ready issue cannot merge while any other issue is active in the same checkout, and cannot merge if a phase skill touched the issue's own `plan.md` in the worktree — both without any real content conflict.

## Scope Of The Framework Problem

In scope (framework):

- **Disjoint-commit tolerance in NORMALIZE.** Replace (or narrow) the unconditional "abort if `main` changed" clause with a re-baseline-and-proceed path gated by the same run-write-set overlap test used for foreign dirt. *(Primary.)*
- **Auto-reconcile worktree `issues/open/` deltas in the merge path.** Before merging, realign any branch `issues/open/` delta to the control-root version (never the worktree's inert snapshot), so the merge proceeds without a manual reset. *(Primary.)*
- **Correct lifecycle-authoring location upstream.** Determine whether `implement-issue`/`check-issue` should author `plan.md` synthesis/review updates on the control root rather than the worktree, and fix the source if so. *(Secondary / candidate root cause; the planning phase should resolve whether the fix belongs upstream, in the merge path, or both.)*
- Keep the foreign-dirt tolerance, the control-root authority model, and the merge-conflict file-class rules intact; extend, don't replace, them.

Out of scope:

- Weakening control-root authority (the worktree's inert snapshot must still never win a reconcile).
- Tolerating *overlapping* divergence (a concurrent commit or dirt that touches a run-write-set path must still stop).
- Any change to merge conflict resolution for genuine content conflicts (OWNED / SHARED-REGISTRY / SHARED-LOGIC classes).
- Consumer-app behavior of any kind.

## Recommended Direction

1. **Teach NORMALIZE to re-baseline on disjoint `main` movement (primary, cheap).** When the recorded entry `main` rev differs at merge start, compute the changed paths of the new `main` commits and compare them to the full run write set using the same overlap predicate the foreign-dirt path already uses. If disjoint, rebase the worktree onto the new `main` and continue; if overlapping, stop and name the offending path exactly as the dirt-overlap case does. This makes the commit path and the dirt path agree.

2. **Auto-reconcile worktree `issues/open/` deltas to the control root (primary).** In the merge path, when the branch carries an `issues/open/` delta, realign those paths to the control-root version before merging rather than throwing. The realignment must always take the control-root side (the worktree copy is an inert snapshot); since the issue folder is removed at FINALIZE, no content is lost. Preserve a hard stop only if realignment cannot be performed safely.

3. **Resolve the upstream authoring question (secondary).** Audit whether `implement-issue`/`check-issue` write `plan.md` synthesis and review addenda into the worktree's `issues/open/**` copy. If they do, route those writes to the control root so the worktree branch never accrues a lifecycle delta — which would make recommendation 2 a defense-in-depth backstop rather than the routine path.

## Acceptance Criteria

- A merge-ready issue merges cleanly while a *different* issue concurrently advances its own `state.yaml` on `main`, with no operator override and no manual rebase.
- A merge stops, naming the exact path, only when concurrent movement or dirt overlaps the issue's run write set.
- A worktree branch that carries an `issues/open/` delta merges without a manual `plan.md` reset; the merged result reflects the control-root version of those lifecycle files, never the worktree snapshot.
- The control-root `state.yaml` authority is never overwritten by a worktree snapshot during reconcile.
- Existing foreign-dirt tolerance, conflict file-class handling, and the FINALIZE folder-removal behavior are unchanged.
- *(If pursued)* `implement-issue`/`check-issue` no longer leave lifecycle deltas on the worktree branch.

## Constraints And Exclusions

- Do not weaken or bypass control-root lifecycle authority; reconcile must resolve toward the control root.
- Do not tolerate overlapping divergence; the overlap test is the line between proceed and stop.
- Do not alter genuine content-conflict resolution or the merge file-class rules.
- Keep the change additive to the merge-foreign-tolerance philosophy, not a redefinition of it.
- No consumer-app remediation is part of this issue.

## Sanitized Evidence Summary

- During a single-issue merge run, `main` advanced three times via one-line `state.yaml` edits belonging to an unrelated, concurrently-progressing issue; the merge-start `main`-rev guard aborted the run on this path-disjoint movement rather than re-baselining.
- The merge helper then refused the branch for carrying an `issues/open/` delta on the issue's own implementation `plan.md` (implementation synthesis plus a peer review addendum) — a lifecycle file that, per the control-root model, should never have been authored in the worktree.
- The merge only completed after a manual rebase onto current `main`, a reset of the branch's `plan.md` to the control-root version to zero the `issues/open/` delta, and a fast-forward merge.
- The workflow pattern that revealed the bug: merge one issue while another issue advances in the same checkout, with the merging branch carrying its own `plan.md` edits — neither condition a real conflict with the issue under merge.

## Framework Context Anchors

### Skills

- `merge-issue` `SKILL.md` — NORMALIZE step: the "record `git rev-parse main` at entry and abort if it changed by merge start" clause, and the adjacent foreign-dirt tolerance / run-write-set overlap rule. MERGE step delegates to `merge-branch.ts`.
- `implement-issue` / `check-issue` — candidate upstream source of worktree-authored `plan.md` lifecycle deltas (named as a fork for planning, not confirmed in this pass).

### Documentation

- `.claude/docs/llm-context.md` — defines **lifecycle control root** (owns authoritative lifecycle writes), **implementation root** (worktree; does not own lifecycle state writes), and **inert issue snapshot** (worktree `issues/open/**` copy, never an authority). Basis for the control-root-authority intent.
- `.claude/docs/reference-index.md` — grounding index; used to locate the merge surfaces.

### Workflow

- `.claude/workflow/fixtures/tamdoma-merge-issue/foreign-dirty-normalize.transcript.md` — canonical acceptance fixture establishing path-disjoint foreign tolerance ("proceeds when path-disjoint... stops only when a foreign change overlaps a run-write-set path"). The disjoint-commit case is the analogous gap.

### Principles

- None consulted this pass.

### Root Artifacts

- `issues/.scripts/merge-branch.ts` — `branchLifecycleDeltas()` computes `git diff --name-only <merge-base> <branch> -- issues/open/` and `runMerge()` throws "unauthorized lifecycle deltas" when non-empty; the hard-stop-vs-auto-reconcile site.
- `issues/config.yaml` — grounding configuration (observed for placement and grounding only).

## Doc/Code Tensions

- **Tolerance philosophy vs. the `main`-rev abort.** The foreign-dirt fixture says path-disjoint foreign work proceeds and stops only on run-write-set overlap, but the NORMALIZE `main`-rev clause aborts on *any* HEAD movement. The doc/fixture promise (tolerate disjoint) and the live clause (abort on disjoint) disagree; the commit path never received the tolerance the dirt path did.
- **"Artifact edits" vs. "lifecycle state writes" for `plan.md`.** `llm-context.md` says the implementation root is "used for code and artifact edits" yet "does not own lifecycle state writes." `plan.md` sits ambiguously between "artifact" and "lifecycle state," and `merge-branch.ts` resolves the ambiguity by treating the *entire* `issues/open/**` subtree as lifecycle and hard-stopping. The boundary between an editable worktree artifact and a control-root-only lifecycle file is under-specified, which is part of why a worktree branch accrued a blocking delta.
- **Guard intent correct, guard behavior brittle.** The `merge-branch.ts` lifecycle-delta guard correctly enforces "worktree snapshot must not win a merge," but enforces it by refusing rather than by reconciling to the control root — converting a safely-resolvable situation into a manual stop.
