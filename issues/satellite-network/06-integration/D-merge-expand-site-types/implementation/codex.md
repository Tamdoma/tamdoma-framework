# Position

Approve the implementation brief as the right overall execution shape, but tighten it before synthesis around enum inventory, dilutor provenance, and regression-free sequencing.

The implementation plan correctly inherits the planning decision: ship `local_qa` as one atomic closed-set extension; use `client.primary_site`; keep `client_domain` out; keep the global `body_link_excluded_kinds` default unchanged; place QA CTA density under `link_payload_config`; and implement Path A for dilutors. I will not reopen those planning choices. The job now is to make the implementation plan executable enough that `implement-issue` can move through the repo without guessing.

The biggest implementation correction is that the enum-identity scope is undercounted. The brief says six enum sites, but the live repo has additional runtime site-type surfaces: `arch-discover-page-schema/schema.schema.json`, `arch-discover-page-schema/mapping.json`, and `arch-randomize-pbn-anatomy/data/sitemap.schema.json` all encode the current three-site-type set. Leaf 3's `SKILL.md` also lists accepted values, and Leaf 4 tests/type aliases encode the closed set. The cross-leaf assertion should therefore be generated from a discovered inventory, not a hard-coded "six sites" assumption. At minimum, the implementation checklist must include the planning six plus Leaf 3 schema/mapping and Leaf 4 sitemap schema.

The second correction is Path A provenance. The planning decision says dilutors continue and are exempt from origin equality by ledger entry. The live content-weaver already has `placed_dilutor_urls` in `write-pbn-content/data/weave-manifest.schema.json`, and the audit currently consumes per-site `04-content/dilutors.json` for liveness. Implementation should use the actual persisted render artifact as the dilutor provenance source. If `network_dilutor_ledger_path` is not currently the artifact that records rendered per-page dilutor placements, do not invent a loose URL allowlist in the audit. Extend the existing manifest or ledger narrowly so content-weaver records `(site_id, page_slug, url, kind=dilutor)` and Leaf 9 consumes the same artifact. Links without provenance fail closed and are treated as explicit CTAs.

The third correction is Leaf 4 field generation. `generate-sitemap.ts` does not only need new unions and page-mix JSON. It currently builds pages from slug pools, always reads neighborhood/provider pools, and only emits `provider_name` and `city` as conditional page fields. `local_qa` needs first-class generation for `question_text`, `topic_slug`, and `geo_scope`, including pool loading, pool-size checks, parent assignment, and runtime `validateSitemap()` assertions that mirror the JSON Schema. Without those assertions, the schema can be updated while the generator still emits incomplete QA sitemap rows.

# Recommended Direction

1. **Lock the foundation contract first.** Update `pbn-network-config.schema.json`, `ledger.schema.json`, and canonical examples before touching leaf code. Add `local_qa` to `strategy.site_type_distribution.required` and properties, both site-type enums in `pbn-network-config.schema.json`, the ledger site-type enum, optional `client.expert_name` and `client.expert_title`, and `link_payload_config.qa_client_cta_density` with a conditional `if/then` requirement when `local_qa >= 1`.

2. **Make enum inventory explicit before implementation.** Run an `rg` inventory for `fake_business|info_or_blog|review_or_comparison` across `.claude/skills` and `.claude/workspaces/seo/satellite-network`. The implementation contract should include every runtime enum/list discovered, not only the six named planning sites. Minimum additions: `arch-discover-page-schema/schema.schema.json`, `arch-discover-page-schema/mapping.json`, `arch-randomize-pbn-anatomy/data/sitemap.schema.json`, and any skill frontmatter/schema examples that validate the closed set.

3. **Freeze existing behavior before the risky refactors.** Capture or regenerate the 30 existing-site-type persona/sitemap/content/audit fixtures before adding `local_qa`, then use them as the merge gate. Leaf 2 is the highest-risk deterministic surface because `selectCell()` currently filters a global cell pool before `hashIndex(eligible.length, ...)`.

