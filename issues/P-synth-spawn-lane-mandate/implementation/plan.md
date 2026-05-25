# Spawn-Lane Mandate — Implementation Plan

## Inherited Intent Snapshot

- **Requested change**: Make the framework's spawn-lane mandate load-bearing, name-stable across the Anthropic `Task` → `Agent` rename in Claude Code v2.1.63, and HALT-gated when the canonical spawn surface is perceived unavailable.
- **Execution outcome sought**: After the implementation pass, an orchestrator reading the framework's runbook prose and vocabulary surfaces cannot re-derive the four observable defects from the seed's `## Observed Symptom`: silent lane downgrade, surface-name misidentification, PreToolUse-injection-contract-attached-to-surface-name, operator-authorization conflation. A new HALT code is in the taxonomy, the lane-availability precondition is in both `invoke-contract.md` Step 6 and `mini-blueprint-plan.md` Plan Walking Step 4, the no-silent-downgrade rule is explicit, and the `Agent` ↔ `Task` name equivalence is acknowledged in every orchestrator-facing prose surface.
- **Why this implementation matters now**: Same as planning. The defect has fired once in a consumer-project walk; every future walk on Claude Code v2.1.63+ will re-derive the same misperception until the prose contract surface is fixed.
- **Constraints and exclusions**: No new orchestrator runtime mode, schema field, gate type, or state-machine state. No retroactive sweep of consumer-project walks. No `SPAWN OVERRIDE: SUBSTITUTE_LANE` token. No change to `PARALLEL_EXECUTION_MANDATE_VIOLATION` or the parallel cohort spawn lane. No change to the `skill-invocation-non-canonical` guard at PreToolUse priority slot `19`. No coupling to `P-draft-merge-audit-remediation`.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Extend the existing precondition pattern in `mini-blueprint-plan.md` Plan Walking Step 1 instead of inventing a new precondition shape. Borrow the structural template from `parallel.md`'s `PARALLEL_EXECUTION_MANDATE_VIOLATION` documentation for the new `SPAWN_LANE_UNAVAILABLE` halt entry; do not invent a new halt-doc layout.
- **Execution trigger**: Pending planning synthesis approval. The implementation phase opens on transition from `P-synth` → `I-draft` after the operator approves the synthesized planning `plan.md`.

## Implementation Scope

(Pending planning synthesis. The implementation scope mirrors the planning brief's `## Scope` and `## Deliverables`, but each item resolves to a concrete edit only after the planning forks — internal canonical direction, HALT code final name, lane-availability assertion shape, operator-override token semantics — are resolved in synthesis.)

Provisional surfaces (to be confirmed after synthesis):

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/invoke-contract.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`
- `.claude/workflow/orchestrator/halt.md`
- `.claude/workflow/orchestrator/delegation.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/hooks/infrastructure/enforcement/normalize.ts`
- `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`
- `.claude/docs/reference-index.md` (rename/content-change mirror per `tamdoma-implement-issue`'s same-edit-pass rule)

## Non-Goals

- No changes to Anthropic's Claude Code tool surface (the framework does not own it).
- No retroactive cleanup of the consumer-project mini-blueprint walk that exposed the bug.
- No changes to the `skill-invocation-non-canonical` guard or its PreToolUse priority slot `19` position.
- No changes to the PreToolUse skill-injection internals.
- No changes to the `parallelizable: true` cohort spawn lane or `PARALLEL_EXECUTION_MANDATE_VIOLATION`.

## Deliverables

(Pending planning synthesis; finalized list mirrors `planning/plan.md` `## Deliverables`.)

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

(Pending planning synthesis. Provisional risk inventory:)

- **Inconsistent canonical pick**: if the internal canonical in `normalize.ts` and the prose canonical in `orchestrator.md` etc. drift, the bug is reintroduced under a different name. Mitigation: header comment in `normalize.ts` plus explicit cross-reference in `orchestrator.md` Runtime Model.
- **Operator-override token drift**: if the response protocol for `SPAWN_LANE_UNAVAILABLE` permits any "substitute and continue" path, the silent-downgrade door is reopened. Mitigation: explicit constraint in the response protocol that the operator's only recovery is to restart the walk through the new lane.
- **Test fixture mismatch**: if `test-normalize-agent-canonicalization.ts` assertions are not updated alongside a canonical flip, `framework:verify` breaks. Mitigation: regression checklist explicitly pairs the canonical decision with the fixture update.
- **`reference-index.md` drift**: if the implementation pass adds, renames, or removes any framework file without updating `reference-index.md` in the same edit pass, the merge audit halts. Mitigation: regression checklist explicitly carries the same-pass rule from `tamdoma-implement-issue`.

## Ordered Execution Structure

(Pending planning synthesis.)

## Review Addendum

(Reserved for active review-phase repair items. Empty until `check-issue` runs.)

## Regression Checklist

(Pending planning synthesis. Provisional anchors:)

- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run hooks:verify` passes (including `test-normalize-agent-canonicalization.ts` regression).
- [ ] No new schema field, gate type, runtime mode, or state-machine state introduced.
- [ ] `PARALLEL_EXECUTION_MANDATE_VIOLATION` code path and `parallel.md` are untouched.
- [ ] `skill-invocation-non-canonical` guard at PreToolUse priority slot `19` is untouched.
- [ ] `reference-index.md` updated in the same edit pass for any renamed or content-changed framework file.

## Rollout Notes

(Pending planning synthesis.)

## Done Means

(Pending planning synthesis. The implementation phase is done when every checklist item lands, the regression checklist passes, the acceptance criteria from the planning brief hold, and `check-issue` confirms no review-phase repair items remain.)

## Addendum Log

- 2026-05-25: Implementation plan scaffolded with inherited intent snapshot and constraint mirror from planning brief. Execution scope, deliverables, ordered steps, risks, and rollout notes pending planning synthesis approval.
