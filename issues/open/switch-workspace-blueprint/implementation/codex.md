# Position

Codex position: implement the approved planning decision, but treat the current implementation brief as a scaffold that still needs synthesis before execution. The implementation should be a small framework-contract change: one optional blueprint phase field, one nullable root activation frame, one runbook plus startup rule, verifier coverage, parser/test carry-through, and three builder blueprint tails.

The most important implementation correction is that `invokes_blueprint` cannot be schema-only. The runbook trigger needs the active phase to carry the field through the same parsed phase lane that already carries `inputs`, `subroutines`, and `browser_packs`, so `ParsedPhase` and `parseBlueprintPhases()` should gain `invokes_blueprint?: string`; otherwise downstream checks will repeatedly reparse raw frontmatter and drift from existing phase parsing behavior. `.claude/hooks/infrastructure/phase-actor.ts`

The state change belongs in the root activation sentinel schema and root template surface, not workspace runtime state. Root state currently contains only activation fields, while workspace runtime owns `workflow_state`, `blueprint`, `phase`, and `current_phase_index`; the planning decision's single nullable `blueprint_call` frame fits the root sentinel and avoids being overwritten by same-workspace `admin-select-blueprint`. `.claude/schemas/state-root.schema.yaml`; `.claude/workflow/orchestrator/state-and-modes.md`; `.claude/skills/admin-select-blueprint/SKILL.md`

The implementation should not edit hook advancement paths. Checkpoint approval already emits checkpoint git signals, enqueues a merge signal for final phases, and calls `advancePhase()`; non-checkpoint skill phases advance through posttool, while manual/system call phases need runbook-owned orchestration rather than a hook-level phase-kind change. `.claude/hooks/infrastructure/hook-state.ts`; `.claude/hooks/posttool/posttool-core.ts`; `.claude/hooks/infrastructure/phase-actor.ts`

# Recommended Direction

Recommended execution order:

1. Rewrite `implementation/plan.md` from the planning decision before any code execution. The current file is still placeholder text, so implementation synthesis should turn the planning checklist into an execution contract with concrete files, tests, and non-goals.
2. Add `invokes_blueprint` as an optional string phase item field in `blueprint.schema.yaml`, using the package-qualified pattern from the planning decision. This mirrors existing phase-field placement for `inputs`, `subroutines`, and `browser_packs`. `.claude/schemas/blueprint.schema.yaml`
3. Extend `ParsedPhase` and `parseBlueprintPhases()` so parsed phases expose `invokes_blueprint`, and add focused phase parser coverage beside the existing browser-pack phase-field tests. `.claude/hooks/infrastructure/phase-actor.ts`; `.claude/hooks/tests/test-browser-packs-phase-field.ts`
4. Add `blueprint_call` to `state-root.schema.yaml`, bump the root schema version to `1.1.0`, and update root state templates or project-init seed surfaces so new root sentinels show the nullable field. `.claude/schemas/state-root.schema.yaml`; `.claude/workflow/templates/state-template.md`; `.claude/skills/admin-project-init/SKILL.md`
5. Author `.claude/workflow/orchestrator/blueprint-call.md` and register it in the Runbook Trigger Map. It should own the 8-step frame-write, activate/select, callee-walk, final-signal-settle, restore, clear-frame, skip, and abort procedure. `.claude/workflow/orchestrator.md`; `.claude/workflow/orchestrator/startup.md`; `.claude/workflow/orchestrator/mini-blueprint-plan.md`
6. Update startup docs to validate a non-null root `blueprint_call` before normal phase dispatch, using the same halt-and-repair posture as existing state/blueprint disagreement checks. `.claude/workflow/orchestrator/startup.md`
7. Add hard verifier coverage for call targets, no nesting, and no parallel mixing. The closest local precedent is production-level blueprint reference verification for `browser_packs`, because those checks also enumerate blueprints, enforce pattern or resolution rules that frontmatter validation cannot fully own, and report actionable blueprint/phase errors. `.claude/hooks/tests/test-blueprint-pack-refs.ts`; `.claude/workflow/scripts/contracts-verify.ts`
8. Append the three post-analytics phases to `national-brand-website`, `local-business-website`, and `ecommerce-website`, then add Phase Contracts rows for the new handoffs and the explicit `seo-fix-call` return gate. The insertion point is after `analytics-apply-execute` in all three builders. `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`
9. Leave `technical-seo-audit`, `technical-seo-fix`, `shared-promotion.ts`, and hook advancement code unchanged except for tests that prove the new caller frame composes with their existing contracts. The audit already promotes a shared remediation pack, and the fix blueprint already discovers and consumes promoted packs. `.claude/workspaces/seo/blueprints/technical-seo-audit.md`; `.claude/workspaces/website/blueprints/technical-seo-fix.md`; `.claude/hooks/infrastructure/shared-promotion.ts`

