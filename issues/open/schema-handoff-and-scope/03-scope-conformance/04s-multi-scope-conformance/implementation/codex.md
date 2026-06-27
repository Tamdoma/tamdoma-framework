# Position

The implementation should be a focused verifier-gate addition, not a renderer or producer rewrite. The synthesized planning brief already fixed the architectural choice: the renderer stays scope-agnostic, the producer recommendations stay the source of truth, and this leaf proves that the built `dist/**/*.html` output contains the expected schema graph for local, national, and e-commerce scopes.

The current implementation brief is still a scaffold, so implementation synthesis should inherit the planning decision directly before execution. The actionable contract is: add one descriptor-driven `verify-schema-conformance.js` script under `dev-build-astro`, a fixture corpus beside sibling gate fixtures, a blocking `schema-conformance` gate registration, package-script wiring, and the required docs/reference-index coverage.

The closest host-codebase primitive is the existing script gate pattern: `verification-gates.json` registers blocking `development` gates that call scripts with placeholder args, `verify-analytics-id.js` shows the live-mode plus `--self-test` fixture lane, and `verify-h1-meta-content.js` shows the `noindex` skip for indexable-route checks. `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/skills/dev-build-astro/scripts/verify-analytics-id.js`; `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js`.

The hook already supports the required two-arg registration because `resolveTemplateValue` substitutes any `${key}` found in `handoff.inputs`, then the gate runner filters empty resolved args before spawning the script with `shell: false`. `.claude/hooks/posttool/posttool-skill.ts`.

The schema contract to enforce is also already live: a bound, readable `schema_recommendations_path` must emit exactly one JSON-LD block containing one Schema.org object with a single `@graph`; a declared-but-unreadable binding halts as `SCHEMA_SPEC_UNCONSUMED`; no binding uses the generic JSON-LD fallback; every same-page `@id` reference resolves; and residual producer tokens must not remain. `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`.

# Recommended Direction

Build the gate as a small CommonJS Node script matching existing `dev-build-astro/scripts/*.js` style. Keep the implementation in one file unless a tiny fixture helper becomes unavoidable; the repo already accepts single-file gate scripts with internal parse/list/verify/self-test functions.

Use this implementation order:

1. Add `scripts/verify-schema-conformance.js`.
2. Add `scripts/fixtures/schema-conformance/` with positive and negative fixture projects.
3. Register `schema-conformance` in `verification-gates.json`.
4. Add `test:schema-conformance` and append it to `framework:verify`.
5. Update `verification-gates.md`, `validation.md`, and `reference-index.md`.
6. Run the self-test first, then the relevant framework verification chain.

The script should have two modes:

- Live mode: `<project_path> --schema-recommendations-path <schema_recommendations_path>`.
- Self-test mode: `--self-test`.

Live mode should implement the same three-branch behavior as the planning brief:

- Bound and readable path: parse the recommendation artifact and verify rendered output.
- Empty recommendation path: pass as not applicable.
- Non-empty missing/unreadable path: fail with `SCHEMA_SPEC_UNCONSUMED`.

For assertion design, make the route expectation descriptor the source of truth. The gate should parse HTML, skip pages whose robots meta contains `noindex`, extract JSON-LD script tags, select the one bound graph block, collect graph entities by `@id` and `@type`, compare them to the descriptor, reject residual `[Token]` strings, and verify every emitted `{"@id": ...}` reference resolves within that page's graph.

The descriptor should express facts rather than scopes: required entity types, required ids, forbidden entity types, optional conditional facts, and per-route expectations. This keeps local, national, and e-commerce fixtures in data, not in gate code. The three producer recommendation docs show the required scope differences: local self-contained LocalBusiness/Service pages, national Organization/WebSite plus Product-or-SoftwareApplication behavior, and e-commerce Product/Offer/ItemList plus functional noindex pages. `.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`; `.claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md`; `.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md`.

# Risks

The highest risk is accidentally turning this into a second renderer by hardcoding a local/national/e-commerce schema table in the verifier. That would reintroduce drift against the producer recommendation artifacts and make every future scope change require verifier edits.

The second risk is an under-strict JSON-LD selector. If the gate unions multiple JSON-LD blocks, a leaked fallback block can hide a duplicate bound graph. The bound branch must fail multiple Schema.org `@graph` blocks instead of merging them.

