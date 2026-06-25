# Position

Codex supports the planning brief's chosen direction: implement `meta-description-length` as a blocking `test-content-quality` rule over matched writer unit specs, with a hard failure only when `inputs.seo.description.length > 160`.

The important architecture point is that the writer markdown deliverable is not the right source of truth for this value. The writer unit-spec contract requires `inputs.seo.description`, while the emitted markdown artifact frontmatter does not carry a meta description, so the gate should validate the spec output that fed the writer instead of waiting for `dev-build-astro` to materialize page data later. `.claude/skills/write-content/kit/contracts.md`; `.claude/skills/write-content/kit/templates.md`; `.claude/skills/dev-build-astro/kit/pattern-page-data.template.json`

The smallest host-fitting implementation is to reuse the existing content-quality runner and its unit-spec index. `runContentQuality` already builds `specIndex` before proper-noun and content-depth validation, and `content-depth-core.ts` already owns unit-spec parsing and output-relative matching, so the meta-description check should extend that path rather than create a parallel parser or a separate test skill. `.claude/skills/test-content-quality/scripts/content-quality-core.ts`; `.claude/skills/test-content-quality/scripts/content-depth-core.ts`; `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md`

I would treat the optional-to-required `unit_specs_path` change as deliberate, not incidental. The current runner explicitly allows omitted unit specs and falls back for content-depth, but this issue's acceptance criteria require mandatory spec coverage for every deliverable. That means implementation must update the runner contract, tests, and all website blueprint handoff surfaces together so the new invariant is not only enforced in code but reachable in normal workflows. `.claude/skills/test-content-quality/SKILL.md`; `.claude/skills/test-content-quality/scripts/content-quality-core.ts`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`

# Recommended Direction

Implement the rule in the existing content-quality pipeline:

- Promote `ContentQualityHandoff.inputs.unit_specs_path` from optional to required, resolving it in `readHandoff` or an explicit resolver so preflight and validation halt with `MISSING_INPUT` before any success-shaped report can be written. `.claude/skills/test-content-quality/scripts/content-quality-core.ts`
- Extend `UnitSpec` and `UnitSpecCandidate` with `inputs.seo.description` while preserving the existing `target_word_count`, `content_origin`, and `output_relpath` parsing behavior. `.claude/skills/test-content-quality/scripts/content-depth-core.ts`
- Add a pure helper that resolves the matched spec for a content file and returns either the spec or a specific halt for missing coverage; reuse it for the new length rule and avoid weakening proper-noun/content-depth behavior. `.claude/skills/test-content-quality/scripts/content-depth-core.ts`
- Add `validateMetaDescriptionLength` as a blocking violation producer, using `rule: 'meta-description-length'`, the matched `output_relpath`, the actual character count, and the 160 ceiling in evidence. `.claude/skills/test-content-quality/scripts/content-quality-core.ts`
- Add `meta-description-length` to each file report's `checked_rules` and keep content-depth as an advisory rule rather than mixing advisory and blocking semantics. `.claude/skills/test-content-quality/scripts/content-quality-core.ts`
- Update `test-content-quality` docs and the validation reference so they describe `unit_specs_path` as required and name the new blocking rule. `.claude/skills/test-content-quality/SKILL.md`; `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md`; `.claude/docs/validation.md`; `.claude/docs/reference-index.md`
- Wire `unit_specs_path` into the three website blueprint `content-quality-check` phases and their phase contract prose where the content-quality input is documented. `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`
- Extend `.claude/skills/test-content-quality/test/run-fixtures.ts` with passing, failing, missing-input, and missing-spec coverage cases instead of creating a second test harness. `.claude/skills/test-content-quality/test/run-fixtures.ts`

I would not touch `dev-build-astro` for this issue. Its page-data template already treats meta description as build-layer page data, but the bug is a content-phase drift that can be caught earlier from writer unit specs. `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`; `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`

# Risks