# Risks

- The largest implementation risk is a schema-only field that never reaches the parsed phase model. If `invokes_blueprint` is not carried through `ParsedPhase`, the runbook trigger and verifier will need parallel frontmatter parsing, which is exactly the kind of duplicate interpretation this framework usually avoids. `.claude/hooks/infrastructure/phase-actor.ts`
- The root sentinel frame needs field-preserving writes. `admin-activate-workspace` owns `workspace:` updates in `/.spec/orchestrator/state.md`; implementation must make the runbook ordering and any template/schema tests prove activation does not drop `blueprint_call`. `.claude/skills/admin-activate-workspace/SKILL.md`; `.claude/schemas/state-root.schema.yaml`
- The final callee checkpoint is a real blueprint completion event, not a fake return event. Restore must happen only after existing checkpoint git signal and final merge signal handling has settled. `.claude/hooks/infrastructure/hook-state.ts`
- Phase Contracts will fail if the three appended phases are not classified in every edited builder. This is already a hard verifier surface, so the implementation plan should require running `bun run contracts:verify` or the full `bun run framework:verify`. `.claude/workflow/scripts/contracts-verify.ts`
- The implementation must resist adding hook enforcement changes for a docs/runbook problem. The accepted decision explicitly keeps deterministic phase advancement unchanged, and manual/system call behavior belongs in the new runbook. `.claude/workflow/orchestrator/mini-blueprint-plan.md`; `.claude/hooks/infrastructure/hook-state.ts`

# Simpler Alternative

The simplest acceptable implementation is a docs-and-verifier first v1: add the schema fields, parsed phase carry-through, root template update, runbook, startup rule, verifier checks, tests, and builder blueprint tails, without adding a new hook gate or runtime executor. That still satisfies the approved design because this framework already uses runbooks for orchestrator-owned suspend/resume behavior, and the hard safety properties are enforceable through schema, parser, and `framework:verify`.

The simpler-but-insufficient alternative is only appending a manual checkpoint that tells the operator to switch to the SEO workspace and later switch back. That avoids new state, but it fails the planning decision's mid-walk return requirement because `admin-select-blueprint` overwrites the active workspace runtime and leaves no durable caller frame to restore. `.claude/skills/admin-select-blueprint/SKILL.md`

# Checklist

- [ ] Synthesize `implementation/plan.md` before execution; do not run implementation from the placeholder scaffold.
- [ ] Add optional `invokes_blueprint` to `.claude/schemas/blueprint.schema.yaml` with the approved package-qualified pattern.
- [ ] Extend `.claude/hooks/infrastructure/phase-actor.ts` `ParsedPhase` and `parseBlueprintPhases()` to preserve `invokes_blueprint`.
- [ ] Add parser tests for `invokes_blueprint` carry-through, absence behavior, and invalid non-string filtering or validation ownership.
- [ ] Add `blueprint_call` to `.claude/schemas/state-root.schema.yaml`, bump version to `1.1.0`, and update root state template/seed documentation.
- [ ] Write `.claude/workflow/orchestrator/blueprint-call.md` with frame ordering, no-nesting halt, callee activation/selection, return restore, final git signal sequencing, skip path, and abort path.
- [ ] Register `blueprint-call.md` in `.claude/workflow/orchestrator.md` under the Runbook Trigger Map.
- [ ] Update `.claude/workflow/orchestrator/startup.md` to validate non-null `blueprint_call` before normal dispatch.
- [ ] Add verifier coverage for target resolution, no nesting, no `parallelizable`, and no `parallel-with` on call phases.
- [ ] Add tests modeled after blueprint pack reference tests for unresolved call targets, nested call targets, bad package-qualified pattern, and valid same/cross-workspace calls.
- [ ] Append `seo-audit-offer`, `seo-audit-call`, and `seo-fix-call` to the three website builders after `analytics-apply-execute`.
- [ ] Add Phase Contracts rows for the new tail in all three builders, with `seo-fix-call` explicitly named as the return gate.
- [ ] Confirm `technical-seo-audit` and `technical-seo-fix` are referenced but not modified.
- [ ] Run targeted verification: parser test, blueprint call reference test, `bun run contracts:verify`, and, if time permits, `bun run framework:verify`.