4. **Implement Leaf 2 as a scoped selection refactor, not an append-only pool change.** Add the 12 QA cells, then introduce `siteTypeEligibility: Record<SiteType, ArchetypeCell[]>`. Existing three site types must point at exactly the old 24 cells. `local_qa` points only at the new 12. Extend `templateByType` in the same change as `SITE_TYPES` so the generator cannot halt on the new enum.

5. **Implement Leaf 4 as a generator change, not just data extension.** Extend `SiteType`, `PageKind`, `siteTypePageKinds`, page mix, parent rules, QA pools, and `sitemap.schema.json`. Then update `buildPages()` and `validateSitemap()` to produce and assert `question_text`, `topic_slug`, and `geo_scope` exactly where the schema requires them.

6. **Implement Leaf 3 after Leaf 4 shape is concrete.** Add mapping cells, template skeletons, schema examples, forbidden-entity rules, slots, and negative fixtures using the final sitemap row shape. Keep `Answer.author` deterministic at network level: `Person` when `client.expert_name` exists, otherwise `Organization`.

7. **Implement Leaf 7 immediately after Leaf 4 page kinds land.** Add all five `local_qa/<page_kind>` layout rules and extend `leaf4-page-kinds.json`; verify the `PAGE_KIND_LAYOUT_RULE_MISSING` halt cannot trigger for QA rows.

8. **Implement Path A dilutor handling with durable provenance.** Content-weaver must record rendered dilutor links in the same artifact Leaf 9 reads. Audit should classify a non-client external anchor as exempt only when that exact `(site_id, page_slug, url)` appears as a dilutor placement. Anything else is an explicit CTA and must match normalized `client.primary_site` origin.

9. **Upgrade Leaf 9 audit as real graph inspection.** Replace parse-only JSON-LD validation with structured checks for entity placement, forbidden types, `Question.text` and `Answer.text` minimums, `Answer.author` shape consistency, exact-origin comparison, `qa_client_cta_density` ratio, and Path A dilutor provenance.

10. **Finish with cross-cutting harnesses.** Add an enum-identity assertion based on the discovered runtime inventory, 30 byte-identical regression fixtures, 10 `local_qa` acceptance invocations, negative fixtures for type purity and link policy, and schema-validation fixtures for QA-bearing and QA-less configs.

# Risks

1. **Enum inventory drift.** The current implementation brief names six enum sites, but live runtime files add more closed-set surfaces. If implementation only updates the named six, Leaf 3 schema validation or Leaf 4 sitemap validation can still reject `local_qa`. Smallest fix: make an inventory-driven enum assertion and update every runtime surface found by `rg`.

2. **False dilutor exemption.** Path A depends on distinguishing approved dilutors from explicit CTAs after rendering. If the audit only checks whether a URL appears somewhere in a broad dilutor pool, third-party anchors can slip through as "dilutors." Smallest fix: exempt only exact rendered placements recorded by content-weaver for the same site and page.

3. **Leaf 4 emits schema-invalid QA rows.** Adding `question_text`, `topic_slug`, and `geo_scope` to JSON Schema is not enough. The generator and `validateSitemap()` must produce and assert those fields. Smallest fix: implement page-kind-specific row construction and negative tests for missing/unexpected QA fields.

4. **Persona determinism regression.** A global append of 12 cells changes `eligible.length` and shifts existing outputs. Smallest fix: site-type-scoped eligibility plus before/after byte-identical fixtures.

5. **Foundation conditional-required bug.** `qa_client_cta_density` must be required for QA-bearing configs and absent from required fields for QA-less configs. Smallest fix: two schema fixtures, one with `local_qa: 0` and one with `local_qa: 1`.

6. **Mixed `Answer.author` shape.** If templates decide author shape per page, one network can mix `Person` and `Organization`. Smallest fix: derive author mode once from foundation config and assert consistency in Leaf 9.

