# Position

Codex's independent implementation position is that this phase is implementable, but the implementation brief must be synthesized before execution because `implementation/plan.md` is still scaffold text while the approved `planning/plan.md` carries the real contract. The execution should stay narrow: complete the authorized structured blueprint bindings, prove the live producer-consumer scan clears, wire that scan into the existing hook selftest file, then run the existing schema and aggregate verification chain.

The root cause is not renderer behavior, producer output, or schema conformance. The live validator builds routing input from parsed blueprint phase `inputs` only, then reports `BLUEPRINT_KEY_MISSING` when a consumer input is absent from that structured map; prose handoff text is intentionally not accepted as binding evidence (`.claude/hooks/validation/validate-producer-consumer-bindings.ts`, `.claude/hooks/infrastructure/phase-actor.ts`, `.claude/hooks/tests/test-producer-consumer-bindings.ts`). A fresh live scan still reports 18 violations: `schema_recommendations_path` and `meta_mapping_path`, across local, national, and ecommerce, across the three consuming `dev-build-astro` phases.

The smallest correct patch is therefore to add the two already-declared path keys to the structured frontmatter `inputs:` maps for `development-data-extraction`, `development-component-build`, and `development-page-assembly` in the three website blueprints, using the exact prose handoff values already present near each blueprint's development handoff section (`.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`). After that, `scanLiveProducerConsumerBindings()` should return zero violations, and only then should the test file add a blocking live-scan assertion (`.claude/hooks/tests/test-producer-consumer-bindings.ts`).

# Recommended Direction

Use a two-edit implementation, ordered strictly.

First, repair the structured routing data in the three blueprints. Do not alter the prose handoff sections except if formatting is mechanically required by the structured insert. Do not change skill manifests, producer contracts, gate codes, renderer code, schema fixtures, or the blueprint parser.

Second, wire the already-exported live scan into the existing `test-producer-consumer-bindings.ts` custom test harness after a zero-violation dry-run. Extend the existing import from `validate-producer-consumer-bindings` to include `scanLiveProducerConsumerBindings`, then add one `test()` asserting `result.violations.length === 0` with the violations serialized in the assertion message. This keeps enforcement in `hooks:selftest`, which already flows through `hooks:verify` and `framework:verify` (`package.json`).

Verification should be the existing path: dry-run the live scan, run `bun .claude/hooks/tests/test-producer-consumer-bindings.ts`, run `bun run test:schema-conformance`, run `bun run hooks:typecheck`, and finish with `bun run framework:verify`. The schema-conformance self-test currently passes, so the known failing surface is the live routing-data scan rather than the schema fixture suite (`.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js`, `package.json`).

# Risks

- Wiring the blocking live scan before the blueprint edits will intentionally break `framework:verify` on the 18 current live violations.
- The implementation plan is still scaffold text; executing directly from it risks losing the approved planning constraints. The next synthesis must rewrite `implementation/plan.md` into an execution-grade contract before `implement-issue` runs.
- The blueprint edits are repetitive across nine phase entries. The main regression risk is inconsistent path spelling or adding only one of the two keys in one scope.
- A full `framework:verify` run may expose unrelated existing failures. If that happens, the implementation should report them as verification blockers, not broaden this issue into unrelated repair.

# Simpler Alternative

A smaller patch would add the structured blueprint keys and stop after a manual live-scan dry-run. I do not recommend that as the final implementation because the issue explicitly requires the unconsumed-deliverable gate to become durable; without the live assertion in `test-producer-consumer-bindings.ts`, the repo can regress back to prose-only binding while `framework:verify` still passes.

# Checklist

1. Rewrite `implementation/plan.md` during implementation synthesis so it inherits the approved planning decision and removes scaffold placeholders.
2. Add `meta_mapping_path` and `schema_recommendations_path` to `development-data-extraction`, `development-component-build`, and `development-page-assembly` in:
   - `.claude/workspaces/website/blueprints/local-business-website.md`
   - `.claude/workspaces/website/blueprints/national-brand-website.md`
   - `.claude/workspaces/website/blueprints/ecommerce-website.md`
3. Use these exact values from the existing prose handoffs:
   - `meta_mapping_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md`
   - `schema_recommendations_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/schema-recommendations.md`
4. Dry-run `scanLiveProducerConsumerBindings()` and require zero violations before wiring the test.
5. Add one live-scan test to `.claude/hooks/tests/test-producer-consumer-bindings.ts`; do not add a new script or harness.
6. Verify:
   - `bun .claude/hooks/tests/test-producer-consumer-bindings.ts`
   - `bun run test:schema-conformance`
   - `bun run hooks:typecheck`
   - `bun run framework:verify`

## Rebuttal Addendum

Claude's implementation position is technically aligned with the narrow path Codex recommended: add the two structured blueprint inputs first, confirm the live scan clears, and only then wire the scan into the existing producer-consumer selftest. I agree with that sequencing. It matches the validator's actual contract: `scanLiveProducerConsumerBindings()` derives routes from the three live website blueprints, passes parsed `phase.inputs` into `checkProducerConsumerBindings()`, and emits `BLUEPRINT_KEY_MISSING` on key absence rather than on path-value semantics (`.claude/hooks/validation/validate-producer-consumer-bindings.ts`). The current live scan still returns exactly 18 missing-key violations across the same two inputs, three scopes, and three consuming `dev-build-astro` phases.

The main correction is small but worth preserving for synthesis: the implementation should use the live blueprint frontmatter style as the patch reference, not only the synthetic fixture helper. The local blueprint already contains structured `inputs:` maps later in the same `phases:` array for analytics apply phases, with two-space nesting under the phase item and key/value pairs under `inputs:` (`.claude/workspaces/website/blueprints/local-business-website.md`). The fixture's `inputBlock()` confirms the parser accepts that shape, but the in-file analytics phases are the better style precedent for editing the three website blueprints (`.claude/hooks/tests/test-producer-consumer-bindings.ts`).

I also agree with Claude's placement warning for the live assertion. The existing test file mutates a synthetic workspace, then calls `restoreState()` and `resetWorkspaceCache()` before printing results; adding the live-scan test after that cleanup keeps the assertion aimed at the real `LIVE_BLUEPRINTS` instead of the synthetic setup (`.claude/hooks/tests/test-producer-consumer-bindings.ts`, `.claude/hooks/validation/validate-producer-consumer-bindings.ts`). That placement should be stated explicitly in the synthesized implementation plan.

The one process risk Claude does not foreground enough is that `implementation/plan.md` is still scaffold text. Claude's position is detailed enough to synthesize from, but it is not the execution authority. Before `implement-issue` runs, synthesis must rewrite `implementation/plan.md` so the approved planning decision, strict step order, exact target files, live-test placement, and verification commands live in the canonical execution brief.

## Addendum Log

- Scaffold created during series materialization from parent seed `issues/open/fix-upgrade-schema.md`.
- Codex independent implementation position written from the approved planning brief and live repo grounding. Position recommends the narrow structured-blueprint fix-forward, then wiring the live producer-consumer scan into the existing hook selftest path after a zero-violation dry-run.
- Codex implementation rebuttal written after reading Claude's independent implementation position only. Rebuttal accepts Claude's strict ordering, adds the live blueprint `inputs:` style precedent, and reiterates that `implementation/plan.md` must be synthesized before execution.