## Rebuttal Addendum

Claude's implementation position is mostly additive to Codex's position, not a competing execution path. I would merge several of Claude's discoveries into the implementation brief: the root sentinel frame write must stamp `_schema_version: "1.1.0"` because older stamped state documents enter compatibility mode with warnings and skip the new field checks; the real new-sentinel seed is `.claude/workflow/.spec-template/orchestrator/state.md`, not only the prose template; call-reference verification should enforce `skill: manual` in addition to target resolution, no nesting, and no parallel mixing; and each builder edit needs three coordinated touches: frontmatter, the numbered phase table, and Phase Contracts rows. `.claude/hooks/validation/validate-yaml-frontmatter.ts`; `.claude/workflow/.spec-template/orchestrator/state.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workflow/scripts/contracts-verify.ts`

The strongest correction to my independent position is the schema-version stamp. I already called for the root schema bump and template updates, but Claude is right that the runbook must also say: when opening `blueprint_call`, rewrite the root sentinel with `_schema_version: "1.1.0"` and the frame in the same operation. Without that, live projects that still carry `_schema_version: "1.0.0"` would validate under compatibility mode exactly when the new frame most needs validation. `.claude/hooks/validation/validate-yaml-frontmatter.ts`; `.claude/schemas/state-root.schema.yaml`

I also accept the manual-shape verifier as load-bearing. The planning decision says call phases are ordinary manual-shaped phases; if `invokes_blueprint` appeared on a skill phase, posttool skill advancement could move the caller while the runbook is trying to manage the excursion. This should be a static verifier failure, not a prose-only rule. `.claude/hooks/posttool/posttool-core.ts`; `.claude/hooks/infrastructure/phase-actor.ts`

The place I would refine Claude's argument is `ParsedPhase`. I still recommend adding `invokes_blueprint?: string` to `ParsedPhase` and `parseBlueprintPhases()`, but the implementation brief should justify it as verifier/parser reuse, not as a runtime runbook trigger. The Runbook Trigger Map is prose for the orchestrator to follow; the deterministic consumer is the test/verify lane modeled after browser pack reference checks. Framing the change this way keeps it inside the approved non-goal: no hook advancement path, no hook enforcement decision path, and no new runtime phase kind. `.claude/workflow/orchestrator.md`; `.claude/hooks/tests/test-blueprint-pack-refs.ts`; `.claude/hooks/infrastructure/phase-actor.ts`

I would also soften the "scope ruling" language. The implementation plan should explicitly name both small scope additions - the inert `ParsedPhase` carry-through and the one-line `admin-activate-workspace` preservation instruction - but they are not a user-level fork. They are the smallest way to satisfy already-approved dependencies: field-preserving root-sentinel writes and DRY verifier coverage. A raw YAML reparse in the call-reference test would be more divergent than the `ParsedPhase` field, and leaving `admin-activate-workspace` silent about preserving unrelated sentinel fields would leave the top frame-preservation risk as operator memory. `.claude/skills/admin-activate-workspace/SKILL.md`; `.claude/hooks/tests/test-blueprint-pack-refs.ts`

Synthesis should therefore adopt a merged execution plan: schema first; root `.spec-template` seed plus frame-write stamp; `ParsedPhase` carry-through plus parser-field tests; a new `test-blueprint-call-refs.ts` wired into `hooks:selftest` for pattern, target resolution, no nesting, no parallel mixing, and manual-shape; runbook plus startup rule; `admin-activate-workspace` preservation wording; then the three builder tails with numbered table rows and Phase Contracts rows. This remains a docs/schema/verify implementation, not a hook behavior implementation. `package.json`; `.claude/workflow/orchestrator/startup.md`; `.claude/workflow/orchestrator.md`

## Addendum Log

- 2026-06-11: Codex wrote the initial independent implementation position from the placeholder implementation brief, the approved planning decision, and the grounded workflow/schema/code surfaces.
- 2026-06-11: Codex wrote the implementation rebuttal addendum, adopting Claude's schema-version stamp, real root sentinel template, manual-shape verifier, and three-touch builder edit discoveries while keeping the `ParsedPhase` change justified as verifier/parser reuse rather than runtime hook behavior.
