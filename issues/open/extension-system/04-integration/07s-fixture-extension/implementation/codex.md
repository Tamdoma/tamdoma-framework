# Position

Codex's implementation position is to execute the approved planning synthesis as a fixture-only integration proof, while treating the current `implementation/plan.md` body as stale scaffold that implementation synthesis must hydrate before `I-ready`. The implementation should create exactly one registry-resident extension definition and one non-underscore global fixture blueprint; the live registry loader already treats `.claude/extensions/<id>/extension.yaml` plus `extension.md` as the production extension unit, and the global workspace is already present without any real blueprint beyond `_template.md` (`.claude/hooks/infrastructure/extension-registry.ts`, `.claude/extensions/README.md`, `.claude/workspaces/global/manifest.yaml`, `.claude/workspaces/global/blueprints/_template.md`).

The key implementation constraint is that this leaf proves composition without implementing composition. The runbook defines the effective sequence as a pure derivation from blueprint, registry, and selected state, and explicitly forbids persisting a composed sequence or adding a second runtime lane (`.claude/workflow/orchestrator/extension-composition.md`).

# Recommended Direction

Build the smallest valid fixture pair:

- `.claude/extensions/fixture-extension-proof/extension.yaml` with `id: fixture-extension-proof`, `version: "1.0.0"`, `activation_mode: insert-or-skip`, `nesting: forbidden`, one inserted `test-verify` phase, and one contribution targeting the downstream fixture blueprint phase. The manifest fields, id pattern, required arrays, phase shape, and contribution shape are already defined by the extension schema (`.claude/schemas/extension.schema.yaml`).
- `.claude/extensions/fixture-extension-proof/extension.md` with the rationale, the `test-verify` choice, the no/yes/resume worked derivation, and a `## Phase Contracts` / `### Coverage` table. Because the plan intentionally keeps exactly one inserted extension phase, classify that phase with one self-contained coverage row rather than adding a second phase just to satisfy the parser; the coverage-only verifier only checks that manifest phase names are classified and known (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`, `.claude/hooks/tests/test-extension-verify-gates.ts`).
- `.claude/workspaces/global/blueprints/fixture-extension-proof.md` as the proof blueprint. Its frontmatter should follow the global template, define a tiny baseline phase list, expose one `extension_points[]` entry after a real baseline phase, and include one downstream `test-verify` target phase that owns `verify/render-coverage`; blueprint `extension_points` are top-level frontmatter fields whose `after_phase` and `extension_ids` references are verified by the extension gate (`.claude/schemas/blueprint.schema.yaml`, `.claude/workspaces/global/blueprints/_template.md`, `.claude/hooks/tests/test-extension-verify-gates.ts`).
- Use `test-verify` throughout. The downstream target's own subroutine should be `verify/render-coverage`, and the extension contribution should append `verify/invariant-adherence` plus one neutral input key such as `fixture_evidence_path`; both subroutine files exist on disk and are accepted by the resolver used by the extension verification test (`.claude/skills/test-verify/subroutines/verify/render-coverage.md`, `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md`, `.claude/hooks/tests/test-extension-verify-gates.ts`).

Record the worked proof inside `extension.md` instead of shipping a derivation helper. The proof should list the baseline phase sequence, the "no selection" unchanged result, the selected `selected_extension_ids: [fixture-extension-proof]` state, the derived "yes" sequence with the inserted phase after the attach point, the downstream handoff subroutine order `[verify/render-coverage, verify/invariant-adherence]`, the contributed input key, and the resume re-derivation from blueprint plus state alone (`.claude/workflow/orchestrator/extension-composition.md`, `.claude/docs/extensions.md`).

Do the docs sweep in the same change: add one `extension` concept entry in `framework-overview.md` and `concepts.md`, correct the README's empty-registry sentence once the fixture directory exists, and add reference-index rows only for the new extension files and the new global fixture blueprint. `reference-index.md` already indexes the existing extension docs, schema, registry, composition runbook, verifier, and fail corpus, so touching those existing rows would be noise unless their descriptions become stale (`.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/concepts.md`, `.claude/extensions/README.md`).

# Risks

- The current implementation brief is not an execution contract yet; if synthesis does not rewrite it from the planning decision, an implementer could miss the fixture name, global placement, or proof-form constraints even though lifecycle is already in `I-draft`.
- A tempting but wrong implementation would add a reusable composition helper to make the proof executable. That would violate the runtime contract, because composition is derived when needed and never persisted or exposed as a new lane (`.claude/workflow/orchestrator/extension-composition.md`).
- A one-phase extension creates an awkward Phase Contracts row. The safe handling is to make the row explicitly verifier-facing and self-contained, then validate it through `bun .claude/hooks/tests/test-extension-verify-gates.ts`; adding a second inserted phase would violate the planning decision's "one inserted phase" proof shape (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`, `.claude/hooks/tests/test-extension-verify-gates.ts`).
- The docs change can easily over-teach. Keep `extensions.md` as the authoring contract and add only the single new concept name, `extension`, to the overview/glossary surfaces (`.claude/docs/extensions.md`, `.claude/docs/framework-overview.md`, `.claude/docs/concepts.md`).

