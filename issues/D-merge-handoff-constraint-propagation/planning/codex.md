# Position

Codex recommends treating this as a new framework-owned **operator invariant** surface, not as a generic `constraints` passthrough or as an extension of retrospective corrections. The framework already defines handoffs as the structured invoke contract between phases, and blueprint mode uses workspace runtime state for active phase execution; a forward-binding operator rule belongs in that same runtime lane instead of in `/.spec/learnings/corrections.md`, which startup currently reads as retrospective learning state (`.claude/docs/concepts.md`, `.claude/workflow/orchestrator/startup.md`, `.claude/docs/architecture.md`).

The durable shape should be **both** an on-disk declaration artifact and a typed handoff reference. A declaration file gives the invariant an auditable source of truth, while a handoff field makes every downstream skill invocation carry the active contract through the existing `handoff-v1` envelope (`.claude/workflow/orchestrator/handoff-schema.md`). The closest existing precedents are `fidelity_sources`, which carries authoritative artifact references through the handoff, and `verified_inputs`, which the hook validator treats as a typed array with enforcement behavior (`.claude/workflow/orchestrator/handoff-schema.md`, `.claude/hooks/validation/validate-handoff-schema.ts`).

The canonical storage location should be `/.spec/workspaces/<workspace>/orchestrator/invariants/INV-N.md` for active workspaces, with a root-scoped fallback under `/.spec/orchestrator/invariants/INV-N.md` only when no workspace is active. That matches the existing handoff placement rule and avoids polluting cross-run `/.spec/learnings/` with run-scoped execution contracts (`.claude/workflow/orchestrator/handoff-schema.md`, `.claude/docs/architecture.md`, `.claude/workflow/orchestrator/state-and-modes.md`).

The handoff field should be named `operator_invariant_refs: string[]`, carrying normalized repo-relative artifact paths rather than inline prose. I would avoid `constraints` because the live type already has an untyped `constraints?: unknown` passthrough and the resolver allows overlaying it, but the documented handoff schema does not give it forward-binding semantics or validation (`.claude/hooks/types/contracts.ts`, `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/workflow/orchestrator/handoff-schema.md`).

# Recommended Direction

Adopt a two-layer enforcement model.

First, update the invoke path and resolver so blueprint-mode handoffs automatically include all active and applicable `operator_invariant_refs` before the handoff is written. The invoke contract already makes handoff writing the canonical pre-spawn boundary, and the resolver already owns draft construction plus pass-through fields, so this is the smallest host-codebase fit for automatic propagation (`.claude/workflow/orchestrator/invoke-contract.md`, `.claude/hooks/infrastructure/handoff-resolver.ts`).

Second, extend `validate-handoff-schema.ts` to block dropped active invariants at the hook boundary. The hook should compare the new handoff against the active invariant declaration set for the same workspace run, not only against the immediately prior handoff, because supersession and applicability are artifact-level facts and not merely chain-neighbor facts (`.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/docs/architecture.md`).

The invariant artifact should use YAML frontmatter plus a prose body:

```yaml
id: INV-1
status: active
declared_at:
  blueprint: local-business-website
  phase: content-planning
  handoff_id: 2026-05-23T10-00-00Z__content-planning
applies_to:
  phases: ["content-writing", "development-page-assembly", "render-verification"]
  skills: []
  scopes: []
verify_recipe:
  kind: artifact-matrix
  targets:
    - /.spec/workspaces/website/deliverables/writing/local-pages/
superseded_by: null
```

`status` should be a closed lifecycle such as `active | superseded`, and supersession should require a successor invariant id, timestamp, phase, and reason. The hook should require active applicable refs and should stop requiring a superseded ref only after the superseding artifact exists and is referenced by downstream handoffs (`.claude/workflow/orchestrator/handoff-schema.md`, `.claude/hooks/validation/validate-handoff-schema.ts`).

