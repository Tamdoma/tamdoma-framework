# Position

Codex's implementation position is that this should stay a narrow framework-contract change around the existing `dev-build-astro` route/data pipeline, not become a new route registry or a consumer-site cleanup pass. Canonical `dataSource` is already the framework vocabulary for navigation-resident inventories, and Step 2.6 in `content-extraction.md` is already the single-writer pre-pass for derived canonical datasets (`.claude/docs/canonical-data-sources.md`). The verifier should land in the existing deterministic architecture gate because Tamdoma validation is layered through skill-owned verification scripts rather than a single runtime policy layer (`.claude/docs/validation.md`).

The current `implementation/plan.md` is still placeholder text, so implementation synthesis needs to rewrite that file before this issue can become `I-ready`. The inherited planning decision is concrete enough for the independent position: add route-only canonical projections, route-prop brokerage in page assembly, component href discipline, and a blocking Check 24 in `verify-astro-architecture.js`.

The important host-codebase fit is sequence. Update the human/agent contracts first, then the executable detector, then the fixture runner, then the gate registry and reference index. That keeps the generated behavior, the verifier, and the framework docs describing the same thing in one pass.

# Recommended Direction

Implement the contract as four small, connected workstreams.

1. Contract wording:

- Add one Universal Rule in `.claude/skills/dev-build-astro/SKILL.md`: render-eligible URLs come from page-local canonical route data or a declared canonical `dataSource` route projection, never from component-local slug derivation.
- Add the matching Prohibited Operation row for inline URL synthesis in pages/components.
- Update `component-build.md` Step 2 and Validation so href-bearing props are props/data, not computed from sibling slug families.
- Update `page-assembly.md` so route projections are imported from `src/data/shared/<projection>.json` or `src/data/shared/<projection>--<variant>.json` and passed as `routes`, while keeping one `dataSource` content authority per section. The framework uses composition maps and per-route data as the render authority, so this should not introduce a second composition-shape model (`.claude/docs/canonical-data-sources.md`).

2. Route projection vocabulary:

- Extend `.claude/docs/canonical-data-sources.md` with a `## Route Projections` section.
- Declare `service-family-routes` and `location-family-routes`.
- Lock those two projections to `Array<{ id: string; slug: string; label: string; href: string; isFeatured?: boolean }>`.
- Add the global negative rule: route projections must not carry body copy, SEO meta, descriptions, images, or page content.
- Update `content-extraction.md` Step 2.6 to treat those names as production projections from `_navigation-spec.json`, with the same single-writer constraint and the three planning-approved HALTs.

3. Check 24:

- Add `checkInlineUrlSynthesis(projectPath)` to `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`.
- Walk `src/pages/**/*.astro` and `src/components/**/*.astro`.
- Emit a stable violation code such as `INLINE_URL_SYNTHESIS`.
- Fail on href-bearing contexts that call `.replace(`, template-literal href construction from slug-like identifiers, and href/url/route props assigned from sibling-family slug transforms.
- Do not fail on `.replace(` outside a URL-bearing context, especially CSS class normalization and alt-text cleanup. The plan's pass fixtures are essential because regex source scans are easy to overreach.

4. Fixtures and wiring:

- Add `.claude/skills/dev-build-astro/test/route-source-fixtures/` with the seven planning-approved cases.
- Add `.claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js` in the style of `verify-canonical-data-source-fixtures.js`: copy each fixture to a temp directory, invoke the verifier, assert pass/fail status and stable output text.
- Add Check 24 to the `architecture-compliance` gate description in `verification-gates.json` and to Gate 3 in `verification-gates.md`.
- Update `.claude/docs/reference-index.md` for the new runner, fixture folder, canonical data-source extension, and Check 24 script behavior.

One implementation wrinkle should be resolved during synthesis: full `verify-astro-architecture.js --strict` currently checks unrelated prerequisites such as package scripts, motion mount, and render-coverage report state. The route-source fixture runner should either make every fixture a minimal architecture-compliant Astro project, or invoke the architecture verifier with the existing `--skip-render-report-check` and enough fixture scaffolding to avoid unrelated failures. The runner must still prove Check 24 behavior directly; it should not let unrelated checks decide route-source fixture outcomes.

# Risks

