# Position

The implementation should proceed, but the execution brief should be synthesized before coding because `implementation/plan.md` is still placeholder text while `planning/plan.md` already contains the real implementation contract. The safest Codex position is to treat the synthesized planning decision as inherited authority, then convert it into an execution-grade implementation plan during the implementation synthesis pass.

The fix should stay producer-owned: `write-content` defines and emits render-ready visible-copy fields, and `test-content-quality` verifies those fields after content writing. Skills own one deliverable class, subroutines own target-specific execution procedures, and deterministic verification belongs in the framework's layered validation surface rather than in renderer cleanup (`.claude/docs/framework-overview.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/docs/validation.md`).

Host-codebase fit points to four concrete work lanes:

1. Contract lane: add the durable `## Render-Ready Field Contract` to `.claude/skills/write-content/kit/contracts.md`, then add only a short discoverability pointer under `.claude/skills/write-content/SKILL.md` `## Output -> ## Page Format`. This matches the existing metadata-boundary pattern and keeps target-specific procedure out of the top-level skill entrypoint (`.claude/workflow/skill-shape-contract.md`).
2. Prep lane: tighten `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 3 where `primary_service`, `primary_location`, and unit analogues are populated. That is the right boundary because the parallel unit contract already says units should not read IA or shared source files after prep, and missing unit data should fail fast instead of being recovered downstream (`.claude/workflow/skill-shape-contract.md`).
3. Unit lane: inspect the listed unit subroutines and edit only templates that currently instruct writers to emit entity-named renderable headings, CTA labels, or anchor labels from placeholders such as `[Service]`, `[Location]`, `[Solution Name]`, `[Industry]`, `[Product Name]`, or `[Category]`. The edit should say those strings come verbatim from the explicit display field, never from `route` or `unit_id`.
4. Verification lane: extend `.claude/skills/test-content-quality/scripts/content-quality-core.ts` rather than creating a second verifier. That file already walks markdown files, invokes `validateMarkdownFile(file)`, aggregates `Violation[]`, writes reports, and is wired to `bun run test:content-quality`, which is already part of `framework:verify` (`.claude/docs/validation.md`).

# Recommended Direction

First, reconcile the implementation brief during synthesis so the executor is not handed a placeholder `implementation/plan.md`. The current Codex position should recommend that synthesis copy the concrete implementation checklist, acceptance criteria, and non-goals from `planning/plan.md` into the implementation plan, while preserving the sharper implementation-only sequencing below.

Then implement in this order:

1. Add the contract text before changing behavior. Define "render-ready field" as visible copy rendered verbatim into H1/H2 headings, anchor text, CTA labels, section labels, or downstream component props. Explicitly prohibit authoring labels and route/`unit_id` derivation.
2. Add the shared constants file only if both the contract and validator consume it. The existing `_shared/constants/*.json` pattern supports this, but a constants file that only one side reads is ceremony rather than DRY.
3. Tighten prep Step 3. Keep the change in the existing population site. Add a halt-only rule for missing, slug-only, or authoring-label-prefixed display values, modeled on the existing `CANONICAL_SOURCE_VIOLATION` refusal posture. Canonical structured inventories should stay in IA/composition `dataSource`, not writer content (`.claude/docs/canonical-data-sources.md`).
4. Update unit subroutines with the smallest viable wording edits. `service-page.md`, `location-page.md`, `solution-page.md`, `industry-page.md`, `product-page.md`, and `category-page.md` are the obvious first targets because their templates visibly name primary entities in headings and CTAs. For buying guides, comparisons, case studies, and pricing, edit only the specific render-eligible labels that use primary entity fields.
5. Add a small render-ready rule module consumed from `content-quality-core.ts`. It should parse each markdown file once, read route/frontmatter plus body-before-`<!-- METADATA -->`, emit the same `Violation` shape as the existing validator, and append those violations to each file report. Do not modify the shared humanizer validator for this issue; the new rules need route/frontmatter context and heading/link awareness that the paragraph validator intentionally does not own.
6. Make fixture wiring match the live runner. `test/run-fixtures.ts` currently uses `.claude/skills/test-content-quality/test/fixtures/<case>/content` and an explicit case list. Either place the new cases under that existing fixture root with render-ready-prefixed names, or deliberately extend the runner to read the planned `test/render-ready-fields/` directory. The implementation plan should name one path so the executor does not accidentally create a parallel fixture convention.
7. Update `.claude/docs/reference-index.md` only for the new constants file, new fixture surface, and the `test-content-quality` row purpose. The framework index is the merge-time lookup map, so new framework-owned surfaces need to be discoverable there (`.claude/docs/reference-index.md`).

# Risks

- The implementation phase currently has a stale placeholder brief. If synthesis skips hydration, the executor may chase `planning/plan.md` directly and miss implementation-only decisions about fixture layout and validator integration.
- The taxonomy-particle check can become noisy if it is implemented as a general title-cased word heuristic. It should only compare render-eligible field values against the page's own route parent slug tokens, and only for leading leaked taxonomy particles.
- The plan's fixture path does not match the live `test-content-quality` runner shape. This is not a blocker, but the implementation synthesis should resolve the path before coding.
- Unit subroutines are instruction files, not executable code. The deterministic proof must come from content-quality fixtures that fail/push through representative markdown, not from trusting wording edits alone (`.claude/docs/validation.md`).
- If implementation discovers IA only exposes slugs for a page kind, the correct result is a halt and an `arch-create-ia` contract follow-up. Recovering in prep would violate the no-fallback decision and hide the upstream data gap.

# Simpler Alternative

If scope pressure appears during execution, keep the implementation minimum to contract, prep, service/location unit wording, and the content-quality rule pack with fixtures. That still closes both observed leak classes. Defer broader wording cleanup in less direct unit templates only when inspection proves they do not emit primary-entity render-ready headings, anchor labels, or CTA labels.

# Checklist

- [ ] During implementation synthesis, rewrite `implementation/plan.md` from placeholder into a real execution brief using the synthesized planning decision as inherited context.
- [ ] Add `## Render-Ready Field Contract` to `.claude/skills/write-content/kit/contracts.md`.
- [ ] Add the short `SKILL.md` `## Page Format` pointer immediately after the existing `<!-- METADATA -->` parser-contract paragraph.
- [ ] Annotate `primary_service`, `primary_location`, `solution_name`, `industry_name`, `product_name`, `category_name`, and analogous primary entity fields as render-ready display labels.
- [ ] Tighten `prep/extract-unit-specs.md` Step 3 and add halt-only display-label validation there.
- [ ] Inspect each named unit subroutine with `rg` and edit only render-eligible primary-entity surfaces.
- [ ] Add render-ready validation as an additive rule module invoked from `test-content-quality/scripts/content-quality-core.ts`.
- [ ] Add fixtures for pass, authoring-label failure, taxonomy-parent failure, H1-equals-primary-field pass, and ambiguous-positive pass.
- [ ] Resolve fixture directory shape against the existing `test/run-fixtures.ts` harness before writing fixtures.
- [ ] Run `bun run test:content-quality`.
- [ ] Run `bun run framework:verify` unless runtime cost forces a documented narrower verification pass.
- [ ] Update `.claude/docs/reference-index.md` for new framework surfaces only.

## Rebuttal Addendum

Claude's implementation position is directionally right and should shape the synthesis heavily. I accept three of its concrete refinements over my initial implementation position:

1. The validator belongs as a sibling render-ready module called from `test-content-quality/scripts/content-quality-core.ts`, not as a new rule-loader family inside the shared humanizer validator. The live humanizer validator is paragraph/rule-adapter shaped, while this issue needs route-aware heading and anchor-text checks; keeping the route-aware rule in `test-content-quality` fits the layered deterministic verification model (`.claude/docs/validation.md`).
2. The fixture root should use the existing `.claude/skills/test-content-quality/test/fixtures/<case>/content` convention and add explicit `expectRun()` cases in `test/run-fixtures.ts`. That resolves the path mismatch I flagged without inventing a second fixture runner.
3. The unit-subroutine fix should preserve the existing bracketed template convention (`[Service]`, `[Location]`, `[Product Name]`) and tighten the binding rule instead of migrating the templates to a new placeholder syntax. The live unit files already use bracketed instructional slots; the bug is that the source binding was silent, not that the syntax is inherently broken (`.claude/workflow/skill-shape-contract.md`).

I would tighten Claude's proposed execution shape in five places before synthesis:

1. The `content-quality-core.ts` splice must preserve the full `ValidationReport` contract, not only concatenate `violations`. `runRules()` sets `status`, `checked_rules`, and sorted `violations`; after adding render-ready violations, the merged report should recompute `status`, append `checked_rules` with `authoring-label-leak` / `taxonomy-particle-leak`, and sort combined violations by line and rule. Otherwise the report can fail while claiming the render-ready rules were never checked, which weakens the testing principle that findings be specific and verifiable (`.claude/skills/_principles/principles-test.md`).
2. The implementation should reuse the already-exported `extractMarkdownBody(source)` helper from the humanizer validator rather than duplicating body-region parsing or adding a new metadata-boundary parser. That helper already resolves the frontmatter-to-`<!-- METADATA -->` body region used by the existing gate; the render-ready module can call it after reading the file and then layer its heading/link extraction on top (`.claude/docs/validation.md`).
3. The constants JSON should be consumed by reading/parsing the file at runtime, not by TypeScript JSON import, unless synthesis explicitly chooses to change `tsconfig.skills.json`. The live `tsconfig.skills.json` does not enable `resolveJsonModule`, while `tsconfig.hooks.json` does. Claude's suggested `bun run hooks:typecheck` does not typecheck `.claude/skills/**/*.ts`; the correct targeted typecheck is `tsc --noEmit -p tsconfig.skills.json`, followed by `bun run test:content-quality` and `bun run framework:verify`.
4. The executable rule scope should be stated honestly. `test-content-quality` can deterministically scan markdown headings and markdown anchor text before `<!-- METADATA -->`; CTA labels and downstream component props are covered by the producer contract, prep halt, and unit wording only when they are emitted into markdown in a parseable form. The synthesis should avoid promising that this validator proves every future component-prop string unless the implementation adds an actual prop/frontmatter extraction surface.
5. Claude's `render-ready-ambiguous-positive` expected-fail fixture is a real policy choice, not a harmless fixture detail. It makes the taxonomy check intentionally fail when the leading word equals the route parent even if the phrase may be legitimate. I prefer keeping the fail fixture for the observed leak (`Services Drain Cleaning`) and adding an ambiguous fixture that documents the narrow boundary clearly. If synthesis adopts Claude's stricter expected-fail posture, the implementation plan should name the false-positive tradeoff explicitly so the executor does not "fix" the fixture later.

Two smaller corrections should also land in the synthesized implementation plan. First, the reference index update should honor the planning decision's "new fixture surface" wording: either add an explicit row for the `test-content-quality/test/fixtures/` render-ready cases or state why the existing `test-content-quality/` row is intentionally sufficient. Second, any "implementation addendum" record should use an existing consult surface such as `implementation/plan.md` `## Review Addendum` or the final implementation summary; the implementation should not invent a new artifact just to list inspected-but-unchanged unit files.

Net: Claude's plan is the better skeleton for the execution brief, but synthesis should fold in these host-code corrections. That gives the implementer one cohesive path: existing fixture root, sibling render-ready validator, no humanizer-validator shape change, no placeholder syntax migration, no prep fallback, and verification that actually covers the skill TypeScript surface.

## Addendum Log

- (initial) Placeholder file created during real issue creation.
- (initial independent implementation position) Codex wrote an implementation position from the placeholder implementation brief plus synthesized planning decision, recommending contract-first edits, prep-boundary halt-only validation, inspect-then-edit unit wording, and additive `test-content-quality` rule integration.
- (implementation rebuttal addendum) Codex responded to Claude's implementation position, accepting the sibling `render-ready-core.ts` validator shape and existing fixture-root convention while tightening report merging, body extraction reuse, skill TypeScript verification, executable validator scope, ambiguous-positive fixture policy, and reference-index handling.