Applicability should be bounded explicitly by phase names, with optional skill and scope filters. Empty optional filters should mean "no additional narrowing," not "global forever." That preserves the issue's "declare once" goal while avoiding irrelevant verification phases trying to evaluate rules against artifacts they do not own (`.claude/workflow/orchestrator/state-and-modes.md`, `.claude/docs/concepts.md`).

For verification, add one `test-verify` subroutine named `verify/invariant-adherence` plus a small reader contract it uses to enumerate active refs from the current phase handoff. Existing verifier subroutines are intentionally narrow, handoff-driven cross-reference checks, so a separate invariant verifier fits the skill shape better than making every existing coverage verifier learn invariant semantics at once (`.claude/skills/test-verify/SKILL.md`, `.claude/workflow/skill-shape-contract.md`).

The new subroutine should fail when an invariant's `verify_recipe.kind` is unsupported or when required target artifacts are missing. It should not ask the LLM to judge free-form prose; the testing principles require specific, reproducible evidence with citations (`.claude/skills/_principles/principles-test.md`).

Documentation should introduce the noun **Operator invariant** in `concepts.md`, `llm-context.md`, `framework-overview.md`, and `handoff-schema.md`, then register the new storage/reader/verifier surfaces in `reference-index.md`. The docs should state plainly that corrections are cross-run reactive learning, while operator invariants are run-scoped proactive contracts (`.claude/docs/concepts.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md`).

Phase Contracts promotion should remain part of the implementation plan, but the current planning brief needs one correction: it says `.claude/workspaces/global/blueprints/_template.md` already carries the temporary advisory row, while the live template's Advisory table is empty. Implementation should either add that advisory row or adjust the brief before claiming Phase Contracts coverage is already represented (`.claude/workspaces/global/blueprints/_template.md`, `.claude/workflow/scripts/contracts-verify.ts`).

# Risks

- If the implementation only adds `operator_invariant_refs` to the schema docs and type definitions, propagation will still depend on orchestrator discipline. The resolver or invoke path must automatically populate the field before hook validation can be meaningful (`.claude/workflow/orchestrator/invoke-contract.md`, `.claude/hooks/infrastructure/handoff-resolver.ts`).
- If the hook compares only adjacent handoffs, it can mishandle skipped phases, retries, deltas, and supersession. The active declaration set is the stable source of truth for whether a ref is required (`.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/state-and-modes.md`).
- If `verify_recipe` is too open-ended, `test-verify` becomes prose review instead of deterministic verification. Unsupported recipe kinds should fail loudly until a concrete verifier exists (`.claude/skills/test-verify/SKILL.md`, `.claude/skills/_principles/principles-test.md`).
- If the surface is placed under `/.spec/learnings/`, the framework blurs proactive run contracts with retrospective corrections and makes startup semantics harder to explain (`.claude/workflow/orchestrator/startup.md`, `.claude/docs/architecture.md`).
- If Phase Contracts template drift is left unresolved, `contracts:verify` expectations and planning claims may disagree about whether the temporary advisory owner is represented (`.claude/workspaces/global/blueprints/_template.md`, `.claude/workflow/scripts/contracts-verify.ts`).

# Simpler Alternative

The smallest acceptable implementation is:

1. Add `operator_invariant_refs: string[]` to `handoff-v1`.
2. Store declaration files under `/.spec/workspaces/<workspace>/orchestrator/invariants/`.
3. Add resolver/invoke-path population of active applicable refs.
4. Add hook validation that requires every active applicable invariant ref on blueprint-mode handoffs.
5. Add `verify/invariant-adherence` as the only initial verifier consumer.

Do not generalize into a policy engine, do not merge with `corrections.md`, and do not retrofit every existing verifier subroutine in the first implementation pass. The first release should make the invariant visible, propagated, blocked-on-drop, and mechanically verifiable through one explicit `test-verify` lane.

# Checklist

