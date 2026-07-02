# Position

Codex's implementation position is to keep the change inside the existing extension verification gate and its two runtime-contract docs, with no new schema, hook, manifest field, activation mode, or parallel verification mechanism. The current `implementation/plan.md` is still scaffold-level, but the approved planning synthesis is specific enough to drive implementation planning: one `merge-conflict` check, one provenance-tracking merge simulation, identical-value `inputs` dedupe, differing-value `inputs` failures, and exact duplicate `subroutines` failures. `issues/open/extension-merge-verification/planning/plan.md`

The live verifier is already centralized in `.claude/hooks/tests/test-extension-verify-gates.ts`: it reads extension registry manifests, lists blueprints, validates attach points, validates extension docs/contracts, checks phase subroutines, checks contributed subroutine existence, sorts a single `ExtensionVerifyFinding[]`, and runs both fixture and production-registry tests. `.claude/hooks/tests/test-extension-verify-gates.ts`

The smallest correct implementation is to extend that same file's parsed `BlueprintPhase`, add one collector beside the existing collectors, and expand the existing fixture corpus under `.claude/hooks/tests/fixtures/extension-verify-gates/`; moving this into a new verifier module would add indirection before there is enough reuse to justify it. `.claude/hooks/tests/test-extension-verify-gates.ts`

The docs currently diverge from the planning decision: `extension-composition.md` still says to halt on any `inputs` key collision, and `extensions.md` still says colliding input keys are composition errors; implementation must update both docs in the same change as the verifier so the runtime contract and `framework:verify` agree. `.claude/workflow/orchestrator/extension-composition.md`; `.claude/docs/extensions.md`

# Recommended Direction

Implement in this order:

1. Extend `BlueprintPhase` in `.claude/hooks/tests/test-extension-verify-gates.ts` to retain `inputs?: Record<string, unknown>` and `subroutines?: string[]` from blueprint frontmatter. The parser already uses `extractFrontmatter`, `isRecord`, and typed `.map()` filters; keep that style and avoid adding broad guards beyond the boundary parse. `.claude/hooks/tests/test-extension-verify-gates.ts`
2. Add `merge-conflict` to `ExtensionVerifyCheck`, keeping `ExtensionVerifyFinding` shape unchanged; encode source/provenance in `field`, `reason`, `blueprint`, `phase`, `skill`, and `subroutine` rather than adding new fields. `issues/open/extension-merge-verification/planning/plan.md`
3. Add a single `mergeConflictFindings(root, registry.extensions, blueprints)` collector. For each blueprint, derive the blueprint-wide ordered union of registered offered extension ids from all `extension_points[]`, then for each phase seed an accumulator from the phase's own `inputs` and `subroutines[]`, walk offered extensions in that order, and walk each matching `contributions[]` entry in manifest order. `.claude/workflow/orchestrator/extension-composition.md`
4. For `inputs`, compare YAML-parsed values structurally. `Bun.deepEquals` exists at runtime and is typed in the installed Bun definitions, so use `Bun.deepEquals(previous.value, next.value, true)` unless `bun run hooks:typecheck` rejects the use in this file. `node_modules/bun-types/bun.d.ts`; `package.json`
5. For `subroutines`, use exact string identity only. A duplicate final entry is always a blocking `merge-conflict` finding, whether the prior owner is the phase, another extension, or an earlier contribution from the same extension. `.claude/workflow/orchestrator/extension-composition.md`
6. Add focused fixtures to the existing corpus: six red cases for phase/extension, extension/extension, and self-conflict across `inputs` and `subroutines`, plus one green `pass-input-dedupe` case for identical parsed values. `.claude/hooks/tests/fixtures/extension-verify-gates/`
7. Update `extension-composition.md` Contribution Merge and Forward Verification Handoff, and update `extensions.md` Contribution Merge, so both docs state that identical parsed `inputs` values dedupe cleanly while differing values halt. `.claude/workflow/orchestrator/extension-composition.md`; `.claude/docs/extensions.md`

# Risks

- The current implementation brief is not execution-grade yet; synthesis should rewrite `implementation/plan.md` before `implement-issue` runs so the shared contract is not hidden only in consultant files. `issues/open/extension-merge-verification/implementation/plan.md`
- `readBlueprint` currently discards `inputs` and `subroutines`, so a partial implementation that adds conflict logic without expanding `BlueprintPhase` would miss phase-vs-extension collisions. `.claude/hooks/tests/test-extension-verify-gates.ts`
- Pairwise extension checks would be easier to write but easier to get subtly wrong: the runtime contract is ordered merge simulation, and the verifier should mirror that accumulator shape. `.claude/workflow/orchestrator/extension-composition.md`
- `Bun.deepEquals` is typed with `any` parameters; keep the untyped surface contained at the one equality call, and do not let that loosen surrounding verifier types. `node_modules/bun-types/bun.d.ts`
- Fixture sprawl is the main maintainability risk. Prefer a few compact fixture roots whose assertions prove the conflict class and provenance, rather than a large matrix that re-tests existing attach-point and schema behavior. `.claude/hooks/tests/test-extension-verify-gates.ts`

# Simpler Alternative

The simpler alternative is to keep the current scaffolded implementation brief and only add documentation wording, but that would leave `framework:verify` unable to catch the planned failure mode and would preserve the mid-walk halt risk the issue exists to remove.