- Making `unit_specs_path` required will intentionally break existing no-spec content-quality fixture cases unless the tests are updated to either provide specs or assert `MISSING_INPUT`. That is acceptable only if the blueprint wiring lands in the same implementation pass. `.claude/skills/test-content-quality/test/run-fixtures.ts`; `.claude/workspaces/website/blueprints/local-business-website.md`
- Missing spec matches currently degrade into content-depth fallback advisories. The new rule must not inherit that fallback, because the issue explicitly requires a halt when a deliverable has no matching spec. `.claude/skills/test-content-quality/scripts/content-depth-core.ts`
- The parser extension should validate only the external unit-spec boundary once. After `readUnitSpec` returns a typed `UnitSpec`, the length check should trust `spec.inputs.seo.description` rather than adding nullable defensive branches downstream. `.claude/skills/test-content-quality/scripts/content-depth-core.ts`
- The rule name needs to appear consistently in `checked_rules`, `report.json`, `report.md`, fixtures, and docs. Otherwise the gate may work but be hard to audit during checkpoint review. `.claude/skills/test-content-quality/scripts/content-quality-core.ts`; `.claude/skills/test-content-quality/test/run-fixtures.ts`; `.claude/docs/validation.md`

# Simpler Alternative

The simplest viable version is still inside `test-content-quality`: require `unit_specs_path`, parse `inputs.seo.description`, and add the blocking rule plus fixtures. A post-build SEO crawl, a `dev-build-astro` check, or a docs-only reminder is simpler superficially but misses the issue's timing requirement: catch the drift before the content phase completes. `.claude/skills/test-content-quality/scripts/content-quality-core.ts`; `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`

# Checklist

- [ ] Keep the implementation inside the existing `test-content-quality` runner and unit-spec parser.
- [ ] Require `unit_specs_path` at the content-quality boundary with `MISSING_INPUT` on absence.
- [ ] Parse `inputs.seo.description` from unit specs as a required string under `inputs.seo`.
- [ ] Halt on unmatched deliverable-to-spec coverage before reporting a pass.
- [ ] Emit blocking `meta-description-length` violations only for descriptions longer than 160 characters.
- [ ] Preserve existing humanizer, paragraph, render-ready, proper-noun, and content-depth behavior except where the required-spec invariant intentionally changes it.
- [ ] Update the three website blueprint content-quality handoff surfaces.
- [ ] Update `SKILL.md`, validation subroutine docs, validation docs, and the reference index.
- [ ] Extend the existing content-quality fixture runner for over-limit fail, <=160 pass, missing `unit_specs_path` halt, and missing spec match halt.
- [ ] Verify with `bun run test:content-quality` and `bun run hooks:typecheck`.

## Rebuttal Addendum

Claude's core placement correction is right and should be carried into synthesis: the new rule must be violation-producing, not content-depth-advisory-producing. The current runner computes each file and run `status` from `violations.length`, while `validateContentDepth` returns `Advisory[]` and the validation subroutine explicitly says content-depth advisories never change the exit code. A `meta-description-length` rule added only beside content-depth would be visible but non-blocking, which would miss the issue's purpose. `.claude/skills/test-content-quality/scripts/content-quality-core.ts`; `.claude/skills/test-content-quality/scripts/content-depth-core.ts`; `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md`

I also agree that the spec parser extension belongs on the shared unit-spec model, and that a dedicated validator module is a good host-fit option. The existing code already keeps render-ready, proper-noun, and content-depth logic in separate `*-core.ts` modules imported by `content-quality-core.ts`, so `meta-description-core.ts` would match the local shape better than burying all rule logic in the orchestrator. `.claude/skills/test-content-quality/scripts/content-quality-core.ts`; `.claude/skills/test-content-quality/scripts/render-ready-core.ts`; `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`; `.claude/skills/test-content-quality/scripts/content-depth-core.ts`

Where I would not follow Claude is the proposed "skip when absent" handling for a matched unit spec with no `inputs.seo.description`. The writer unit-spec contract defines `inputs.seo.description` as required metadata sourced from `meta-mapping.md`, and the prep templates shown for local, national, and ecommerce unit specs all include that field. If a matched spec lacks the field, implementation should treat that as an invalid unit spec or mandatory coverage failure, not a passing no-op. `.claude/skills/write-content/kit/contracts.md`; `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`