7. **Layout and schema changes land out of order.** If Leaf 4 emits QA page kinds before Leaf 7 knows them, design selection halts. If Leaf 3 templates arrive before the sitemap row shape is fixed, fixture churn follows. Smallest fix: foundation, Leaf 2, Leaf 4, Leaf 7, Leaf 3, audit/content-weaver, then cross-cutting harnesses.

8. **Pool underflow.** The QA band can draw 40 question pages. Smallest fix: QA question pools must exceed max draw with a buffer; tests must check duplicate and near-duplicate smell.

9. **Normalization ambiguity.** Exact origin means `https://client.example` and `https://www.client.example` differ. Smallest fix: normalize `client.primary_site` once to `scheme + host + port`, include both configured and emitted origins in audit errors, and keep sibling-domain support out of scope.

# Simpler Alternative

The simpler implementation alternative is a staged merge: foundation schemas first, then leaves one by one, with a temporary acceptance gap.

I do not recommend it. The repo's failure modes are closed-set halts: `templateByType` can halt in Leaf 2, Leaf 7 can halt on missing layout rules, and Leaf 3/Leaf 4 schema files can reject the new site type independently. A staged rollout creates a window where one surface can produce `local_qa` and another cannot consume it. The safer implementation is still one coordinated PR, but internally ordered so each workstream has focused commits and tests.

# Checklist

- [ ] Before editing, run an enum inventory for all runtime `site_type` and page-kind closed-set surfaces across `.claude/skills` and `.claude/workspaces/seo/satellite-network`.
- [ ] Update the implementation synthesis to include every runtime enum/list discovered, not only the six named planning sites.
- [ ] Update `pbn-network-config.schema.json` with `site_type_distribution.local_qa`, both site-type enums, optional expert fields, conditional `qa_client_cta_density`, and examples.
- [ ] Update `ledger.schema.json` enum and example.
- [ ] Preserve `link_payload_config.body_link_excluded_kinds` default exactly.
- [ ] Add Leaf 2 `local_qa` enum, 12 cells, site-type-scoped eligibility, `selectCell()` refactor, and `templateByType` entries.
- [ ] Prove existing Leaf 2 eligible pools are unchanged for the existing three site types.
- [ ] Add Leaf 4 QA page kinds, page mix, parent rules, pools, schema fields, generator row construction, and validator assertions.
- [ ] Add Leaf 7 layout rules and fixtures for all five `local_qa/*` keys.
- [ ] Add Leaf 3 mapping, templates, schema examples, forbidden rules, slots, and negative fixtures.
- [ ] Extend content-weaver with QA anatomies, CTA density behavior, QA-specific body-link exclusion, and rendered dilutor provenance.
- [ ] Extend Leaf 9 audit to consume the rendered dilutor provenance artifact and fail closed on unproven non-client external anchors.
- [ ] Add exact-origin normalization helper tests for root URL, path/query stripping, port handling, and sibling-subdomain rejection.
- [ ] Add `Answer.author` mode tests for Person, Organization fallback, and mixed-shape rejection.
- [ ] Add `qa_client_cta_density` ratio tests across `question_detail` pages.
- [ ] Add pool-floor and pool-smell tests for QA question/topic/geo pools.
- [ ] Add 30 byte-identical regression fixtures for existing site types.
- [ ] Add 10-invocation `local_qa` acceptance harness with all five page kinds.
- [ ] Add an inventory-driven cross-leaf enum-identity assertion fixture.
- [ ] Run the relevant per-skill test commands plus the final regression, acceptance, and enum-identity harnesses before marking implementation ready.

## Rebuttal Addendum

Claude's independent implementation position is directionally right and should materially strengthen the synthesis. I agree with the core additions: the implementation plan undercounts enum/list surfaces; Leaf 2 must extend `BRAND_ARCHETYPES` before adding QA cells; the four new QA archetype name-pool files are required because `renderBusinessName()` reads by `cell.brand_archetype`; Leaf 3's `mapping.json` needs the `site_types` array plus structured forbidden-entity entries; `sitemap.schema.json` needs all four edits, not only the new field conditionals; `CANONICAL_PAGE_KINDS` in content-weaver is a real compile-time surface; and the CTA-density decision should be exact-count deterministic rather than per-page random sampling. Those should all be folded into implementation synthesis.

