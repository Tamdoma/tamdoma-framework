# Seeded Issue

## User Intent Snapshot

The operator merged a series leaf through the standard merge lifecycle and expected the stamped lifecycle helpers to handle it the way the lifecycle documentation promises: reconcile the leaf's own issue artifacts automatically at merge time, and afterwards prove the merged state well enough to retire fully-terminal residue. Instead the merge hard-stopped on the leaf's own files and the post-merge sweep could not prove any of the merged leaves, so the operator wants the helper contracts fixed for series-shaped issues.

## Observed Symptom

Two independent helpers in the stamped lifecycle script set misbehave whenever the issue being processed is a series leaf rather than a standalone issue root:

1. The merge helper classifies the leaf's own issue artifacts (its `plan.md` files under the series container) as **cross-issue** deltas and hard-stops the merge with a "carries cross-issue artifact deltas" error. The merge only proceeded after the operator manually reset the leaf's artifact files to the merge-base version on the branch, zeroing the delta by hand.
2. The merged-root sweep classifier reports `deliverables-not-in-head` for leaves whose deliverables demonstrably exist in `HEAD`, forcing a `pending` verdict on the leaf and, transitively, on the whole series container — which blocks container retirement even when every leaf is terminal, every branch is gone or an ancestor of `HEAD`, and no worktree is live.

## Expected Behavior

1. The merge helper's documented contract is that the issue's **own** `issues/open/...` branch delta is reconciled to the pre-merge control-root version automatically (the worktree snapshot never wins), and only genuinely **other-issue** deltas hard-stop the merge. That contract must hold for both issue layouts the lifecycle itself produces: standalone roots and series leaves nested under a series container with numbered phase folders.
2. The sweep classifier must be able to prove "deliverables present in HEAD" for any plan the lifecycle accepts as valid. A merged leaf whose declared work is in `HEAD` should classify as merged; a fully-terminal series container with all branches gone or ancestors should become retirable.

## Violated Intent

The lifecycle promises that merge-time artifact reconciliation and post-merge residue classification are deterministic helper duties, not operator judgment calls. For series leaves, both promises silently degrade: reconciliation inverts into a false hard-stop naming the issue's own files, and classification returns a false negative that permanently wedges the container in `pending`. The operator had to override helper output by hand to complete a legitimate, approved merge.

## Why This Is Systemic

- The helpers are stamped into every initialized repository by the lifecycle installer, so the defect reproduces in every project that uses issue series, not just the repository where it was observed.
- The series layout is itself a first-class lifecycle product: the consult/materialization workflow creates `issues/open/<series>/<NN-phase>/<NN[ps]-<leaf>>/` folders by contract. The helpers' assumption of a flat `issues/open/<slug>/` layout contradicts a layout the same tool suite generates.
- The classifier couples its verdict to one specific plan-authoring convention (a dedicated deliverables heading containing literal repo paths) that no upstream planning skill enforces, so any validly authored plan without that exact shape is unprovable forever.

## Broken Systemic Contract

Issue identity resolution inside the lifecycle helpers. Two expressions of the same root defect:

1. **Own-vs-foreign artifact classification** derives the issue's owned artifact prefix as the flat path `issues/open/<worktree-name>/`. A series leaf's real artifact root is `issues/open/<series>/<phase-folder>/<numbered-leaf-folder>/`, which can never match, so every own-leaf artifact delta is labeled foreign and trips the cross-issue hard-stop that exists to protect *other* issues' artifacts.
2. **Deliverable proof extraction** accepts exactly one evidence channel: repo paths matched by pattern inside a `Deliverables` section of the issue's `implementation/plan.md`. When the section is absent (or deliverables are expressed as prose, checklists, or file lists under other headings), the parser returns zero paths and the helper hard-codes zero paths as "not present in HEAD" — collapsing "no machine-readable declaration" into "work not merged".

## Scope Of The Problem