# Simpler Alternative

The simpler implementation is also the recommended one: no optional derivation assertion, no new proof script, and no helper API. Rely on the production-clean extension verifier inside `framework:verify`, the existing red fixture corpus under `06s`, and the concrete worked derivation in `extension.md` (`.claude/hooks/tests/test-extension-verify-gates.ts`, `.claude/hooks/tests/fixtures/extension-verify-gates/`, `.claude/workflow/orchestrator/extension-composition.md`).

If synthesis elects to add the optional assertion anyway, keep it non-exported and fixture-scoped beside `test-extension-verify-gates.ts`; it must assert only the worked fixture derivation and must not introduce reusable composition code (`.claude/hooks/tests/test-extension-verify-gates.ts`, `.claude/workflow/orchestrator/extension-composition.md`).

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis so it no longer says "Pending planning synthesis" and instead carries the concrete fixture-extension execution contract.
- [ ] Add `.claude/extensions/fixture-extension-proof/extension.yaml` with one inserted `test-verify` phase and one downstream contribution.
- [ ] Add `.claude/extensions/fixture-extension-proof/extension.md` with rationale, Phase Contracts coverage, and the exact no/yes/resume worked derivation.
- [ ] Add `.claude/workspaces/global/blueprints/fixture-extension-proof.md` as a non-underscore fixture blueprint with one attach point and one downstream `test-verify` target.
- [ ] Use existing subroutines only: `verify/render-coverage` and `verify/invariant-adherence`.
- [ ] Correct `.claude/extensions/README.md` so it no longer claims the registry has no resident definitions.
- [ ] Add exactly one `extension` concept to `.claude/docs/framework-overview.md` and `.claude/docs/concepts.md`, linking to `.claude/docs/extensions.md`.
- [ ] Add `.claude/docs/reference-index.md` rows only for the new fixture files.
- [ ] Run `bun .claude/hooks/tests/test-extension-verify-gates.ts` for the narrow extension gate.
- [ ] Run `bun run framework:verify` for the full green proof.
- [ ] Do not edit live non-fixture blueprints, duplicate the `06s` fail corpus, add a composition helper, persist a composed sequence, or create a second runtime lane.

## Rebuttal Addendum

Claude is right to elevate the coverage-table shape as the one implementation-phase fork. The live verifier does not merely require `extension.md` to exist; it parses `## Phase Contracts` / `### Coverage`, maps rows to the manifest's inserted `phases[]`, and fails any inserted phase that is not classified (`.claude/hooks/tests/test-extension-verify-gates.ts`, `.claude/hooks/infrastructure/phase-contracts-coverage.ts`). The docs also describe this as coverage for extension-internal phase boundaries, not just a decorative phase inventory (`.claude/docs/extensions.md`, `.claude/extensions/README.md`).

Where I differ is on what that evidence forces. The parser accepts a one-phase self-classification because it only checks membership and classification presence; it does not reject equal `produced_by` and `consumed_by` cells (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`). So the single inserted phase is technically valid and remains the smallest change that matches the planning checklist's literal "one `phases[]` entry" and "one inserted phase" wording (`issues/open/extension-system/04-integration/07s-fixture-extension/planning/plan.md`). If synthesis keeps the one-phase plan, it must call the coverage row a verifier-facing classification of the inserted phase, not an actual producer-to-consumer boundary.

That said, Claude's two-phase recommendation is the better implementation contract if we value the fixture as the durable example `08s-meta-create-extension` will regenerate against. The only green in-repo precedent uses two inserted phases with an honest `produced_by -> consumed_by` row, and mirroring that shape avoids teaching a self-referential Phase Contracts pattern just to preserve one manifest item (`.claude/hooks/tests/fixtures/extension-verify-gates/pass/.claude/extensions/quality-audit/extension.md`, `.claude/hooks/tests/test-extension-verify-gates.ts`). The cost is small: one additional inserted `test-verify` phase, no extra attach point, no extra contribution, no runtime helper, and no persisted composition lane.

My rebuttal position is therefore: adopt Claude's two-inserted-phase boundary during implementation synthesis, but make it an explicit synthesis change rather than a silent implementation drift. The synthesized `implementation/plan.md` should say the planning phrase "one inserted phase" is refined to "one minimal inserted extension boundary" with two ordinary `test-verify` phases solely to satisfy the coverage grammar honestly. All other Codex constraints stand unchanged: real registry placement, global non-underscore fixture blueprint, `test-verify` subroutines only, documented no/yes/resume derivation, `06s` red corpus referenced rather than copied, default-off optional derivation assertion, and no composition API or second runtime lane (`.claude/workflow/orchestrator/extension-composition.md`, `.claude/schemas/extension.schema.yaml`, `.claude/schemas/blueprint.schema.yaml`).

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-15: Codex independent implementation position written from the implementation scaffold, approved planning synthesis, and live extension verification surfaces.
- 2026-06-15: Codex implementation rebuttal written against Claude's independent implementation position; conceded the two-phase coverage-boundary refinement while preserving the fixture-only runtime constraints.