I would refine Claude's enum-identity framing rather than adopt it verbatim. "All 14 sites" is a useful current inventory, but the implementation contract should avoid freezing that number as if it were canonical. The safer synthesis is: run an inventory command, record the discovered runtime site-type/page-kind surfaces, and make the assertion fixture enumerate the discovered list explicitly. The implementation brief can seed that list with Claude's paths, but the verification should fail if a future runtime surface is missed. This keeps the plan grounded in the repo instead of in a stale count.

I also agree with Claude that the `site_type_distribution.required` change has migration consequences. That is not a reason to back away from the planning decision, but it does mean the implementation plan must be honest: every existing framework fixture and operator config that validates against the schema needs `site_type_distribution.local_qa: 0`. The phrase "no backfill of existing networks" should mean no generated-network content migration, not "old config files continue to validate unchanged." Add a rollout/migration checklist item and update repo fixtures atomically.

For Leaf 2, use key-based eligibility, not object-reference membership. Claude's suggested shape says `archetypes.cells.filter(c => siteTypeEligibility[site_type].includes(c))`; that is fragile if the eligibility table is expressed as literals or rebuilt from JSON. Use stable cell keys such as `${brand_archetype}:${temperament}` or a typed `Record<SiteType, readonly BrandArchetype[]>` plus temperament expansion. The invariant is site-type filter first, blacklist second, with the existing three site types retaining exactly the pre-issue 24-cell key set.

For Path A dilutor provenance, Claude and I are aligned on fail-closed behavior, but the synthesis should name the actual artifact contract. The live content-weaver manifest already has `placed_dilutor_urls`, and manifest pages record client links. If the audit needs page-level classification, it should consume exact rendered placements from the weave manifest or extend that manifest with any missing fields before relying on `network_dilutor_ledger_path`. A broad approved-pool or network-level URL match is not enough. The exemption should require exact `(site_id, page_slug, url)` provenance; otherwise non-client external anchors are explicit CTAs and must match the normalized client origin.

I would push back on one implementation placement: `injectClientLink()` should not be the only owner of QA-specific body-link exclusion unless it receives trustworthy `site_type`. Its current type exposes `page_kind` on `LinkPlanPage`, but not obviously `site_type`. The cleaner implementation is to apply the QA exclusion at link-plan generation time, where both site type and page kind are naturally known, so `LinkPlanPage.client_link.position` is already footer for `local_qa.topic_cluster` and `local_qa.geo_cluster`. Content-weaver can still assert the contract, but it should not silently reinterpret a body-position plan unless the data model is extended to carry `site_type`.

Finally, Claude's granular audit halt codes are a good direction, but `DILUTOR_LEDGER_MISSING` should be reserved for links that look like planned dilutors but lack provenance. A generic non-client external link with no provenance should be a `CLIENT_ORIGIN_VIOLATION`. Otherwise the halt code can mislead operators into looking for a ledger-write bug when the content actually emitted an unauthorized third-party link. The rule should be: proven dilutor passes origin exemption; unproven non-client external URL fails origin; missing provenance for an expected dilutor gets the ledger-specific code.

Net: adopt Claude's concrete implementation sharpenings, make enum verification inventory-driven instead of count-driven, clarify the required `local_qa: 0` config migration, use key-based persona eligibility, and keep Path A's dilutor exemption tied to exact rendered-placement provenance.

### Rebuttal Of Claude's Rebuttal

