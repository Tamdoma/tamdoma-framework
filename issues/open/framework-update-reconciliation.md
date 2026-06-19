# Seeded Issue

## User Intent Snapshot

The operator wants pulling upstream framework changes to be a single, reliable, token-efficient operation that leaves the project's runtime state consistent with the framework it now runs on — not just a code sync that silently leaves orchestrator state pointing at an obsolete blueprint contract. The operator's first instinct was to merge two of the update skills into one; the agreed direction is instead to **compose** the existing update skills behind one gated entrypoint while keeping them as separable units.

## Observed Symptom

After an upstream framework merge that changed a blueprint's phase structure (a manual deploy step was replaced with a multi-phase automated deploy lane, and downstream phases were renumbered), the active workspace's orchestrator state continued to describe the pre-merge contract. A later reader trusted that state as the source of truth and reported an obsolete "next step," because nothing had reconciled the runtime state to the merged blueprint. The reconciliation skill that exists to do exactly this had never run — no update log existed anywhere in the project.

## Expected Behavior

When an upstream merge lands changes to blueprints, skills, handoff schemas, or the orchestrator contract, the update flow should guarantee that every active workspace's orchestrator state is realigned to the new contract before that state is trusted again — or it should hard-block with a clear instruction to reconcile. A merge that changes a phase/skill/schema contract should never leave runtime state quietly diverged.

## Violated Intent

Orchestrator `state.md` is the framework's declared runtime source of truth, and the update path is supposed to keep the project coherent with the canonical upstream. The merge upheld the first promise for *code* (`.claude/` matches upstream) but broke it for *state*: the runtime contract diverged from the blueprint it claims to track, with no signal and no enforced reconciliation.

## Why This Is Systemic

This is not a one-off in a single project. The update flow is a shared framework capability, and the failure reproduces for any project that merges a contract-changing upstream revision while a workspace is mid-blueprint. Three independent contract gaps combine:

1. The merge step's contract terminates at "code merged"; it neither triggers nor hard-gates state reconciliation, and does not even surface reconciliation as a required next step.
2. The reconciliation owner is a separate, manually-invoked, reasoning-heavy skill that is easy to skip and was skipped — there is no orchestration binding it to the merge that necessitates it.
3. The reconciliation owner's input contract is scoped to the root orchestrator state, while the live source of truth the orchestrator and readers consult is the per-workspace orchestrator state — so even when run, it can miss the state that actually governs execution.

The exposed project (a website workspace whose deploy lane changed upstream) is incidental evidence, not the scope.

## Broken Systemic Contract

The framework's update flow guarantees **code synchronization** but not **state reconciliation**. There is no orchestrated, gated pipeline that, after a contract-bearing merge, deterministically detects the delta and reconciles all active workspace runtime states to the new contract. The reconciliation capability exists but is uncomposed (not bound to the merge), under-scoped (root state only, not workspace states), and fragile in how it bounds the change set it inspects (it guesses a commit range rather than consuming the actual merge range).

## Scope Of The Problem

In scope (systemic):
- The end-to-end update flow as a contract: pre-update guard → fetch/merge → schema sync → state reconciliation → consolidated report.
- The binding (or absence of binding) between the merge step and the reconciliation step.
- The reconciliation owner's state-target scope (root vs. all workspace orchestrator states).
- How the reconciliation owner bounds the change set it analyzes (guessed commit range vs. the real merge range).
- The documentation contract for the update flow, which omits the reconciliation step from the user-facing update-command surface.

Out of scope (local, excluded):
- Repairing the one project's stale workspace state that exposed this (a one-off operational fix).
- The specific blueprint's deploy-lane content or any project's deployment work.

## Recommended Direction

Do **not** physically merge the merge step and the reconciliation step into one skill. The reported defect is a missing/ungated hand-off and a scope error, not "the skills are separate." Collapsing a deterministic VCS operation into a reasoning-heavy reconciliation works against the stated goals (it would pay reasoning cost on every merge, including no-op merges, and would erase the clean checkpoint between "code merged" and "state migrated," and the independent re-runnability of reconciliation). Instead, **compose** the existing units behind one gated entrypoint:

1. **One user-facing entrypoint** orchestrates the existing units in order: pre-update guard → fetch/merge (deterministic, no model) → deterministic delta scan → conditional schema sync + state reconciliation → one consolidated report. The units stay separable and independently runnable.
2. **Deterministic front-gate.** After merge, scan the merge's changed paths for structural deltas (skills, blueprints, schemas, orchestrator contract). If none, skip reconciliation entirely — zero reasoning-model invocation. This is the largest efficiency win and is independent of the compose-vs-merge decision.
3. **Hard-gate reconciliation.** When structural deltas exist, the pipeline must run reconciliation or hard-block with an explicit instruction. It can never be silently skipped.
4. **Pass the real change set.** The merge step knows the exact merge range; the reconciliation step should consume that range instead of guessing a fixed look-back window. This hand-off is only possible if the units remain composed rather than fused.
5. **Reconcile all workspace states.** Reconciliation must iterate every active workspace orchestrator state, not only the root orchestrator state.
6. **Push mechanical reconciliation into deterministic logic.** Skill-rename mapping, phase re-indexing, and phantom-phase detection are deterministic and should be script-owned; reserve the reasoning model for genuinely ambiguous renames (the existing manual-attention cases). This improves both speed and correctness.
7. **Close the documentation contract.** The user-facing update-command surface must present reconciliation as a required step of the update flow, not omit it.

## Acceptance Criteria

- A single update entrypoint runs guard → merge → delta scan → (conditional) schema sync + reconciliation → one report, with the steps remaining separable and independently invocable.
- A contract-bearing merge (blueprint/skill/schema/orchestrator change) cannot complete the update flow without either reconciling all active workspace states or hard-blocking with an explicit reconcile instruction.
- A no-op merge (no structural delta) completes without invoking the reasoning model for reconciliation.
- Reconciliation consumes the actual merge change set, not a guessed commit range.
- Reconciliation targets every active workspace orchestrator state, verified on a project with at least one non-root workspace mid-blueprint.
- Mechanical reconciliation (renames, re-indexing, phantom detection) is deterministic; the reasoning model is engaged only for ambiguous cases.
- The update-flow documentation lists reconciliation as a required step.

## Constraints And Exclusions

- Do not fuse the deterministic merge step and the reasoning-heavy reconciliation step into a single skill; preserve the unit boundary and compose at the entrypoint.
- Do not modify completed deliverables during reconciliation; reconciliation edits runtime state only and does not change the current phase or phase index (that remains the orchestrator's job).
- Do not regress the existing manual-attention escape hatches for ambiguous renames or invalid post-reconcile invariants.
- Exclude the one-off repair of the project state that exposed this; that is local operational cleanup, not part of the systemic fix.

## Sanitized Evidence Summary

- An upstream merge changed a blueprint's phase structure (manual step replaced by a multi-phase automated lane; downstream phases renumbered) while a workspace was mid-blueprint.
- The merge step's documented contract ends at "code merged / prefer upstream on conflict"; it does not trigger or require reconciliation.
- The reconciliation owner had never run for the project (no update log present), so the workspace runtime state still described the pre-merge contract.
- The reconciliation owner's input contract targets the root orchestrator state, while the governing source of truth is the per-workspace orchestrator state.
- The reconciliation owner bounds its analysis with a fixed look-back commit window by default rather than the actual merge range.
- The user-facing update-command documentation omits the reconciliation step from the update flow.

## Grounding Anchors

- .claude/skills/admin-fetchmerge/SKILL.md
- .claude/skills/admin-apply-framework-update/SKILL.md
- .claude/skills/admin-pre-update-check/SKILL.md
- .claude/skills/admin-schema-sync/SKILL.md
- .claude/docs/commands.md
- .claude/docs/reference-index.md

## Doc/Code Tensions

- `.claude/docs/commands.md` "Update Commands" section documents the update flow as `admin-fetchmerge` (ending at "prefers canonical upstream version on conflicts") and lists `admin-pre-update-check` and `admin-schema-sync`, but **omits `admin-apply-framework-update` entirely** — the one skill that reconciles runtime state to merged blueprint changes appears only in `.claude/docs/reference-index.md`. The documented update flow therefore terminates at code merge with no reconciliation step, matching the implemented `admin-fetchmerge` behavior (no hand-off to reconciliation).
- `.claude/skills/admin-apply-framework-update/SKILL.md` input contract declares `state_path` as the root orchestrator state (`/.spec/orchestrator/state.md`), but the live runtime source of truth consulted during execution is the per-workspace orchestrator state (`/.spec/workspaces/<workspace>/orchestrator/state.md`). The reconciliation contract's stated scope diverges from the state surface that actually governs the workspace.