The third risk is weak negative fixtures. Each negative case must fail for its own reason: missing entity, wrong scope, dangling id, residual token, and double JSON-LD. A negative that fails earlier for a malformed fixture does not prove the intended contract.

The fourth risk is reference-index drift. New files under indexed `.claude/skills/` scopes need index coverage; `docs:audit-drift` is part of `framework:verify`, so docs/index updates are execution-critical rather than cleanup. `issues/.scripts/audit-reference-index-drift.ts`; `package.json`.

# Simpler Alternative

The only acceptable simplification is to keep the first implementation deliberately fixture-focused while preserving live-mode wiring. In that version, the same script still registers as `schema-conformance`, still accepts `--schema-recommendations-path`, still implements the empty/missing/readable branches, and still runs the full descriptor fixture corpus. What it may defer is rich recommendation-artifact interpretation beyond the descriptor facts needed for this leaf.

Do not simplify by registering a self-test-only gate, by checking only "some JSON-LD exists," by skipping reference-index rows, or by changing the renderer. Those shortcuts would miss the issue's root contract.

# Checklist

## Script Shape

- [ ] Create `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js`.
- [ ] Follow the existing CommonJS script style used by sibling gate scripts.
- [ ] Parse args for `--self-test` and `--schema-recommendations-path`.
- [ ] Walk `<project_path>/dist/**/*.html` recursively.
- [ ] Reuse the existing meta-slice route data or equivalent sibling-script pattern to skip `noindex` pages.
- [ ] Extract and parse every `<script type="application/ld+json">` block.
- [ ] Fail malformed JSON-LD with a route-specific finding.
- [ ] In the bound branch, require exactly one Schema.org object with a single array-valued `@graph`.
- [ ] Fail multiple bound graph blocks instead of unioning them.
- [ ] Collect entities by `@id` and `@type`.
- [ ] Recursively find emitted `@id` references and require each one to resolve on the same page.
- [ ] Fail residual producer tokens matching bracket-token form inside emitted JSON-LD.
- [ ] Report failures with route and reason.

## Live Mode

- [ ] Empty `schema_recommendations_path` passes as not applicable.
- [ ] Non-empty missing/unreadable `schema_recommendations_path` fails as `SCHEMA_SPEC_UNCONSUMED`.
- [ ] Readable `schema_recommendations_path` drives route expectations through descriptors or the bound artifact shape chosen during implementation synthesis.
- [ ] Do not add hook resolver changes unless the existing placeholder lane proves insufficient during execution.

## Fixtures

- [ ] Add `.claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/`.
- [ ] Include local positive fixture with LocalBusiness subtype, Service, WebPage, BreadcrumbList, compact organization, and same-page refs.
- [ ] Include national positive fixture with Organization, WebSite/SearchAction, national `areaServed`, WebPage/BreadcrumbList, and Product or SoftwareApplication on a solution route.
- [ ] Include e-commerce positive fixture with Product, Offer, conditional AggregateRating, ItemList/CollectionPage, and a noindex functional route.
- [ ] Include negative fixtures for `missing-entity`, `wrong-scope`, `dangling-id`, `residual-token`, and `double-jsonld`.
- [ ] Ensure every negative fixture fails for the intended reason.

## Registration And Verification

- [ ] Register `schema-conformance` in `.claude/skills/dev-build-astro/verification-gates.json` as blocking, `development`, script `scripts/verify-schema-conformance.js`, args `["${project_path}", "--schema-recommendations-path", "${schema_recommendations_path}"]`.
- [ ] Add `test:schema-conformance` to `package.json`.
- [ ] Append `test:schema-conformance` to `framework:verify`.
- [ ] Update `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`.
- [ ] Update `.claude/docs/validation.md`.
- [ ] Add reference-index rows for the new script and fixture corpus, and update the `dev-build-astro/` and `verification-gates.json` rows.
- [ ] Run `bun run test:schema-conformance`.
- [ ] Run `bun run framework:verify` or, if too large for the implementation turn, run the exact narrower chain named in the synthesized implementation plan and record the residual full-run risk.

## Rebuttal Addendum