The only scoped exception is already in the brief: the rule covers every deliverable whose matched unit spec carries `inputs.seo.description`. That does not require inventing title or SEO policy for unrelated artifacts, but it also should not weaken the required writer-unit-spec schema for normal page units. The implementation plan can make this precise by parsing `inputs.seo.description` as required for indexed unit specs and halting with a specific `INVALID_UNIT_SPECS` or coverage error when the matched spec omits it. `issues/open/meta-description-length/planning/plan.md`; `.claude/skills/write-content/kit/contracts.md`; `.claude/skills/test-content-quality/scripts/content-depth-core.ts`

Claude's mandatory-coverage warning is useful as a verification item, not a reason to soften the settled behavior. The current fixtures prove today's runner passes with no spec match and reports a content-depth fallback, so implementation must intentionally update those tests and add the new halt case. That is exactly the behavioral change the grill locked in: no matching unit spec should halt rather than silently passing. `.claude/skills/test-content-quality/test/run-fixtures.ts`; `issues/open/meta-description-length/planning/plan.md`

I would also let implementation choose between `description.length` and `[...description].length` only if it records the chosen counting contract in tests and docs. The brief says "chars" and the bug examples are ordinary text; code-point counting is reasonable, but the important contract is deterministic `>160` blocking with fixtures for the boundary. `.claude/skills/test-content-quality/scripts/content-quality-core.ts`; `.claude/skills/test-content-quality/test/run-fixtures.ts`; `.claude/docs/validation.md`

Second-round response after Claude's rebuttal: Claude's concessions resolve the only high-risk disagreement. I agree with the updated required-string `inputs.seo.description` model, the concrete `test:content-quality` fixture harness, and the warning that any shared matched-spec resolver must not change content-depth's deliberately tolerant fallback behavior. The content-depth advisory path can keep accepting missing specs for its own rule while the new meta-description validator halts in the stricter mode required by this issue. `.claude/skills/test-content-quality/scripts/content-depth-core.ts`; `.claude/skills/test-content-quality/scripts/content-quality-core.ts`; `.claude/skills/test-content-quality/test/run-fixtures.ts`; `package.json`

I would keep Claude's separate `meta-description-core.ts` placement for synthesis. My independent position allowed the validator to be added through the content-quality pipeline, but the local code shape favors one check module per rule; the orchestrator should compose the result into `violations[]`, not own the rule's matching and counting logic directly. `.claude/skills/test-content-quality/scripts/content-quality-core.ts`; `.claude/skills/test-content-quality/scripts/render-ready-core.ts`; `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`; `.claude/skills/test-content-quality/scripts/content-depth-core.ts`

Claude's remaining verification rider should be phrased as a pre-ship confirmation, not as a new skip path. If live legal or commerce specs lack `inputs.seo.description`, implementation has found a doc/code tension against the writer unit-spec contract, and the plan should either correct the upstream spec generation or name an explicit non-indexable exemption. It should not silently pass a matched spec that violates the current required `inputs.seo.description` contract. `.claude/skills/write-content/kit/contracts.md`; `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`; `issues/open/meta-description-length/planning/plan.md`

I also accept Claude's two implementation details: count code points with `[...description].length`, and use `line: 0` with precise evidence because the offending value lives in the spec, not the markdown body. Those are concrete enough to move into synthesis without reopening the main decision. `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts`; `.claude/skills/test-content-quality/scripts/content-quality-core.ts`

## Addendum Log

- 2026-06-25: Scaffold created during consult-issue import.
- 2026-06-25: Codex independent planning position written from `planning/plan.md` and grounded live framework surfaces.
- 2026-06-25: Codex planning rebuttal addendum written after reading Claude's independent position.
- 2026-06-25: Codex second-round planning rebuttal note written after reading Claude's rebuttal addendum.
