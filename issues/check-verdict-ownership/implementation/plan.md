# Implementation Brief

Issue root: `issues/check-verdict-ownership/`
Status: Pending — planning phase not yet synthesized or approved. This scaffold inherits intent; the concrete execution structure is finalized at implementation planning, after the two planning forks are resolved.

## Inherited Intent Snapshot

- **Requested change:** Give each reviewer its own check-verdict surface inside the single canonical `implementation/plan.md`, add a deterministic phase-composition rule, and require fresh-read-before-write, across both `check-issue` trees.
- **Execution outcome sought:** Both reviewers' verdicts survive side by side; the recorded `state.yaml` phase is composed deterministically (any open fix ⇒ `C-fix`; merge-ready only when every present reviewer surface is clean); concurrent edits reconcile instead of clobbering.
- **Why this implementation matters now:** A live `check-issue` run clobbered one verdict and flipped the authoritative phase last-writer-wins; the defect is in the `check-issue` contract and must be repaired in the skill text of both trees.
- **Constraints and exclusions:** No new lifecycle state, no transition changes, no file-locking, no single-agent collapse, no brief-resync, no app-local remediation. Land fresh-read-before-write in lockstep with `stale-state-read`.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Begin only after planning synthesis resolves Fork A (owned-section shape + downstream reader safety) and Fork B (init-issues re-bundle), and the operator approves implementation planning.

## Implementation Scope

- Edit `## Review Addendum Format` and `## Review Standard` (steps 6–7) in `~/.claude/skills/check-issue/SKILL.md` and `~/.codex/skills/check-issue/SKILL.md`.
- Apply any coordinated downstream edit (`implement-issue` reader; `consult-issue` Attach Flow step 11) only if Fork A resolves to the renaming shape.

## Non-Goals

- Carried forward from planning: no new phase/transition, no locking, no single-agent collapse, no brief-resync, no consumer-app changes.

## Deliverables

- Owned per-reviewer verdict surface in `## Review Addendum Format` (shape per Fork A).
- Deterministic phase-composition rule in `## Review Standard` step 6.
- Fresh-read-before-write guard in `## Review Standard` step 7.
- Identical wording across both trees (reviewer-identity lines excepted).
- Walkthrough fixture demonstrating divergent verdicts composing to `C-fix`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- Renaming `## Review Addendum` silently breaks downstream readers in `implement-issue` / `consult-issue` (see planning Fork A).
- Over-correcting the seed's re-bundle wording into an unnecessary `.scripts/` change (see planning Fork B).
- Tree drift if the two `check-issue` copies diverge beyond the allowed reviewer-identity lines.

## Ordered Execution Structure

To be finalized at implementation planning. Provisional order:

1. Apply the owned-section edit to the Claude tree.
2. Apply the byte-identical edit (reviewer-identity excepted) to the Codex tree.
3. Apply any coordinated downstream reader edit if Fork A requires it.
4. Add/confirm the walkthrough fixture.
5. Verify transitions and downstream reads.

## Review Addendum

Pending — populated during the checking phase by `check-issue`.

## Regression Checklist

- [ ] Both trees identical except reviewer-identity lines.
- [ ] No change to `allowedTransitions` / module writer signatures.
- [ ] `implement-issue` repair-checklist read still resolves the verdict surface.
- [ ] `consult-issue` Attach Flow step 11 still preserves the verdict surface on brief rewrite.
- [ ] No illegal `state.yaml` transition produced by the composition rule.

## Rollout Notes

Skill-text change in two trees. Confirm the distribution path (direct tree edit vs. init-issues payload) per planning Fork B before claiming re-bundle.

## Done Means

Both trees carry the owned-surface + composition + fresh-read changes; downstream readers resolve the chosen surface; the walkthrough passes; transitions remain legal.

## Framework Anchors

### Skills

- `check-issue` (both trees), `consult-issue`, `implement-issue` — as enumerated in `planning/plan.md`.

### Documentation

- `.claude/docs/llm-context.md`, `.claude/docs/reference-index.md`.

### Workflow

- `.claude/workflow/scripts/refresh-init-issues-payload.ts`.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/.scripts/lifecycle.ts`, `issues/<slug>/state.yaml`, `issues/check-verdict-ownership.md`.

## Doc/Code Tensions

None observed during this scaffold pass beyond the two tensions already recorded in `planning/plan.md` (init-issues re-bundle claim; downstream reader dependency on the literal `## Review Addendum` heading). These are resolved at planning synthesis.

## Addendum Log

- 2026-06-01 — Implementation scaffold seeded during issue import. Held pending planning synthesis and approval.