A narrower verifier-only alternative is to check just phase-vs-extension conflicts, but that misses the operator-locked blueprint-wide extension-pair scope and self-conflict scope. The approved planning decision requires the full accumulator because selected extensions merge by target phase after selection, not only at one attach point. `issues/open/extension-merge-verification/planning/plan.md`; `.claude/workflow/orchestrator/extension-composition.md`

# Checklist

- [ ] During implementation synthesis, rewrite `implementation/plan.md` from scaffold into an execution-grade plan before execution begins. `issues/open/extension-merge-verification/implementation/plan.md`
- [ ] In `.claude/hooks/tests/test-extension-verify-gates.ts`, extend `BlueprintPhase` and `readBlueprint` to preserve phase `inputs` and `subroutines`.
- [ ] Add `merge-conflict` to `ExtensionVerifyCheck` with no `ExtensionVerifyFinding` shape change.
- [ ] Implement one provenance accumulator per blueprint phase: seed from phase material, then walk the blueprint-wide ordered offered extension set and matching manifest contributions.
- [ ] Emit differing-value `inputs` collisions with prior owner and current contributor in `reason`; emit nothing for identical parsed values.
- [ ] Emit exact duplicate `subroutines` collisions with prior owner and current contributor in `reason`.
- [ ] Add red fixtures for all six conflict classes and one green identical-value-dedupe fixture under `.claude/hooks/tests/fixtures/extension-verify-gates/`.
- [ ] Assert both finding counts and provenance-bearing `reason` content in `.claude/hooks/tests/test-extension-verify-gates.ts`.
- [ ] Update `.claude/workflow/orchestrator/extension-composition.md` Contribution Merge and Forward Verification Handoff.
- [ ] Update `.claude/docs/extensions.md` Contribution Merge.
- [ ] Run `bun .claude/hooks/tests/test-extension-verify-gates.ts`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run hooks:verify`.
- [ ] Review `git --no-pager diff` for scope: no schema, hook, manifest-field, activation-mode, splice-order, or runtime-state changes.

## Rebuttal Addendum

Claude's implementation position improves the execution plan in three concrete ways, and Codex should carry those into synthesis rather than defend the first-pass wording.

First, Claude is right that the `hooks:typecheck` condition around `Bun.deepEquals` is the wrong gate for this file. `hooks:typecheck` runs `tsc --noEmit -p tsconfig.hooks.json`, and that config excludes `.claude/**/tests/**`, while `hooks:selftest` directly runs `.claude/hooks/tests/test-extension-verify-gates.ts` under Bun. `package.json`; `tsconfig.hooks.json`; `.claude/hooks/tests/test-extension-verify-gates.ts`

The synthesis should therefore say "use `Bun.deepEquals` directly" rather than "use it if typecheck accepts it." The predicate exists in the installed Bun type surface and the runtime behavior matches the planning requirement: object key order is ignored, array order matters, scalar equality is strict, and null differs from absence. `node_modules/bun-types/bun.d.ts`; `package.json`

Second, Claude's fixture warning is material. The existing verifier combines schema, attach-point, Phase Contracts, phase-subroutine, and contribution-subroutine findings in one sorted result, so a merge-conflict fixture with missing subroutine files or invalid extension docs would prove less than the issue needs. Red fixtures should be conflict-only fixtures with valid `extension.yaml`, valid `extension.md` Phase Contracts, and real target-skill subroutine files whenever subroutines are referenced. `.claude/hooks/tests/test-extension-verify-gates.ts`; `.claude/hooks/tests/fixtures/extension-verify-gates/`

Third, Claude's skip-contract shape fits the existing verifier better than inventing a new prevalidation lane. `attachPointFindings` already owns missing or malformed extension ids, and `contributionSubroutineFindings` already owns nonexistent `target_phase` findings for attaching blueprints; `mergeConflictFindings` should skip those unresolved cases and only evaluate conflicts where both the blueprint phase and registered extension contribution are known. `.claude/hooks/tests/test-extension-verify-gates.ts`

One refinement for synthesis: the production-registry precheck should remain a verification item, but the current live fixture proof is not obviously conflicting. The blueprint phase `fixture-final-check` declares `verify/render-coverage`, while the extension contributes `verify/invariant-adherence` and `fixture_evidence_path`, so the planned collector should keep the current production registry green unless another extension/blueprint pair introduces a real conflict. `.claude/workspaces/global/blueprints/fixture-extension-proof.md`; `.claude/extensions/fixture-extension-proof/extension.yaml`

Net result: keep the original single-collector, no-new-fields direction, but rewrite the execution plan to adopt Claude's sharper test reality: Bun runtime execution is the real gate for this verifier file, fixtures must isolate `merge-conflict`, and the collector should reuse the verifier's existing ownership boundaries for invalid ids and missing target phases.

## Addendum Log

- 2026-07-02: Placeholder file created during issue import.
- 2026-07-02: Codex independent implementation position written from implementation brief, approved planning synthesis, and live verifier/docs grounding; Claude implementation position not read.
- 2026-07-02: Codex rebuttal accepted Claude's typecheck-gate correction, fixture-isolation requirement, and existing skip-contract reuse; recommended carrying those into implementation synthesis.
