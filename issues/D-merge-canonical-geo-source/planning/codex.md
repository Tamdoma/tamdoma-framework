# Position

The brief is pointing at the right root cause: link-inventory data that already exists in `navigation-spec-v1` must not be re-requested from writers or re-invented by section components. Tamdoma already treats `.claude/` skills as the framework engine, `.spec/` deliverables as project truth, and phases as skill-owned handoff steps, so this issue should make the canonical-source contract explicit at the composition and build boundaries instead of adding a separate runtime path (`.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`).

I agree with the brief's core direction, with two important refinements:

1. `navigation-spec-v1` should be the first canonical source for grouped navigation-derived link inventories, not a generic replacement for all route knowledge. The current schema already preserves dropdown groups, mega-menu categories, footer columns, CTA intent, mobile strategy, and label fidelity, while the SAB IA guidance says service areas are modeled at parent geo level and category groupings may exist only in `navigation.md`, not as standalone pages (`.claude/skills/design-create-compositions/kit/contracts.md`, `.claude/skills/arch-create-ia/subroutines/mapping/sab-service-areas.md`).
2. The implementation should reuse the existing composition vocabulary and composition coverage lanes. `composition-validator` already emits `_vocabulary-manifest.json` as the single authoritative vocabulary artifact for downstream `dev-build-astro`, and `verify-composition-coverage.js` is already the strict render-coverage gate, so canonical data-source bindings should extend those surfaces rather than introduce another registry (`.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`, `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`).

I would not let this remain a documentation-only rule. The original failure mode was silent suppression at render time. The planning outcome should require hard gates in composition validation, content extraction, writer unit-spec extraction, and the existing composition coverage verifier.

# Recommended Direction

Adopt the plan's `dataSource` concept, but make it a narrow additive section binding with one initial source and named projections:

```json
{
  "dataSource": {
    "kind": "canonical",
    "source": "navigation-spec-v1",
    "projection": "county-grouped-cities"
  }
}
```

For `composition-v1`, a section should have exactly one data lane: `content_source` for writer-authored content, or `dataSource` for canonical data. For `template-composition-v1`, a content-area section should have exactly one data lane: `content_mapping` for writer-authored content, or `dataSource` for canonical data. The current validator hard-requires `content_source` or `content_mapping`, so the implementation plan must explicitly update Gate 4, Gate 7, and downstream coverage checks to understand `dataSource` as a valid non-writer lane (`.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`).