- **Fixture noise risk:** If the route-source fixtures run the whole architecture verifier without enough scaffold, failures from Check 14, Check 23, or missing render-coverage evidence can mask the new Check 24 result. The smallest fix is fixture scaffolding or runner flags that isolate route-source behavior while still invoking the real verifier.
- **False positive risk:** A source scan that bans `.replace(` everywhere will block legitimate class or text normalization. The detector needs URL-bearing context, not a global string ban.
- **False negative risk:** A detector that only looks for `<a href={...replace(...)}` can miss `const href = slug.replace(...); <a href={href}>`. The helper should cover simple assigned identifiers whose names are URL-bearing.
- **Projection ambiguity risk:** `_navigation-spec.json` may not expose enough information to derive per-service or per-location variants. The implementation should preserve the existing "do not guess URL transforms" posture and rely on explicit route surfaces or documented variant maps.
- **Documentation drift risk:** This touches docs, skill instructions, a verifier, fixtures, gate metadata, and the reference index. Missing one of those surfaces leaves the framework saying one thing and enforcing another.

# Simpler Alternative

The smallest partial fix is to add only the Universal Rule, the Prohibited Operation row, and Check 24. That would catch the original bad pattern, but it would not provide a canonical route source for agents to use instead. I would keep that as a fallback only if implementation synthesis deliberately reduces scope; it does not satisfy the planning decision as written.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis so it stops saying "Pending planning synthesis" and becomes the execution contract.
- [ ] Add route-source discipline to `dev-build-astro/SKILL.md` Universal Rules and Prohibited Operations.
- [ ] Update `component-build.md` Props Interface and Validation language for href-bearing props.
- [ ] Update `page-assembly.md` for `routes` prop brokerage from canonical route projection datasets.
- [ ] Extend `content-extraction.md` Step 2.6 with `service-family-routes` and `location-family-routes`.
- [ ] Extend `.claude/docs/canonical-data-sources.md` with route projection vocabulary, shapes, variants, and negative content-field rule.
- [ ] Implement `checkInlineUrlSynthesis(projectPath)` in `verify-astro-architecture.js` and wire it into main output, summary, and header check count.
- [ ] Add route-source fixtures for the seven pass/fail cases.
- [ ] Add `verify-route-source-fixtures.js` and make it assert stable pass/fail behavior for Check 24.
- [ ] Update `verification-gates.md` and `verification-gates.json` so Check 24 is part of the blocking architecture-compliance gate.
- [ ] Update `.claude/docs/reference-index.md` for every new or changed framework surface.
- [ ] Verify with the route-source fixture runner, canonical data-source fixture runner, `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.

## Rebuttal Addendum

Claude's implementation position is directionally right on the most important point: gate wiring must land after the route-source contract, dispatcher, page assembly, component props, verifier, and fixtures exist. A blocking post-execution verifier should not be visible before the surfaces it enforces are coherent because Tamdoma validation is layered through skill-owned gates and deterministic verification rather than a monolithic runtime fallback (`.claude/docs/validation.md`).

I would adopt Claude's ordering as implementation order, but not the proposed "default to eleven commits" constraint. The issue contract needs a stable final diff and verification evidence; commit granularity is incidental. If commits are made, three groups are enough: contract/data flow, verifier/fixtures/runner, then gate/reference-index. That keeps the framework from entering a self-incompatible state without forcing one commit per documentation edit.

Two corrections should carry into synthesis.

First, `verification-gates.json` does not model separate entries for each architecture check. It has one `architecture-compliance` gate that invokes `scripts/verify-astro-architecture.js` with `--strict`. Check 24 should therefore be wired by adding the check to the verifier's own runner and updating the `architecture-compliance` description, plus the Gate 3 prose in `verification-gates.md`. Adding a new sibling gate object for Check 24 would be a schema/placement change the current implementation plan does not need.

Second, `verify-canonical-data-source-fixtures.js` does not use an `expected.json` file per fixture as its default pattern. It hardcodes production pass/fail expectations in the runner and uses `fixture.json` only for the agent-mediated cases. The new route-source runner should mirror that actual pattern unless implementation finds a real duplication problem. Adding `expected.json` everywhere would be a new fixture convention, not reuse of the existing one.

I also want to keep the fixture warning from my independent position alive. Running the full architecture verifier in `--strict` mode can fail on package scripts, render-coverage report freshness, BaseLayout/motion mount, or other pre-existing checks before Check 24 is even evaluated. The route-source fixtures either need enough scaffold to satisfy those unrelated checks, or the runner needs the existing `--skip-render-report-check` lane plus scaffold for the non-route prerequisites. The pass/fail assertion must prove `INLINE_URL_SYNTHESIS`, not accidentally prove that the fixture is missing a layout.

The rest of Claude's position improves the execution plan: doc-first is the right start, gate-last is the right finish, route-source acceptance should be fixture-defined, and AST traversal should remain an internal implementation option rather than a planning prerequisite. That preserves the planning decision that canonical route projections are route metadata only, not centralized page content (`.claude/docs/canonical-data-sources.md`), and keeps the change inside `dev-build-astro`'s skill/subroutine/gate surfaces rather than inventing a parallel workflow (`.claude/docs/framework-overview.md`).

### Rebuttal Of Claude's Rebuttal

Claude's rebuttal is useful where it tightens the detector: accept the local-variable branch. Check 24 should flag a URL-bearing local such as `const href = slug.replace(...)` when that identifier later flows into `href={href}` in the same file. That closes a real false-negative gap without changing the planning decision that acceptance is fixture-defined and the verifier may remain a source scan (`.claude/docs/validation.md`).

I do not accept three host-codebase claims in Claude's rebuttal.

First, the function-naming correction is backwards. The live `verify-astro-architecture.js` functions are descriptive helpers such as `checkProhibitedFiles`, `checkInlineHtmlInPages`, `checkContentTruncation`, `checkCompositionParity`, and `checkMotionMount`; the check number lives in console headings and summary text. A descriptive helper such as `checkInlineUrlSynthesis(projectPath)` is closer to the existing file than `check24(projectPath)`. The implementation should print and summarize it as Check 24, but the helper does not need a numeric name.

Second, Claude's claim that the existing canonical fixture runner directly invokes a specific check function is not accurate. `verify-canonical-data-source-fixtures.js` spawns `verify-composition-coverage.js` for the production fixtures, then uses inline reference assertions for the agent-mediated contract cases. `verify-astro-architecture.js` currently ends with `main()` and exports no check helpers, so "invoke `check24(fixturePath)` directly" is not an available primitive unless implementation deliberately adds a narrow export or self-test lane. That may be a fine internal implementation choice, but synthesis should name it explicitly if it wants it. Otherwise the safer plan is still: run the real architecture verifier CLI with the existing `--skip-render-report-check` option and enough fixture scaffold to avoid unrelated failures, then assert that the observed route-source result is `INLINE_URL_SYNTHESIS`. The framework's validation model is skill-script based, so either route is valid only if the runner proves the specific deterministic violation instead of relying on incidental failures (`.claude/docs/validation.md`).

Third, the gate-wiring language still needs correction. The live `verification-gates.json` has one blocking `architecture-compliance` gate that invokes `scripts/verify-astro-architecture.js` with `--strict`; it does not carry per-check gate objects for Checks 1-23. Check 24 becomes blocking by joining that verifier's main run. The JSON edit should update the existing `architecture-compliance` description unless implementation discovers an existing per-check metadata shape. Adding a sibling Check 24 gate object would be a new gate-shape decision, not reuse of the live registry.

The fixture convention point also stays as a correction. There are no `expected.json` files under the canonical data-source fixture tree today. Production expectations are hardcoded in the runner, and the agent-mediated fixtures use `fixture.json` for scenario data. The route-source runner should copy that local convention unless the implementation intentionally introduces a new fixture-schema pattern and justifies it against duplication. Reusing canonical `dataSource` means reusing its current fixture shape, not the pattern we wish it had (`.claude/docs/canonical-data-sources.md`).

On commit granularity, Claude's "default to eleven commits" still should not enter the execution contract. The contract should require ordered groups and verification boundaries: contract/data flow first, detector plus fixture runner second, gate and reference-index updates last. Whether those groups are three commits, one working tree diff, or eleven review commits is operator hygiene, not a framework contract.

Net for implementation synthesis: keep Claude's local-variable detector branch and the doc-first/gate-last ordering; correct the function-name guidance, the fixture-runner invocation claim, the `verification-gates.json` shape, and the expected-outcome file convention. Also accept Claude's note that my earlier checklist line about rewriting `implementation/plan.md` is stale; the plan migration has already happened.

## Addendum Log

- (initial) Placeholder file created during real issue creation.
- (implementation position) Wrote Codex's independent implementation position from `implementation/plan.md`, the synthesized planning decision, framework docs, and live `dev-build-astro` verification surfaces.
- (implementation rebuttal addendum) Responded to Claude's implementation position; accepted doc-first/gate-last ordering and tightened gate/fixture conventions against live `dev-build-astro` surfaces.
- (implementation rebuttal-of-rebuttal addendum) Answered Claude's implementation rebuttal; accepted the local-variable detector branch and corrected live-repo claims around verifier helper naming, fixture-runner invocation, gate-registry shape, expected-outcome convention, and commit granularity.