- [ ] Lock vocabulary on **Operator invariant** and id shape `INV-N`.
- [ ] Specify `/.spec/workspaces/<workspace>/orchestrator/invariants/INV-N.md` as the active-workspace canonical path, with root fallback only for no-workspace direct/runtime cases.
- [ ] Add handoff field `operator_invariant_refs: string[]` to schema docs, type contracts, resolver draft shape, and validator structural checks.
- [ ] Define artifact frontmatter fields: `id`, `status`, `declared_at`, `applies_to`, `verify_recipe`, `superseded_by`.
- [ ] Implement active-set loading from the workspace runtime invariant directory.
- [ ] Make handoff drafting automatically include active applicable refs in blueprint mode.
- [ ] Make `validate-handoff-schema.ts` block a handoff that omits an active applicable ref, with an error that cites the missing id and declaration path.
- [ ] Define supersession as an explicit artifact lifecycle transition with successor id, reason, and phase evidence.
- [ ] Add `verify/invariant-adherence` to `test-verify` and the advertised subroutine table.
- [ ] Keep invariant verification recipe-driven and fail unsupported recipe kinds.
- [ ] Update `concepts.md`, `framework-overview.md`, `llm-context.md`, `handoff-schema.md`, `invoke-contract.md`, and `reference-index.md`.
- [ ] Add or correct the global blueprint template Phase Contracts advisory row before claiming the temporary coverage bridge exists.
- [ ] Add hook tests for no invariants, active invariant included, active invariant dropped, non-applicable invariant omitted, superseded invariant released, and malformed ref.
- [ ] Add resolver tests showing the drafted handoff carries active applicable refs automatically.
- [ ] Add `test-verify` fixture coverage for a passing recipe, failing recipe, missing artifact, and unsupported recipe kind.

## Rebuttal Addendum

Claude is right that this sibling should remain sibling-owned and that the Phase Contracts row should start advisory, then promote to blocking only when the runtime owner lands. That matches the framework's Phase Contracts discipline: advisory rows are the correct shape for a future owner, while blocking rows must name a real enforcement layer and canonical evidence (`.claude/docs/concepts.md`, `.claude/workflow/scripts/contracts-verify.ts`).

The gap is that Claude's position treats the Phase Contracts bridge as the main planning decision. It does not answer the planning brief's core runtime questions: where the operator invariant declaration lives, what field is added to `handoff-v1`, how refs are automatically propagated, how hook validation detects a dropped invariant, how `test-verify` enumerates active invariants, how supersession works, or how applicability is bounded (`.claude/workflow/orchestrator/handoff-schema.md`, `.claude/skills/test-verify/SKILL.md`).

I would keep Claude's advisory-to-blocking recommendation, but only as one checklist item inside the implementation plan. It should not substitute for the invariant contract itself. The runtime owner should still be the combination of `operator_invariant_refs` on the handoff, workspace-runtime invariant declaration files, resolver/invoke-path propagation, hook-side drop validation, and one explicit `test-verify` subroutine for invariant adherence (`.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/hooks/validation/validate-handoff-schema.ts`).

Claude's checklist also assumes the advisory row exists in `.claude/workspaces/global/blueprints/_template.md`. The live template's Advisory table is empty, so synthesis should preserve the intent but correct the state claim: either implementation must add the advisory bridge before relying on it, or the brief must stop saying the row is already present (`.claude/workspaces/global/blueprints/_template.md`, `.claude/workflow/scripts/contracts-verify.ts`).

Net: accept Claude's Phase Contracts posture, reject its narrowness as a complete planning answer, and synthesize toward a runtime-first plan with Phase Contracts as the authoring coverage wrapper.

## Addendum Log

- Placeholder file created on 2026-05-20 during seed import.
- 2026-05-23: Codex independent planning position written from `planning/plan.md`, framework docs, and live handoff/verifier/hook surfaces without reading `planning/claude.md`.
- 2026-05-23: Codex rebuttal addendum written against Claude's independent planning position only; Claude's rebuttal addendum was not read.