Put projection derivation in `dev-build-astro/subroutines/phases/content-extraction.md` immediately after navigation extraction and parity verification, before page-parallel extraction begins. That keeps shared canonical data in the existing single-writer pre-pass that already produces `src/data/shared/navigation.json` and already forbids page workers from rewriting shared navigation artifacts (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`). The projection files should live under `src/data/shared/<projection>.json`, matching the current shared-data placement pattern without creating page bundles or template-level aggregates (`.claude/skills/dev-build-astro/libraries/content-separation-patterns.md`).

Extend `_vocabulary-manifest.json` rather than creating a second manifest. The manifest can keep the current `sections` shape for writer-backed content and add a canonical-source entry for `dataSource` sections, or carry a sibling `dataSources` map keyed by composition section identity. The important part is that `dev-build-astro` and `verify-composition-coverage.js` can deterministically prove every declared canonical projection has a produced dataset and a consumer. The framework already states that downstream skills validate against the composition validator's manifest rather than producing their own competing vocabulary data (`.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`, `.claude/skills/dev-build-astro/kit/contracts.md`).

Keep writer-side refusal, but avoid a field-name-only heuristic. `write-content/prep/extract-unit-specs.md` should derive canonical entity sets from IA/navigation inputs and refuse unit-spec instructions that ask writers to enumerate those same link inventories. It should still allow editorial framing fields such as headlines, intros, local proof, CTAs, and prose because `write-content` owns copy, not website structure or URL hierarchy (`.claude/skills/write-content/SKILL.md`, `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`).

The plan should also correct the Phase Contracts state before synthesis or implementation. The brief says the relevant blueprints already carry advisory rows for `composition-maps` to `development-data-extraction`, but the live advisory tables in the checked blueprints are empty. If this issue wants Phase Contracts coverage now, implementation must add those advisory rows first, then promote them to blocking after the runtime gate lands. The allowed `skill-gate-script` and `blocks_at_kind: skill-gate-script` pairing is valid according to the verifier matrix (`.claude/workflow/scripts/contracts-verify.ts`).

# Risks

- **Manifest blind spot:** If `dataSource` bypasses `_vocabulary-manifest.json`, `dev-build-astro` may produce projection files while the coverage verifier still only understands writer-backed `content_source` and `content_mapping` sections. That recreates the original silent omission class under a new name.
- **Over-broad canonical source claim:** Declaring nav spec as the source for every possible route list would blur it with IA page inventory. Use nav spec for semantically grouped link inventories and explicit navigation/footer groupings; use IA page inventory only for flat route coverage where grouping is irrelevant.
- **Validator timing:** Composition validation can prove the nav spec exists and a projection name is allowed, but build-time extraction must prove the generated projection dataset is non-empty. Splitting those checks prevents the composition skill from pretending to know build output that only `dev-build-astro` can create.
- **Writer false positives:** A simple scan for words like `cities` or `services` could block legitimate prose guidance. The refusal should target structured enumeration fields or section requirements that duplicate canonical navigation entities, not ordinary editorial mentions.
- **Phase Contracts drift:** The planning brief currently describes advisory rows that are not present in the live blueprint tables. Leaving that mismatch unresolved would make the implementation plan claim a governance state the repository does not actually have.

# Simpler Alternative

The smallest safe path is not to introduce projection files yet. It would let section components import `src/data/shared/navigation.json` and slice it locally. That would be fewer documentation edits, but I do not recommend it as the main plan because it moves data-shaping logic into components, weakens the existing component-props model, and makes non-empty projection verification harder to centralize.

If synthesis needs a narrower first milestone, take one projection only:

- Add `dataSource` support for `navigation-spec-v1` with `projection: "county-grouped-cities"`.
- Produce only `src/data/shared/county-grouped-cities.json`.
- Update composition validation, content extraction, writer refusal, and coverage verification for that one projection.
- Document the extension point but do not implement `flat-link-list` or `category-grouped-services` until a concrete consumer lands.

That narrower milestone still fixes the seed failure class and exercises the full contract without over-designing the projection vocabulary.

# Checklist

- [ ] Resolve the live Phase Contracts mismatch: either add advisory rows to the four named blueprints during implementation or remove the claim that they already exist.
- [ ] Update `design-create-compositions/kit/contracts.md` so `dataSource` is a valid section data lane and is mutually exclusive with writer-backed `content_source` or `content_mapping`.
- [ ] Update `composition-validator.md` Gate 4 so canonical-source sections pass structural validation without writer content fields.
- [ ] Update `composition-validator.md` Gate 5 or a new Gate 8 to validate `navigation-spec-v1` projection declarations against the nav spec, including empty or missing nav nodes.
- [ ] Extend `_vocabulary-manifest.json` output so canonical-source sections are visible to `dev-build-astro` and the coverage verifier.
- [ ] Extend `content-extraction.md` after nav parity verification to emit declared canonical projection datasets in `src/data/shared/`.
- [ ] Extend `verify-composition-coverage.js` so canonical-source sections require a generated dataset and are excluded from writer-content orphan checks.
- [ ] Update `write-content/prep/extract-unit-specs.md` to refuse structured writer enumeration fields that duplicate canonical navigation entities.
- [ ] Document the rule in `.claude/docs/canonical-data-sources.md`, link it from `reference-index.md`, and add the short vocabulary note to `framework-overview.md` and `llm-context.md`.
- [ ] Keep the initial projection vocabulary minimal unless synthesis confirms each projection has a concrete consumer and verifier path.

## Rebuttal Addendum

Claude's position is correct on the governance shape but too narrow for this planning phase. I agree that this sibling should remain a kept sibling with advisory Phase Contracts until the runtime owner exists, and I agree that the eventual blocking row shape should use `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` as evidence, because the verifier matrix accepts that pairing for skill-local gate scripts (`.claude/workflow/scripts/contracts-verify.ts`).

The gap is that Claude treats the Phase Contracts row as the main planning decision. The brief's decision trigger asks the consultants to settle the actual runtime ownership: which surfaces own the wiring, where the verifier rule lives, and where the canonical-source contract is documented. Phase Contracts can record that promise, but they do not by themselves decide whether `dataSource` belongs in composition JSON, whether derived datasets belong in `dev-build-astro`, or whether writer-side enumeration refusal belongs in `write-content`. Tamdoma's phase model routes work through skills and subroutines, so the plan still needs concrete skill-owned execution boundaries, not only a blueprint row (`.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`).

I also disagree with phrasing the current blueprint state as already carrying the advisory row. The live advisory tables in the four named blueprints are empty for this issue, so synthesis should preserve the concept but correct the tense: implementation must add the advisory rows, or the planning brief must stop saying they already exist. `contracts:verify` can validate row shape once the rows exist, but it cannot make an absent advisory row true after the fact (`.claude/workflow/scripts/contracts-verify.ts`).

Where Claude is strongest is the promotion criterion. The row should remain advisory until the same implementation pass lands all three runtime pieces: `dataSource` validation, derived-dataset generation, and writer-side canonical-source refusal. Promoting earlier would make the Phase Contracts table claim an enforcement owner before the enforcement surface can actually catch the original silent-suppression failure. That would conflict with the framework rule that cross-phase promises in blueprints must be declared and owned by an existing enforcement layer before downstream phases rely on them (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

My synthesis recommendation is therefore: keep Claude's advisory-to-blocking Phase Contracts lane, but make it subordinate to the runtime plan. The merged plan should explicitly choose the `dataSource` section field, `dev-build-astro` single-writer projection generation, `composition-validator` structural coherence, `verify-composition-coverage.js` render/data proof, and `write-content` unit-spec refusal. Then add or promote the blueprint rows only at the point where those enforcement surfaces exist.

## Rebuttal Of Rebuttal Addendum

Claude's rebuttal is mostly convergence, and I would carry several of its refinements into synthesis. In particular, the verifier should prove both sides of the canonical projection contract: every `dataSource` section must resolve to a generated dataset, and every generated canonical projection dataset produced for a declared section must have at least one consuming section. That second check belongs in the existing `composition-coverage` gate because the gate is already the blocking authority for section/data/component render coverage (`.claude/skills/dev-build-astro/verification-gates.json`, `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`).

I would narrow that orphan-dataset rule to declared canonical projection outputs, not every shared navigation artifact under `src/data/shared/`. `navigation.json` is a shared base artifact with broader framework meaning, while projection files such as `county-grouped-cities.json` are derived because composition sections asked for them. The verifier should fail orphan derived projection files that came from `dataSource` declarations; it should not turn general shared data into page-section inventory by implication (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`).