- Merge-time behavior of the stamped merge helper for any worktree whose issue root is a series leaf.
- Sweep-time behavior of the stamped merged-root classifier for series leaves, series parent seeds, and series containers whose retirement decision depends on per-leaf deliverable proof.
- The shared question both raise: how a helper resolves "which paths does this issue own" and "what did this issue promise to deliver" for both supported issue layouts.

## Recommended Direction

- Introduce one shared issue-root resolution used by all lifecycle helpers: given a worktree/branch slug, resolve the issue's actual artifact root (standalone root or series-leaf folder) from the series master state or container index rather than string-concatenating a flat prefix. Own-vs-foreign classification and merge-time reconciliation then key off the resolved root.
- Make the classifier's deliverable proof honest about its three states: deliverables declared and present, declared and absent, and **undeclared/unparseable**. Undeclared must not masquerade as absent; either fall back to a secondary proof (e.g. the leaf's merged branch delta reachable from `HEAD`) or emit a distinct signal so container retirement logic and the operator can distinguish "not merged" from "not provable from plan format".
- Cover both layouts in the helpers' built-in self-tests: a series-leaf merge with own-artifact deltas must reconcile instead of hard-stopping, and a terminal series with prose-style plans must be classifiable as merged or explicitly unprovable — never falsely pending.

## Acceptance Criteria

- Merging a series-leaf worktree whose branch carries deltas only to its own leaf artifacts completes without a cross-issue hard-stop, and the leaf artifacts land at the pre-merge control-root version.
- A branch carrying a delta to a *different* issue's artifacts (standalone or other leaf) still hard-stops with the exact foreign paths.
- The sweep classifier reports a merged verdict (or an explicit distinct "undeclared deliverables" signal, never `deliverables-not-in-head`) for a merged leaf whose plan lacks a machine-readable deliverables section.
- A series container with all leaves terminal, all branches gone or ancestors of `HEAD`, and no live worktrees classifies as retirable.
- Helper self-tests exercise the series-leaf layout for both helpers and fail on regression to flat-prefix assumptions.

## Constraints And Exclusions

- No change to the lifecycle's documented conflict-resolution semantics: own artifacts reconcile to control root, foreign artifacts hard-stop, shared registries union by row key.
- No new required plan format may be imposed retroactively on existing issues; the classifier must handle already-authored plans.
- Local cleanup observed in the same session is out of scope: dead unregistered worktree directories left on disk and the platform-specific worktree-removal failure that produced them are separate concerns, not part of this contract defect.
- No changes to skill prose are in scope beyond what the fixed helper behavior makes true again.

## Sanitized Evidence Summary

- During a series-leaf merge, the merge helper named the leaf's own two plan artifacts as "cross-issue artifact deltas" and refused to merge; manually resetting those files to the merge-base content on the branch let the same helper complete a clean merge, proving the delta classification — not the merge itself — was the blocker.
- Immediately after that successful merge and push, the sweep classifier marked the just-merged leaf `pending` with signal `deliverables-not-in-head`, while the leaf's newly added test suites, docs, and worker code were verifiably present in `HEAD`; inspection of the classifier showed its deliverable proof parses only a dedicated deliverables heading, which the leaf's validly authored plan does not use.
- The same sweep run marked the series container `pending` on the strength of those unprovable leaves despite reporting `leaves-all-terminal` and `all-leaf-branches-gone-or-ancestor`.

## Grounding Anchors

- issues/.scripts/merge-branch.ts
- issues/.scripts/classify-merged-issue-roots.ts

## Doc/Code Tensions

- The merge-issue skill documents that the merge helper "reconciles the issue's own `issues/open/<slug>/**` branch delta to the pre-merge control-root version, so the worktree snapshot never wins"; the live helper honors this only for standalone roots — for series leaves the own-prefix (`issues/open/<worktree-name>/`) never matches, so the documented reconcile path is unreachable and the cross-issue hard-stop fires instead.
- The merge-issue skill's sweep contract says branch-gone-or-ancestor roots with deliverables present in `HEAD` classify as merged; the live classifier can only establish "present in `HEAD`" from paths under a `Deliverables` heading in `implementation/plan.md`, a plan-format precondition no lifecycle document declares.