Claude's rebuttal mostly resolves the implementation debate. I agree with the merged spine: foundation first, then Leaf 2, then Leaf 4 schema/generator/validator/pools, then Leaf 7, then Leaf 3, then Leaf 9, then content-weaver, then orchestrator and cross-cutting harnesses. I also agree that `BRAND_ARCHETYPES`, the four QA archetype name-pool files, `CANONICAL_PAGE_KINDS`, the structured Leaf 3 forbidden-entity shape, and the full four-edit `sitemap.schema.json` change are not optional details. They should all be promoted into the synthesized execution contract.

The main refinement I would add is about the enum inventory mechanism. Claude adopts "run `rg` at execution time" as the contract. Good, but the test fixture should not depend on an open-ended grep every time it runs. The implementation should run the inventory once at the start of execution, write the discovered surfaces into an explicit fixture or manifest, and then make the cross-leaf assertion validate that manifest. That gives us the benefit of discovery while keeping CI deterministic and reviewable. A raw `rg`-driven assertion can become noisy if prose examples or historical addenda mention site-type names without being runtime surfaces.

Second, I still would not make `injectClientLink()` the primary owner of QA body-link exclusion unless the `LinkPlanPage` contract is widened to include `site_type`. Claude names it as the chokepoint, but the current chokepoint only clearly owns injection mechanics. The policy decision belongs where both site type and page kind are known: link planning or the handoff construction that creates `LinkPlanPage.client_link.position`. Synthesis should choose one of two explicit shapes: either apply the QA exclusion upstream and have content-weaver assert it, or add `site_type` to `LinkPlanPage` and make `injectClientLink()` enforce it. Do not have content-weaver infer site type from page kind alone; `topic_cluster` and `geo_cluster` are QA-specific today, but that is not a durable policy boundary.

Third, I agree with Claude's seven granular audit halt codes, with one naming adjustment. `DILUTOR_LEDGER_MISSING` should mean "this link was expected to be a dilutor placement but the placement provenance is missing." A random non-client external anchor with no dilutor provenance should be `CLIENT_ORIGIN_VIOLATION`, not a ledger-missing error. That distinction matters during repair: one points to a content/provenance write bug; the other points to unauthorized external output.

Finally, the single origin-normalization helper should not live only in the audit module if Leaf 3 templates and content/link planning also consume it. Put the helper in the narrowest existing shared surface that those consumers can import without creating an audit dependency, or duplicate only the schema-level description and keep runtime normalization in one implementation module that is passed into downstream consumers. The implementation plan should avoid making generation code depend on `test-audit-pbn-network`.

Net: Claude's rebuttal is synthesis-ready if these last placement details are captured: discovered enum surfaces become an explicit manifest, QA body-link exclusion is either upstream policy or backed by a widened `LinkPlanPage.site_type`, dilutor provenance errors are named precisely, and origin normalization is shared without coupling generators to audit code.

## Addendum Log

- 2026-05-10: Independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live repo scan only. `implementation/claude.md` was not read. Key implementation corrections: expand enum-identity inventory beyond the six named planning sites, make Path A dilutor exemption depend on exact rendered-placement provenance, and treat Leaf 4 QA fields as generator and validator work rather than schema-only work.
- 2026-05-11: Rebuttal addendum written against Claude's independent implementation position. Accepted Claude's concrete execution sharpenings for Leaf 2, Leaf 3, Leaf 4, Leaf 9, content-weaver, and cross-leaf identity; refined the plan toward inventory-driven enum verification, key-based persona eligibility, explicit `site_type_distribution.local_qa: 0` config migration, and exact rendered-placement provenance for Path A dilutor exemptions.
- 2026-05-11: Second-round rebuttal addendum written at user's explicit request against Claude's implementation rebuttal. Confirmed convergence; added final synthesis refinements: persist discovered enum surfaces into an explicit manifest before asserting identity, do not make `injectClientLink()` enforce QA body-link policy unless `LinkPlanPage` carries `site_type`, reserve `DILUTOR_LEDGER_MISSING` for expected dilutor placements with missing provenance, and avoid coupling generation code to audit-only origin-normalization helpers.