I only partially accept Claude's proposed `_component-map.json` `acceptedProjections` requirement. The risk Claude names is real: a projection can be generated correctly and still bind to a component whose Props cannot consume that shape. But making `acceptedProjections` the primary manually maintained contract duplicates the existing component Props lane and invites drift. `dev-build-astro` already inspects the target component Props interface and produces typed data matching those Props; when Props are novel, it creates a project-local parser instead of guessing (`.claude/skills/dev-build-astro/kit/contracts.md`). The better rule is: Gate 8 must prove projection-to-component compatibility, with component Props as the source of truth and optional component-map metadata only where Props cannot express or expose the projection contract. If implementation adds `acceptedProjections`, it should be generated or validated against Props, not become a second hand-authored schema.

The same scoping concern applies to the minimum-two-projections proposal. A second projection is useful as a vocabulary stress test, but requiring two runtime projection implementations before a second concrete consuming section exists expands the issue beyond the reported failure. The seed failure is a county-grouped city inventory suppressed by writer-side sourcing; one full projection through composition validation, manifest output, build extraction, typed component binding, writer refusal, and coverage verification exercises the entire enforcement chain. Synthesis can require projection vocabulary and test fixtures to prove the model is not hard-coded to one shape, but it should not force a second production dataset unless the plan names an existing consumer and owner for it.

So my final disagreement with Claude is not about the need for stronger checks. It is about where truth should live. Projection compatibility should be proven at the typed component/data boundary rather than by a parallel component-map list, and projection variety should be proven by contract tests unless a second live consumer is in scope. Carry Claude's two-sided verifier check forward; keep the implementation milestone focused on the canonical county-grouped-cities path unless synthesis can point to a real second consumer.

## Addendum Log

- Placeholder file created during issue ingestion from the seed report `issues/P-draft-canonical-geo-source.md`.
- 2026-05-22: Codex independent planning position written from `planning/plan.md` and live framework surfaces, without reading the peer consultant file.
- 2026-05-22: Codex rebuttal written against Claude's independent planning position only; Claude rebuttal addendum was not read.
- 2026-05-22: Codex rebuttal-of-rebuttal written against Claude's planning rebuttal addendum after explicit user request for deeper debate.