Claude's independent implementation position is directionally right and usefully sharper than the scaffold: the implementation should still be one `verify-schema-conformance.js` gate, but the synthesized execution plan must explicitly decide how live mode obtains route-keyed expectations instead of letting that detail drift into implementation. The host codebase supports the shared shape Claude names: `verify-analytics-id.js` gives the two-mode self-test/live script pattern, `verify-h1-meta-content.js` gives the indexable-route `noindex` skip, and `_shared/libraries/meta-slice/index.js` already exports `walkHtmlFiles` and `routeFromFile`, so reusing that route/key machinery is better than duplicating a bespoke dist walker here. `.claude/skills/dev-build-astro/scripts/verify-analytics-id.js`; `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js`; `.claude/skills/_shared/libraries/meta-slice/index.js`.

I agree with Claude that the one material fork is live descriptor sourcing. The renderer contract says the bound branch selects each route's recommendation by the route-to-page-type mapping supplied in the artifact, while the producer subroutines themselves describe schema recommendations by page type such as HOME, SOLUTION, PRODUCT, CATEGORY, SERVICE, and LOCATION. That means live mode can only prove the scope-specific presence guarantee if the actual bound artifact exposes enough route-to-page-type information for the verifier to derive route-keyed `requiredTypes`/`forbiddenTypes`/required-id facts without reimplementing renderer selection. `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`; `.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`; `.claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md`; `.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md`.

Where I adjust my independent position: the "descriptors or bound artifact shape chosen during implementation synthesis" line should become a required implementation-plan decision gate. The plan should instruct the implementer to inspect the real bound artifact shape before writing the comparison layer. If the artifact carries the route-to-page-type signal the renderer contract describes, live mode should derive route descriptors from that artifact and self-test at least one derive-and-compare fixture so the derivation path is covered in CI. If it does not, the plan should record the blocker and use structural-invariants-only live mode as the explicitly approved fallback, not as a quiet simplification.

Where I hold my original position: the verifier should not grow a scope table or route-selection engine to compensate for a weak artifact. A gate that reconstructs the renderer's page-type selection from site structure would become a second renderer and would create the drift this leaf is meant to catch. The safe split is: artifact-backed derivation when the artifact carries the mapping; otherwise live checks remain structural (`@context`/single `@graph`, exactly one bound block, same-page `@id` resolution, residual-token absence, and `noindex` skip) while fixture descriptors carry the page-type-specific proof. `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`; `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js`.

Claude is also right to call out the value-less trailing flag behavior. The posttool gate runner substitutes `${schema_recommendations_path}` from `handoff.inputs`, drops empty resolved args, and spawns scripts with `shell: false`, so when the path is absent the script can receive `--schema-recommendations-path` without a following value. The new gate's arg parser should intentionally coerce that to an empty binding path, matching the sibling parser pattern rather than treating the flag token itself as a file path. `.claude/hooks/posttool/posttool-skill.ts`; `.claude/skills/dev-build-astro/scripts/verify-analytics-id.js`.

For synthesis, I recommend adopting Claude's implementation-specific refinements while keeping the narrower Codex guardrail: use meta-slice route primitives; make live descriptor derivation contingent on the artifact's actual mapping signal; add the derive-and-compare fixture only when derivation is used; and keep all docs/package/reference-index wiring as required because `framework:verify` runs `docs:audit-drift` over indexed `.claude/skills/` paths. `package.json`; `issues/.scripts/audit-reference-index-drift.ts`; `.claude/docs/reference-index.md`.

## Addendum Log

- Scaffold created during series materialization from parent seed `issues/open/fix-upgrade-schema.md`.
- Codex independent implementation position written on 2026-06-27 from the implementation scaffold, the synthesized planning decision, and live gate/rendering/doc surfaces. Recommendation: implement one descriptor-driven schema-conformance gate and keep renderer/producer surfaces read-only.
- Codex implementation rebuttal addendum written on 2026-06-27 against Claude's independent implementation position. Converged on the one-script/two-mode gate, meta-slice route/noindex reuse, three-branch binding behavior, single bound graph, same-page `@id` resolution, residual-token checks, fixture corpus, CI wiring, and index coverage. Narrowed the remaining fork to live descriptor sourcing: derive route descriptors from the bound artifact only if it exposes the route-to-page-type signal; otherwise record the blocker and use structural-invariants-only live mode as the explicit fallback.
