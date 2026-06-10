# Position

The effective sequence should be **derived per walk step from blueprint + state selections**, never materialized as a second persisted sequence. The blueprint file must remain the single source of phase truth (DRY); state stores only the selections. A persisted "effective phases" copy in state would be a drift hazard exactly like the inline-residency failure browser packs were built to cure, and the framework already has a re-derivation precedent: mini-blueprint crash resume re-parses the on-disk `## Phase Plan` rather than trusting copied state (`.claude/workflow/orchestrator/mini-blueprint-plan.md`, Session-Crash Resume).

# Recommended Direction

- Composition rule (pure function, documented in a new orchestrator runbook `extension-composition.md` under `.claude/workflow/orchestrator/`): take the blueprint `phases[]`; for each `extension_points:` entry whose `offers:` intersects `extensions.selected`, splice the selected extensions' `phases[]` immediately after the `after:` phase, in `offers:` declaration order; the result is the effective sequence for that walk step.
- Attach-point boundary predicate (consumed by the selection-flow leaf): an attach point is *passed* when its `after:` phase has a completed verified execution log per the existing phase lifecycle (`.claude/docs/phase-lifecycle.md`).
- Contribution merge: when constructing a downstream phase's handoff, append the selected extensions' `contributions[].append_subroutines` after the blueprint-declared `subroutines:` (blueprint first, extensions in selection-splice order) and shallow-merge `contributions[].inputs` with halt-on-key-conflict — never silent override. The merged ordered `subroutines:` array must still be carried verbatim into the spawned handoff per the existing dispatch contract (`.claude/workflow/skill-shape-contract.md`).
- Checkpoint semantics inside bundles are untouched: extension phases declare `checkpoint:` like any phase and the orchestrator treats them identically (`.claude/docs/phase-lifecycle.md`).
- Resume: because composition is derivation, Workspace Resume State and crash recovery need no new artifacts — re-derive from blueprint + state on startup.

# Risks

- Derivation cost is trivial, but correctness depends on stable phase-name references; the verification wave's dangling-`after:` check is the backstop and must land before any live use.
- Input-key conflicts between blueprint `inputs:` and extension contributions need the halt rule stated up front or two authors will assume opposite precedence.
- Duplicate subroutine entries after merge (blueprint already lists what an extension appends) should halt as a contract error rather than dedupe silently — silent dedupe hides authoring mistakes.

# Simpler Alternative

Materialize-at-selection: write the composed sequence into state once when the operator answers. Simpler to reason about per-step, but it creates the second source of truth, breaks on late add/remove (operator-locked decision 6 requires pre-boundary mutation), and diverges from the re-derivation precedent. Rejected on host-codebase fit.

# Checklist

- [ ] New runbook `extension-composition.md` documenting the composition function with a worked yes/no example over a fixture blueprint.
- [ ] Boundary predicate defined and exported in prose for the selection-flow leaf.
- [ ] Contribution merge order + halt-on-conflict rules documented against handoff-schema field semantics.
- [ ] Checkpoint and verification-phase semantics inside bundles confirmed unchanged.
- [ ] Resume path documented: derivation from blueprint + state only, no new persisted sequence.
- [ ] Orchestrator entry docs (`orchestrator.md` routing map) reference the new runbook.

## Rebuttal Addendum

Pending rebuttal against Codex's independent planning position.

## Addendum Log

- 2026-06-10: Independent Claude planning position written during series materialization.
