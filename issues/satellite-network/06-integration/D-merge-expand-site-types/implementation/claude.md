# Position

Approve the implementation brief and execute it as written, with twelve concrete sharpenings that the brief currently leaves implicit. The brief's spine is correct: nine surfaces, one atomic PR, 30 byte-identical regression fixtures gating merge, 10-invocation `local_qa` acceptance harness, foundation-first ordered execution, and the 13-step rollout. The complexity posture is right (reuse `client.primary_site`, `body_link_rate_per_site` precedent, page_kind-keyed `if/then/else` precedent, `Record<SiteType, ...>` pattern at `templateByType`, `dilutor_count_range`/`network_dilutor_ledger_path` for Path A) and the regression and acceptance gates are real.

What the brief currently elides is twelve specific code-shape edits and one design choice that the host codebase forces but that the prose-level checklist does not name. Each one is a runtime halt or a silent regression risk if the implementer reads the brief literally and stops there. They are listed in §Recommended Direction. None of them changes the planning synthesis; all of them sharpen it for execution.

Critically, three of these are independent failure modes that the brief's existing risk list does not cover: the `BRAND_ARCHETYPES` `as const` tuple at `generate-persona.ts:11-20` requires four new archetype names to be added before the 12 cells in `archetypes.json` can be authored without `isBrandArchetype()` rejection; the `CANONICAL_PAGE_KINDS` literal at `content-weaver-contract.ts:8-20` is a frozen union type that downstream switch statements assume exhaustive; and `sitemap.schema.json` requires four separate edits, not one, of which the brief currently names only the conditional `if/then/else` for `question_text`/`topic_slug`/`geo_scope`.

# Recommended Direction

## Foundation-schema corrections (concrete shape, not just enum widening)

1. **`pbn-network-config.schema.json` `examples/` block must include both a QA-bearing and a QA-less example.** The `if/then` conditional gating `qa_client_cta_density` on `site_type_distribution.local_qa >= 1` only earns its keep if the schema's own examples exercise both branches. The QA-bearing example must include `qa_client_cta_density` (otherwise it fails its own conditional); the QA-less example must omit `qa_client_cta_density` (otherwise the conditional is silently always-pass for the non-QA branch). Add both examples in the same commit as the conditional.

2. **`site_type_distribution.required` extension is a backward-incompatible operator-config change.** Every existing operator config currently lists exactly `["fake_business", "info_or_blog", "review_or_comparison"]` under `strategy.site_type_distribution.required`. Adding `"local_qa"` to that array means existing on-disk configs that omit `site_type_distribution.local_qa` fail validation post-merge. The brief's "no backfill of existing networks" line is in tension with the schema-level requirement. Resolution: add `local_qa` to `required` AND `properties` (consistent with the existing three), and call out in the rollout notes that operators carrying older configs must add `site_type_distribution.local_qa: 0` to their config files. This is a one-line operator migration; it should be documented, not silent.

3. **`ledger.schema.json` enum extension lives at `$defs/site_ledger.properties.site_type.enum`, not a top-level path.** The plan should specify the exact location so the editor doesn't search globally. The canonical example update is at the file's `examples/` block.

## Leaf 2 — three implicit edits the checklist must name

4. **`BRAND_ARCHETYPES` tuple extension is the actual blocker, not `archetypes.json`.** At `generate-persona.ts:11-20`, `BRAND_ARCHETYPES` is `as const` with eight names. Adding 12 cells to `archetypes.json` for `master_practitioner | patient_teacher | field_veteran | methodical_diagnostician` × `warm | neutral | sharp` is rejected upstream by `isBrandArchetype()` (`generate-persona.ts:180-182`) and the blacklist-cell validator (line ~223-231) unless the four new archetype names are added to `BRAND_ARCHETYPES` first. Order of edits: extend `BRAND_ARCHETYPES` → extend `archetypes.json` cells → introduce `siteTypeEligibility` → refactor `selectCell()`. The brief's checklist B should state this explicitly.

5. **`siteTypeEligibility[inputs.site_type]` is the source of `cells` passed to `selectCell()`.** The current `generatePersona()` reads `archetypes.cells` directly (`generate-persona.ts:282`) and passes it to `selectCell()`. The refactor must change `generatePersona()` to compute `eligibleCells = archetypes.cells.filter(c => siteTypeEligibility[handoff.inputs.site_type].includes(c))` (or equivalent set-membership check) and pass `eligibleCells` to `selectCell()`. `selectCell()` itself then continues to apply `archetype_blacklist` against the already-narrowed list. The order matters: site-type filter first, blacklist second. This preserves byte-identical `eligible.length` for the existing three site types and isolates the `local_qa` 12-cell pool.

6. **`renderBusinessName()`'s `pool` lookup uses `cell.brand_archetype`** (`generate-persona.ts:394`). The QA archetypes need pool files at `data/name-pools/master_practitioner.json`, `patient_teacher.json`, `field_veteran.json`, `methodical_diagnostician.json` containing `stems`, `descriptors`, `topics`, `geo_suffixes`, `type_suffixes`, `publication_suffixes`. The brief's checklist B does not call this out. Without those pool files, `renderBusinessName()` halts at `readJson(...)`. Author the four pool files in the same commit that adds `BRAND_ARCHETYPES` entries.

## Leaf 3 — two corrections to plan checklist

7. **`mapping.json` requires `site_types` array extension at line 2** (`["fake_business", "review_or_comparison", "info_or_blog"]`) plus the new `local_qa` key under `cells` plus the new entries under `forbidden_entities_per_site_type`. The brief mentions only the cells extension.

8. **`forbidden_entities_per_site_type.local_qa` follows the existing structured shape.** The current shape is an array of `{type, scope, exceptions: [{page_kind, path}]}` objects, not strings. The brief uses prose strings ("`LocalBusiness anywhere`") that are correct in intent but cannot be JSON. Translate to:
   ```
   "local_qa": [
     {"type": "LocalBusiness", "scope": "any_depth", "exceptions": []},
     {"type": "Review", "scope": "any_depth", "exceptions": []},
     {"type": "AggregateRating", "scope": "any_depth", "exceptions": []},
     {"type": "Question", "scope": "outside_qapage", "exceptions": [{"page_kind": "question_detail", "path": "payload[*].mainEntity"}]},
     {"type": "Answer", "scope": "outside_question", "exceptions": [{"page_kind": "question_detail", "path": "payload[*].mainEntity.acceptedAnswer"}, {"page_kind": "question_detail", "path": "payload[*].mainEntity.suggestedAnswer[*]"}]}
   ]
   ```
   Verify the `scope` vocabulary against the existing usage; if the host's `scope` enum does not currently include `outside_qapage` / `outside_question`, extend the validator alongside.

## Leaf 4 — `sitemap.schema.json` is four edits, not one

9. **`sitemap.schema.json` requires four edits, not just the conditional `if/then/else` blocks.** The brief currently names only the third edit. All four are required:
   - **Edit 1.** `properties.site_type.enum` at lines 25-30 — add `"local_qa"`.
   - **Edit 2.** `properties.pages.items.properties.page_kind.enum` at lines 86-98 — add `"question_detail"`, `"topic_cluster"`, `"geo_cluster"`. (`"home"` and `"about"` already present.)
   - **Edit 3.** Append three new `if/then/else` blocks to the existing `properties.pages.items.allOf` array (which already contains the `provider_name`/`city`/`home` blocks at 129-211): one for `question_text` (required when `page_kind == "question_detail"`, forbidden otherwise), one for `topic_slug` (required when `page_kind in ["topic_cluster", "question_detail"]`, forbidden otherwise), one for `geo_scope` (required when `page_kind == "geo_cluster"`, forbidden otherwise). Property declarations for the three fields must also be added under `properties.pages.items.properties` alongside `provider_name` and `city` at lines 120-127.
   - **Edit 4.** Append a fourth `if/then` to the file-level `allOf` at line 216+ for `site_type == "local_qa"` constraining `pages.items.page_kind` to the QA subset (`["home", "question_detail", "topic_cluster", "geo_cluster", "about"]`), matching the existing `fake_business`/`review_or_comparison`/`info_or_blog` blocks.
   Without all four edits, parse-time rejection at one of the gates is silent against the others. The fixture set must exercise positive (`local_qa.question_detail` with `question_text` + `topic_slug`) and negative (`local_qa.home` with `question_text` rejected, `local_qa.geo_cluster` without `geo_scope` rejected, etc.) cases.

10. **`page-mix-tables.json` and `parent-child-rules.json` are object-keyed by site type at the top level**, not enum-driven. Adding `local_qa` is two new top-level keys with their full nested config (page_kind list with min/max/route, parents map). The brief checklists D do not call out the exact structural shape; the editor should mirror the existing `info_or_blog` block as the closest precedent (single-archetype simple structure rather than `fake_business`'s 6-page-kind block). `filler_kind: "question_detail"` for `local_qa` so the page-count engine knows which kind absorbs the floor remainder.

## Leaf 9 audit — module split and granular halt codes

11. **The structured `(site_type, page_kind, allowed_position)` table belongs in a new module, not inline in `audit-core.ts`.** Add `audit-rules.ts` (or `entity-placement-rules.ts`) at `test-audit-pbn-network/scripts/`, export the rule table as a typed const, and have `audit-core.ts` import it. The five exception families plus the `local_qa` rejection rules are data, not logic; keeping them separate from the audit dispatch makes them readable and testable. Author dedicated unit tests against the rule table.

12. **Replace `SCHEMA_VALIDITY_FAILED` with granular halt codes.** `checkSchemaValidity()`'s current single halt (`audit-core.ts:812`) buries every JSON-LD problem under one code. The new structured checks each get a code:
    - `JSON_LD_PARSE_FAILED` — JSON parse only
    - `ENTITY_PLACEMENT_VIOLATION` — type at a forbidden position
    - `ANSWER_AUTHOR_SHAPE_INCONSISTENT` — Person/Organization mixed within the network
    - `CLIENT_ORIGIN_VIOLATION` — explicit CTA or JSON-LD URL-like field whose origin ≠ normalized `client.primary_site`
    - `QA_CTA_DENSITY_OUT_OF_BAND` — `question_detail` CTA ratio outside `[0.20, 0.40] ± fixture tolerance`
    - `MIN_FIELD_VIOLATION` — `Question.text` or `Answer.text` below minimum length
    - `DILUTOR_LEDGER_MISSING` — link not in `network_dilutor_ledger_path` and origin ≠ client (fail-closed posture)
    Each halt carries the offending file path, the page_kind, the offending entity-or-link payload, and the comparison context (configured origin vs. emitted origin). This makes Risk 9 (subdomain confusion) debuggable; a halt that says `expected origin "https://example.com" got "https://blog.example.com" on page question/why-hvac-noise-matters` is self-explanatory.

13. **The audit's `qa_client_cta_density` ratio is a network-level check, not per-site.** The audit operates over `Payload[]` (see `pairwiseResults` at `audit-core.ts:842`); the QA density check sums `question_detail` pages across all `local_qa.*` payloads in the network and compares the ratio of CTA-bearing pages to total `question_detail` pages. Implementation note: this requires the audit to read the per-site weave manifest to count CTAs, since manifest pages already record `links: [{kind: "client"}]` (`per-site-dispatch.ts:67-71`). Co-locate the count with the existing network-level pairwise loop.

14. **The `Answer.author` shape consistency check is also network-level.** Same input source: the audit reads each site's emitted JSON-LD, extracts the `Answer.author.@type` per page, and asserts the network has exactly one shape (`Person` only, or `Organization` only). Mixed → `ANSWER_AUTHOR_SHAPE_INCONSISTENT`. Cross-site, not per-site.

## Content-weaver — three implementation gaps

15. **`CANONICAL_PAGE_KINDS` at `content-weaver-contract.ts:8-20` is an `as const` tuple.** Add `"question_detail"`, `"topic_cluster"`, `"geo_cluster"` to the tuple in the same commit that adds the QA page-kind anatomies. (`"home"` and `"about"` already present.) Downstream `CanonicalPageKind` consumers that switch exhaustively on the union will fail to compile until they handle the new variants — that's fine and desired (it surfaces every site that needs to know about QA).

16. **CTA-insertion is a network-level plan, not a per-page coin flip.** `qa_client_cta_density ∈ [0.20, 0.40]` cannot be enforced by per-page random sampling because the actual ratio drifts by chance. Generate a deterministic per-page CTA-bearing decision at link-plan time (in `write-network-link-plan` or upstream of content-weaver) by picking exactly `round(density × N)` `question_detail` pages out of the `N` total `question_detail` pages, using `hashIndex` against the network seed. Encode the per-page decision in `LinkPlanPage` (extend the type with `qa_client_cta: boolean`) so content-weaver follows the plan rather than rolling its own RNG. This guarantees the audit ratio check passes deterministically.

17. **QA-specific body-link exclusion lives in content-weaver where the body-link injection happens.** `injectClientLink` (`content-weaver-contract.ts`) is the chokepoint. When the resolved page kind is `topic_cluster` or `geo_cluster` AND the site's `site_type === "local_qa"`, treat the page as if it were in `body_link_excluded_kinds` for body-position purposes (push the link to footer). Do not change the global default. Document the gating in the file's header comment.

## Cross-leaf identity — enumerate the actual sites

18. **The "six enum sites" undercount is real.** Concrete enumeration of every place where the symbol `local_qa` (and the other three site types) must appear character-identically:
    1. `pbn-network-config.schema.json:strategy.site_type_distribution.required` (object-key list)
    2. `pbn-network-config.schema.json:strategy.site_type_distribution.properties` (object-key list)
    3. `pbn-network-config.schema.json:$defs/site/site_type.enum`
    4. `pbn-network-config.schema.json:$defs/site_override/overrides/site_type.enum`
    5. `ledger.schema.json:$defs/site_ledger.properties.site_type.enum`
    6. `arch-define-entity/scripts/generate-persona.ts:SITE_TYPES`
    7. `arch-randomize-pbn-anatomy/data/sitemap.schema.json:properties.site_type.enum`
    8. `arch-randomize-pbn-anatomy/data/sitemap.schema.json:allOf[].if.properties.site_type.const` (one block per site type)
    9. `arch-randomize-pbn-anatomy/data/page-mix-tables.json:site_types.*` (object-key list)
    10. `arch-randomize-pbn-anatomy/data/parent-child-rules.json:site_types.*` (object-key list)
    11. `arch-discover-page-schema/mapping.json:site_types` (array)
    12. `arch-discover-page-schema/mapping.json:cells.*` (object-key list)
    13. `arch-discover-page-schema/mapping.json:forbidden_entities_per_site_type.*` (object-key list)
    14. Orchestrator catalog (live skill TBD)
    The cross-leaf enum-identity assertion fixture must enumerate all of these — twelve on-disk sites plus the orchestrator catalog. Six is the lower bound for type-system enums; the fact that several are JSON object keys rather than schema enums does not exempt them from drift risk.

# Risks

1. **`BRAND_ARCHETYPES` widening is invisible until execution.** The brief's checklist B does not call it out. An implementer who reads "add 12 archetype cells" and stops at `archetypes.json` will hit `isBrandArchetype()` rejection on the first acceptance fixture. Mitigation: explicit checklist line per §RD#4.

2. **`CANONICAL_PAGE_KINDS` widening cascades through every consumer of `CanonicalPageKind`.** Some consumers may exhaustively switch on the union. They will fail compilation, which is the desired safety net, but the implementer must walk every compile error rather than ignore them. Mitigation: run `bun run hooks:typecheck` after the tuple extension before authoring page-kind anatomies.

3. **`sitemap.schema.json` four-edit drift.** Implementing only the conditional `if/then/else` blocks (the only one the brief names) leaves three other gates that will reject `local_qa` configs at parse time. Mitigation: explicit checklist line per §RD#9; positive and negative fixtures for each of the four edits.

4. **`pool` files for the four QA archetypes are a separate authoring task.** `renderBusinessName()` halts on missing pool. The QA pools need plausible expert-explainer-voice `stems`, `descriptors`, `topics`, `geo_suffixes`, `type_suffixes`, `publication_suffixes`. Authoring effort is non-trivial. Mitigation: include in the same commit as `BRAND_ARCHETYPES`/`archetypes.json` extension.

5. **`forbidden_entities_per_site_type` shape mismatch.** If the brief's prose strings ("LocalBusiness anywhere") are translated literally into the JSON without honoring the `{type, scope, exceptions}` shape, Leaf 3's parser rejects the file. Mitigation: explicit translation per §RD#8.

6. **`required` extension on `site_type_distribution` rejects pre-merge operator configs.** Existing on-disk operator configs that omit `site_type_distribution.local_qa` fail validation post-merge. The brief's "no backfill" line is in tension. Mitigation: ship a clear migration note in rollout; one-line config edit per existing config (`site_type_distribution.local_qa: 0`).

7. **Network-level audit checks need cross-payload context.** `qa_client_cta_density` ratio and `Answer.author` shape consistency cannot be answered from a single `Payload`; the audit must aggregate across all `local_qa.*` payloads in the network. Today's audit does aggregate (`buildPairwiseResults`), but the QA checks are a new aggregation surface. Mitigation: add a `networkQAChecks(payloads, config)` function alongside `buildPairwiseResults`, gated on at least one payload having `site_type === "local_qa"`.

8. **Per-page CTA-insertion drift.** Content-weaver rolling per-page coin flips against `qa_client_cta_density` produces a binomial distribution whose actual ratio drifts from the configured value. With 20-40 `question_detail` pages per site, a 0.30 target produces ~±0.10 ratio noise; outside the band. Mitigation: deterministic exact-count selection at link-plan time per §RD#16.

9. **Pool-floor and pool-smell tests bind tighter than they appear.** A 40-`question_detail`-per-site cap × 10-acceptance-fixture × every niche/region slice that the harness exercises means each `<niche>/<region>` slice needs ≥ 40 distinct expert-explainer questions plus a buffer. For `(niche=hvac, geo=phoenix-az)` that's 40+ unique question prompts; pool-smell tests catch near-duplicates. Authoring cost is a real bottleneck. Mitigation: lock pool-floor at `max_draw + buffer` (e.g., 50) and budget authoring time accordingly.

10. **Layout-rule section catalog dependencies.** Leaf 7 page-kind layout rules reference section IDs (e.g., `QABody`, `AnswerCard`, `RelatedQuestions`, `ExpertCard`, `TopicQuestionList`, `GeoQuestionList`). These section IDs must exist in the section catalog or `assertPlanSectionsAvailable` halts. The brief's E checklist mentions the layout rules but not the new section IDs. Mitigation: enumerate every new section ID and add it to the section catalog (or reuse existing IDs where possible — `Header`, `Footer`, `CTA`, `Hero` are reusable).

11. **Dilutor ledger fail-closed posture cuts both ways.** Audit Risk 6 (the brief's): if content-weaver fails to record a dilutor placement, the link is classified as a CTA and fails origin equality. Necessary safety net, but also means a missed-write in `injectDilutors` is a halt during audit instead of a silent footprint anomaly. Mitigation: assert ledger-write atomicity in `injectDilutors` (write before content emits the link); add a fixture covering "ledger entry missing → DILUTOR_LEDGER_MISSING halt".

12. **Backward-incompatible `required` extension affects the framework's own example configs.** Beyond operator configs, every fixture inside the framework that includes a `pbn-network-config` example (skill fixtures, blueprint fixtures, test fixtures) needs to add `site_type_distribution.local_qa: 0`. Mitigation: grep for `site_type_distribution` across the repo and update all fixtures atomically.

13. **`design-pick-from-pool` test-suite friction.** The leaf has a large fixture-mode-lock and pool-md-* test surface. Layout-rule additions interact with `layout-rules-section-coverage.test.mjs` and `layout-rules-vs-leaf4-anatomy.test.mjs`. Mitigation: run `design-pick-from-pool/test/run-all.mjs` post-Leaf-7 edits before declaring the leaf done.

14. **Conditional schema edge case: `site_type_distribution.local_qa: 0` with a `local_qa` site under `sites[]`.** Today's three-site distribution does not have this collision; for `local_qa` it's defensible (operator wants exactly one experimental QA site over the existing distribution) but should be either explicitly allowed or explicitly rejected. Mitigation: lock the answer in the schema (recommend: distribution count must reflect actual sites — `site_type_distribution.local_qa` ≥ count of `sites[]` entries with `site_type === "local_qa"`. Or, pragmatic: treat `>= 1` as the gate; document that operators who want a QA site must set distribution `local_qa >= 1`).

# Simpler Alternative

The simpler-alternative space inside this implementation phase is narrow because the planning phase already locked the scope. The legitimate simpler alternatives are:

- **Defer `geo_cluster` page kind.** Drops one page kind (4 instead of 5), one conditional sitemap field (`geo_scope`), one layout rule, one mapping cell, one template, one pool family (`qa-geo-scopes`). Saves authoring effort but loses geo-relevance signal that's a core local-SEO move. **Don't recommend.** The cost of adding `geo_cluster` later is much higher than the marginal cost of adding it now (the closed-set rule means a future `geo_cluster` addition would itself be another cross-leaf coordinated PR).

- **Defer the network-level CTA density audit.** Run the audit per-site only (each `local_qa.*` site asserts its own ratio is in band) instead of network-wide. Saves the cross-payload aggregation logic. **Don't recommend.** Per-site audits cannot enforce a network-wide ratio when individual sites have small `question_detail` counts (20-40 pages); the variance pushes per-site ratios outside the band even when the network ratio is in band. The brief's network-level framing is correct.

- **Inline the entity-placement rule table in `audit-core.ts` instead of splitting `audit-rules.ts`.** Saves a file. **Don't recommend.** Separate module is the standard host pattern; mixing the rule data with the audit dispatch makes the dispatch hard to unit-test in isolation.

The genuinely simpler-than-locked path was already rejected during planning (model `local_qa` as `info_or_blog` with question-shaped headlines). The implementation phase has no further simpler-alternative latitude.

# Checklist

This checklist supplements `implementation/plan.md`'s checklist with the twelve sharpenings from §Recommended Direction. Existing brief items are not duplicated; this list adds the items the brief currently leaves implicit.

## A2. Foundation schemas — additional items

- [ ] Add a QA-bearing canonical example AND a QA-less canonical example to `pbn-network-config.schema.json:examples/`. The QA-bearing example must include `qa_client_cta_density` and at least one `local_qa` site. The QA-less example must omit `qa_client_cta_density` and have `site_type_distribution.local_qa: 0`.
- [ ] Document the operator-config migration in rollout notes: existing on-disk configs require `site_type_distribution.local_qa: 0` post-merge.
- [ ] Grep the framework for every `pbn-network-config` example fixture; update all fixtures to include `site_type_distribution.local_qa: 0` (or the QA-bearing variant where the fixture needs it).
- [ ] Specify exact location for `ledger.schema.json` enum extension: `$defs/site_ledger.properties.site_type.enum`.

## B2. Leaf 2 — additional items

- [ ] Extend `BRAND_ARCHETYPES` `as const` tuple at `arch-define-entity/scripts/generate-persona.ts:11-20` with `"master_practitioner"`, `"patient_teacher"`, `"field_veteran"`, `"methodical_diagnostician"` (in that order).
- [ ] Edit order: `BRAND_ARCHETYPES` first → `archetypes.json` cells second → `siteTypeEligibility` third → `selectCell()` refactor fourth.
- [ ] Refactor: `generatePersona()` computes `eligibleCells = filter by siteTypeEligibility[site_type]`; `selectCell(handoff.inputs, eligibleCells, deterministicSeed)` then continues to apply blacklist. The site-type filter must run before the blacklist filter.
- [ ] Author four new pool files at `arch-define-entity/data/name-pools/{master_practitioner,patient_teacher,field_veteran,methodical_diagnostician}.json` mirroring the `NamePool` shape (`stems`, `descriptors`, `topics`, `geo_suffixes`, `type_suffixes`, `publication_suffixes`).
- [ ] Verify `isBrandArchetype()` accepts the four new names; verify operator-supplied `archetype_blacklist` and `archetype_override` containing the QA archetypes round-trip correctly through `validateHandoff()`.

## C2. Leaf 3 — additional items

- [ ] Extend `mapping.json:site_types` array (line 2) with `"local_qa"`.
- [ ] Translate `forbidden_entities_per_site_type.local_qa` into the existing `{type, scope, exceptions: [{page_kind, path}]}` shape per §RD#8.
- [ ] If `scope` enum currently does not include `outside_qapage` / `outside_question`, extend the validator alongside the data file.

## D2. Leaf 4 — additional items

- [ ] `sitemap.schema.json` Edit 1: top-level `properties.site_type.enum` adds `"local_qa"`.
- [ ] `sitemap.schema.json` Edit 2: `properties.pages.items.properties.page_kind.enum` adds `"question_detail"`, `"topic_cluster"`, `"geo_cluster"`.
- [ ] `sitemap.schema.json` Edit 3: declare `question_text`, `topic_slug`, `geo_scope` properties under `properties.pages.items.properties` alongside `provider_name` and `city` (lines 120-127); append three new `if/then/else` blocks to the existing `properties.pages.items.allOf` (after the `home` block at line 178).
- [ ] `sitemap.schema.json` Edit 4: append a fourth `if/then` block to the file-level `allOf` for `site_type == "local_qa"` constraining `pages.items.page_kind` to the QA subset.
- [ ] `page-mix-tables.json`: add `site_types.local_qa` block following the `info_or_blog` precedent shape (single-archetype simple block, `min_total_pages: 26`, `filler_kind: "question_detail"`).
- [ ] `parent-child-rules.json`: add `site_types.local_qa.parents` block per planning brief Decision 3.
- [ ] Schema-validation fixtures for all four `sitemap.schema.json` edits: positive (valid `local_qa.question_detail` with required fields) AND negative (`local_qa.home` with `question_text` rejected; `local_qa.geo_cluster` without `geo_scope` rejected; `local_qa.question_detail` without `topic_slug` rejected).

## E2. Leaf 7 — additional items

- [ ] Enumerate every new section ID required by the 5 QA layout rules (e.g., `QABody`, `AnswerCard`, `RelatedQuestions`, `ExpertCard`, `TopicQuestionList`, `GeoQuestionList`, `ExpertBio`).
- [ ] For every new section ID: add to the shared section catalog (or reuse an existing ID where shape allows). Verify `assertPlanSectionsAvailable` is satisfied for the 5 page kinds before declaring the leaf done.
- [ ] Run `design-pick-from-pool/test/run-all.mjs` post-edit; verify no fixture-mode-lock or layout-rule-section-coverage tests regress.

## F2. Leaf 9 audit — additional items

- [ ] New module: `test-audit-pbn-network/scripts/audit-rules.ts` exporting the typed `(site_type, page_kind, allowed_position)` table plus `(site_type, page_kind)` rejection rules. `audit-core.ts` imports from it.
- [ ] Replace `SCHEMA_VALIDITY_FAILED` with the seven granular halt codes per §RD#12. Each halt carries file path, page kind, offending payload excerpt, and comparison context (configured origin vs. emitted origin).
- [ ] New network-level function `networkQAChecks(payloads, config)` co-located with `buildPairwiseResults` at `audit-core.ts:842`, gated on `payloads.some(p => p.site_type === "local_qa")`. Performs:
  - `qa_client_cta_density` ratio across all `local_qa.question_detail` pages in the network (counted via per-site weave-manifest `links: [{kind: "client"}]`).
  - `Answer.author` shape consistency across all `local_qa.question_detail` JSON-LD payloads.
- [ ] Audit loads `network_dilutor_ledger_path` content; classifies external links as `dilutor` (in ledger) or `explicit_cta` (not in ledger); applies origin-equality only to the `explicit_cta` set and to JSON-LD `Answer.author.sameAs`/`url`/`isBasedOn` URL-like fields.
- [ ] Negative fixture: ledger missing entry for a known dilutor placement → `DILUTOR_LEDGER_MISSING` halt.
- [ ] Negative fixture: `https://blog.example.com` external CTA when `client.primary_site === "https://example.com"` → `CLIENT_ORIGIN_VIOLATION` halt with the comparison context in the message.

## H2. Content-weaver — additional items

- [ ] Extend `CANONICAL_PAGE_KINDS` `as const` tuple at `write-pbn-content/scripts/content-weaver-contract.ts:8-20` with `"question_detail"`, `"topic_cluster"`, `"geo_cluster"` (in that order; `"home"` and `"about"` already present).
- [ ] Run `bun run hooks:typecheck` after the tuple extension; walk every compile error caused by the wider `CanonicalPageKind` union and add explicit handlers (do not silently widen branches).
- [ ] Generate per-page CTA-insertion plan upstream of content-weaver: pick exactly `round(qa_client_cta_density × N)` `question_detail` pages out of the network's `N` total via `hashIndex` against the network seed. Encode the per-page decision in `LinkPlanPage` (extend the type with `qa_client_cta: boolean`).
- [ ] `injectClientLink`: when the resolved page's `site_type === "local_qa"` AND `page_kind in ["topic_cluster", "geo_cluster"]`, push the link to footer position regardless of the operator's `body_link_excluded_kinds` setting. Document the gating in the file header.
- [ ] Fixture per page kind covering tone divergence: 2 fixtures × 5 page kinds = 10 fixtures minimum. Each fixture's body asserts expert-explainer voice distinct from publisher (`info_or_blog`), critic (`review_or_comparison`), and business (`fake_business`) voices.

## I2. Cross-cutting — additional items

- [ ] Cross-leaf identity assertion fixture enumerates all 14 sites per §RD#18 (12 on-disk + orchestrator catalog + the brief's listed 6 baseline). The assertion compares character-by-character; any drift fails the fixture.
- [ ] One execution-side helper that normalizes `client.primary_site` to its origin once (`scheme + host + port`) and is the single source of truth for the comparison value used by Leaf 3 templates, content-weaver `injectClientLink` target derivation, and audit `CLIENT_ORIGIN_VIOLATION` checks. Recommend co-locating with the audit module since the audit is the consumer that fails closed.

## J2. Rollout — additional items

- [ ] Pre-merge: `bun run hooks:typecheck` green across the whole repo (catches `CanonicalPageKind` and `SiteType` exhaustiveness regressions).
- [ ] Pre-merge: cross-leaf identity assertion green across all 14 sites.
- [ ] Pre-merge: schema-validation fixtures green for both the QA-bearing and the QA-less foundation example.
- [ ] Post-merge: grep the repo for stale `pbn-quality-audit` references; reconcile to `test-audit-pbn-network`.
- [ ] Post-merge: orchestrator catalog change-log entry referencing this issue.

## Rebuttal Addendum

Codex's independent implementation position is sound and converges with mine on every load-bearing call: atomic PR, foundation-first ordering, byte-identical regression gate on the existing three site types, site-type-scoped persona eligibility, `templateByType` shipped with `SITE_TYPES`, Leaf 7 layout rules shipped with Leaf 4 page kinds, network-wide `Answer.author` shape consistency, exact-origin normalization with no sibling-subdomain matching, structured audit replacing parse-only `checkSchemaValidity()`, both-branch schema-validation fixtures for the conditional `qa_client_cta_density`, pool-floor and pool-smell tests, and inventory-driven enum-identity assertion. None of those need debate.

Codex also adds three sharp execution-side framings I missed and gets four spots tighter than I did. I adopt those below. I keep nine owned extensions that Codex's position covers only generically. There is no substantive fork.

### Adopt — three Codex framings I missed

1. **Generate the enum inventory; do not maintain a hard-coded list.** My §RD#18 enumerated 14 sites. That's right for today but goes stale the minute a new skill grows a site-type closed set. Codex's framing is durably correct: run `rg "fake_business|info_or_blog|review_or_comparison"` across `.claude/skills` and `.claude/workspaces/seo/satellite-network` at execution time, treat the discovered inventory as the assertion's input, and update every surface returned. The cross-leaf identity assertion fixture itself becomes inventory-driven — it queries the same `rg` source and asserts character-identical strings across all hits. My concrete 14-site enumeration is the lower bound; the discovery is the contract. Implementation should run the discovery first (before any edits), record the full inventory in a fixture, and use that inventory as the change-impact map.

2. **Leaf 4 needs `generate-sitemap.ts` `buildPages()` and `validateSitemap()` work, not just schema work.** My position covered `sitemap.schema.json` (the four-edit translation per §RD#9) but stopped at the schema. Codex is right that the schema gate is necessary but not sufficient: the generator currently builds pages from slug pools, reads neighborhood/provider pools, and only emits `provider_name`/`city` as conditional fields. For `local_qa`, the generator must (a) emit `question_text` for every `question_detail` row drawn from `name-pools/qa-questions/<niche>/<region_or_default>.json`, (b) emit `topic_slug` for every `question_detail` and `topic_cluster` row drawn from `name-pools/qa-topics/<niche>.json`, (c) emit `geo_scope` for every `geo_cluster` row drawn from `name-pools/qa-geo-scopes/<region_or_default>.json`, (d) load and floor-check each of those pools before emission, and (e) `validateSitemap()` asserts every emitted row matches the schema's `if/then/else` requirements at runtime so a generator regression is caught at generation time, not pushed downstream into Leaf 3/Leaf 9. Without this, a passing schema and a passing generator can disagree silently — schema accepts a row missing `question_text` because the row's `page_kind` is `home`; generator emits a `question_detail` row missing `question_text` and `validateSitemap()` fails to catch it.

3. **Path A provenance uses the existing rendered-placement artifact, not a generic ledger.** My §RD checklist said the audit "loads `network_dilutor_ledger_path` content; classifies external links as `dilutor` (in ledger) or `explicit_cta` (not in ledger)". Codex is sharper: the existing on-disk artifacts are `write-pbn-content/data/weave-manifest.schema.json`'s `placed_dilutor_urls` and per-site `04-content/dilutors.json`. The right Path A audit consumes the same artifact content-weaver writes, keyed by exact `(site_id, page_slug, url)` triples. A URL that appears in the network-wide dilutor pool but was not rendered at a specific page slug must NOT be exempted — it is an explicit CTA at that page. This narrows the exemption from "URL is approved as a dilutor anywhere" to "URL was rendered as a dilutor at this exact site+page". Adopt Codex's framing verbatim: extend the existing weave-manifest or dilutors.json shape narrowly to record `(site_id, page_slug, url, kind=dilutor)` for every rendered placement, and have the audit fail closed on any non-client external anchor without a matching triple. This is also the right resolution for my Risk 11 (ledger fail-closed) — the artifact already exists; the audit just needs to consume it.

### Refine — four Codex points where I sharpen

4. **Leaf 3 ordering: after Leaf 4 row shape is locked.** Codex's RD#6 reorders Leaf 3 to land after Leaf 4. My §RD followed the brief's order (foundation → Leaf 2 → Leaf 4 → Leaf 7 → Leaf 3 → Leaf 9 → orchestrator → content-weaver). Codex's reordering is defensible: Leaf 3 templates encode the final sitemap-row field set (`question_text`, `topic_slug`, `geo_scope`, `parent_url_path` shape), and authoring Leaf 3 fixtures before Leaf 4 shape is concrete causes churn. Concede the reorder. New within-PR commit sequence: (1) foundation schemas, (2) Leaf 2, (3) Leaf 4 (schema + generator + validator + pools), (4) Leaf 7, (5) Leaf 3 (mapping + templates + forbidden + slots + negative fixtures), (6) Leaf 9 audit (with audit-rules.ts split per my §RD#11), (7) content-weaver, (8) orchestrator, (9) cross-cutting harnesses. The brief's execution-structure §13 should be updated to reflect this.

5. **`SKILL.md` frontmatter inventory.** Codex Risk 1 names "skill frontmatter/schema examples that validate the closed set" as part of the discovery target. My enumeration did not include `SKILL.md` files. Adopt: the `rg` inventory must cover `.claude/skills/*/SKILL.md` so any frontmatter that lists accepted `site_type` values (Leaf 3, Leaf 4, possibly others) is updated. The regression checklist line in `plan.md` ("No leaf's `SKILL.md` frontmatter regresses against the framework skill schema") already names the gate; the inventory makes it actionable.

6. **`schema.schema.json` at Leaf 3.** Codex names `arch-discover-page-schema/schema.schema.json` as an additional enum surface. My enumeration did not include it. Adopt: add `arch-discover-page-schema/schema.schema.json` to the inventory and to the cross-leaf identity assertion's known sites. The 14-site lower bound becomes 16+ once Codex's two additions plus any `SKILL.md` frontmatter hits are folded in. The inventory-driven approach in §Adopt#1 absorbs all of these.

7. **Order within the foundation-schema commit.** Codex's RD#1 lumps `pbn-network-config.schema.json`, `ledger.schema.json`, and examples into one foundation commit. Mine breaks the example-update into a separate sub-step. Codex's lump is better for atomicity (the schema's own examples must validate against the schema itself at every commit boundary). Adopt: foundation commit lands all of (`pbn-network-config.schema.json` shape changes + `ledger.schema.json` enum + both canonical examples) in one atomic commit. Schema-validation fixtures run green at that commit before any leaf is touched.

### Extend — my owned extensions Codex's position does not cover

These remain owned by me and are not addressed in Codex's independent position:

8. **`BRAND_ARCHETYPES` `as const` tuple extension at `generate-persona.ts:11-20`.** Codex's checklist says "Add Leaf 2 `local_qa` enum, 12 cells, site-type-scoped eligibility" without naming this upstream blocker. Without the tuple extension, `isBrandArchetype()` rejects the four new archetype names on the first cell-load, and operator-supplied `archetype_blacklist`/`archetype_override` containing the QA archetypes fail `validateHandoff()`. Order of edits is non-negotiable: `BRAND_ARCHETYPES` → `archetypes.json` → `siteTypeEligibility` → `selectCell()` refactor.

9. **`CANONICAL_PAGE_KINDS` `as const` tuple extension at `content-weaver-contract.ts:8-20`.** Codex's checklist says "Extend content-weaver with QA anatomies" generically. Without the tuple extension, `CanonicalPageKind` is the wrong union and every consumer that switches exhaustively fails to compile or silently widens. `bun run hooks:typecheck` post-edit is the safety net.

10. **Pool files for the four QA archetypes at `name-pools/<archetype>.json`.** Codex's checklist mentions QA question/topic/geo pools (Leaf 4 owns those) but does not call out the four `data/name-pools/{master_practitioner,patient_teacher,field_veteran,methodical_diagnostician}.json` pool files that `renderBusinessName()` requires for the QA business-name templates. `renderBusinessName()` halts on missing pool. Author the four pool files in the same commit as `BRAND_ARCHETYPES`.

11. **`forbidden_entities_per_site_type.local_qa` structured-shape translation.** Codex's checklist says "forbidden-entity rules" without specifying the `{type, scope, exceptions:[{page_kind, path}]}` shape. The brief's prose strings ("LocalBusiness anywhere") are not valid JSON for this file. My §RD#8 provides the verbatim translation.

12. **`site_type_distribution.required` extension as a backward-incompatible operator-config change.** Codex's position does not address that adding `"local_qa"` to the schema's `required` array breaks every existing on-disk operator config that omits `site_type_distribution.local_qa`. My §RD#2 covers the migration note in rollout. Adopt as written.

13. **Audit table in a new `audit-rules.ts` module with seven granular halt codes.** Codex's checklist says "Extend Leaf 9 audit" generically and Risk 9 mentions structured checks but does not split the rule data from the dispatch nor enumerate the halt codes. My §RD#11 + §RD#12 cover the module split and the seven codes (`JSON_LD_PARSE_FAILED`, `ENTITY_PLACEMENT_VIOLATION`, `ANSWER_AUTHOR_SHAPE_INCONSISTENT`, `CLIENT_ORIGIN_VIOLATION`, `QA_CTA_DENSITY_OUT_OF_BAND`, `MIN_FIELD_VIOLATION`, `DILUTOR_LEDGER_MISSING`). Each halt carries file path, page kind, offending payload excerpt, and the comparison context — making Risk 9 (subdomain confusion) debuggable.

14. **Per-page CTA-insertion plan generated upstream of content-weaver (deterministic exact-count selection).** Codex's checklist says "CTA density behavior" generically and does not call out the binomial-distribution drift problem. Per-page coin flips against `qa_client_cta_density` produce ~±0.10 noise on 20-40-page sites, pushing the actual ratio outside the `[0.20, 0.40]` band. Fix: generate the per-page CTA-bearing decision at link-plan time by picking exactly `round(density × N)` `question_detail` pages out of the network's `N` total via `hashIndex` against the network seed. Encode the per-page decision in `LinkPlanPage` (extend with `qa_client_cta: boolean`). Content-weaver follows the plan; the audit ratio check then passes by construction.

15. **`injectClientLink` chokepoint for QA-specific body-link exclusion.** Codex's checklist says "QA-specific body-link exclusion" without naming the function. My §RD#17 names `injectClientLink` (`content-weaver-contract.ts`) as the gating function: when `site_type === "local_qa"` AND `page_kind in ["topic_cluster", "geo_cluster"]`, push the link to footer regardless of the operator's `body_link_excluded_kinds`. Global default unchanged.

16. **Layout-rule section catalog dependencies.** Codex's RD#7 says "Add Leaf 7 layout rules" but does not call out that new section IDs (e.g., `QABody`, `AnswerCard`, `RelatedQuestions`, `ExpertCard`, `TopicQuestionList`, `GeoQuestionList`, `ExpertBio`) must exist in the section catalog or `assertPlanSectionsAvailable` halts. My §Risk 10 + §E2 checklist cover this. Reuse existing section IDs (`Header`, `Footer`, `CTA`, `Hero`) where shape allows.

### Net of the rebuttal

The merged path: take Codex's full independent position as the spine, fold in Codex's three sharper framings (§Adopt#1-3) and four refinements (§Refine#4-7), keep my nine owned extensions (§Extend#8-16), and reorder Leaf 3 to land after Leaf 4 per §Refine#4. The execution-structure §13 of `plan.md` should be rewritten to reflect: foundation → Leaf 2 → Leaf 4 (schema + generator + validator + pools) → Leaf 7 → Leaf 3 → Leaf 9 audit → content-weaver → orchestrator → cross-cutting harnesses. The Path A audit consumes content-weaver's `placed_dilutor_urls` artifact keyed by exact `(site_id, page_slug, url)` triples, not a generic ledger lookup. The cross-leaf identity assertion runs an `rg` inventory at execution time rather than relying on a hard-coded list. No substantive fork remains; synthesis can finalize on convergence.

### Second-Round Rebuttal Addendum (deeper-debate exception, written at user's explicit request)

Codex's rebuttal addendum lands four constructive refinements against my independent position and zero substantive disagreements. Three of them tighten framings I made loosely; one corrects an outright code-shape mistake. I concede all four. The synthesis target is unchanged in scope — every refinement here sharpens execution detail without reopening planning decisions or shifting work between leaves.

#### Concede 1 — inventory-driven assertion is the contract; "14 sites" is just the seed

Codex is right that "All 14 sites" risks freezing a stale count into the implementation plan. My §RD#18 enumeration was meant as a current-state lower bound, but the plan should not encode a number that goes silently wrong the moment a new skill grows a site-type closed set. The merged-plan instruction is sharper:

1. **Discovery step at execution time.** Before any edit, run `rg "fake_business|info_or_blog|review_or_comparison" -l` across `.claude/skills` and `.claude/workspaces/seo/satellite-network` (and any other repo locations the framework reaches). The result set is the change-impact map.
2. **Record the discovered inventory in a fixture.** The cross-leaf identity assertion's input is the recorded inventory, not a hard-coded list. The fixture file commits the list of hit paths plus the byte-identical expected enum/list content at each hit.
3. **Assertion fails closed on uncatalogued surfaces.** If a future skill author adds a new file containing the closed-set names without updating the inventory fixture, the assertion fails. That's the desired safety net.
4. **My 14-site enumeration is the seed.** It belongs in the implementation brief as the prior known surfaces (so the implementer doesn't start from zero), but the discovery step is authoritative.

My §I2 checklist line should be revised to: "Run the `rg` discovery, snapshot the result, author the inventory-driven assertion fixture against the snapshot." That's the operational instruction. The 14 paths in §RD#18 stay as documentation of the lower bound.

#### Concede 2 — persona eligibility must be key-based, not object-reference-based

Codex is right and this is a real code-shape mistake in my §RD#5. The expression `archetypes.cells.filter(c => siteTypeEligibility[site_type].includes(c))` is object-identity-based. It only works if `siteTypeEligibility[site_type]` contains the exact same object references that `archetypes.cells` produces — but `archetypes.cells` is rebuilt from JSON every `generatePersona()` invocation (`generate-persona.ts:282`), so object identity is not stable. The filter would silently return an empty list on every reload that re-parses the JSON.

The correct shape uses stable string keys. Two clean options:

**Option A — archetype-level scope (recommended).** Eligibility names only archetypes; temperaments stay unconstrained and are handled by the existing blacklist mechanism downstream:
```ts
const siteTypeEligibility: Record<SiteType, readonly BrandArchetype[]> = {
  fake_business: ["family_owned", "clinical", "editorial", "local_expert", "luxury", "eco", "pragmatic", "disruptor"],
  review_or_comparison: ["family_owned", "clinical", "editorial", "local_expert", "luxury", "eco", "pragmatic", "disruptor"],
  info_or_blog: ["family_owned", "clinical", "editorial", "local_expert", "luxury", "eco", "pragmatic", "disruptor"],
  local_qa: ["master_practitioner", "patient_teacher", "field_veteran", "methodical_diagnostician"]
};
const eligibleCells = archetypes.cells.filter(c => siteTypeEligibility[inputs.site_type].includes(c.brand_archetype));
```

**Option B — cell-key-level scope.** Stable cell-key membership check:
```ts
const eligibleKeys = new Set<string>(siteTypeEligibility[inputs.site_type]); // entries like "family_owned:warm"
const eligibleCells = archetypes.cells.filter(c => eligibleKeys.has(`${c.brand_archetype}:${c.temperament}`));
```

Option A is simpler and matches the planning brief's intent (the new 12-cell `local_qa` pool is exactly 4 archetypes × all 3 temperaments). Option B is more granular but the planning brief does not need per-temperament exclusion. Recommend **Option A**. Lock the existing-three-site-type eligibility to the unchanged 8-archetype list; lock `local_qa` to the 4 new archetypes. The 24-cell preservation invariant for the existing three site types follows by construction (8 archetypes × 3 temperaments still yields 24 cells). The byte-identical regression-fixture gate still applies.

#### Concede 3 — QA body-link exclusion moves to link-plan generation, not `injectClientLink`

Codex is right and this is also a code-shape correction. `LinkPlanPage` at `content-weaver-contract.ts:34-44` exposes `slug`, `page_kind`, and `client_link: {url, anchor_type, anchor_text, position}` — but no `site_type`. My §RD#17 instructed `injectClientLink` to gate on `site_type === "local_qa"`, which requires either extending `LinkPlanPage` with a `site_type` field or threading the site's `site_type` through the content-weaver dispatch separately. Both are noisier than the alternative.

The cleaner placement is the link-plan generator (`write-network-link-plan` and/or upstream), which already reads the network config and knows both `site_type` and `page_kind` for every page. The generator sets `client_link.position = "footer"` directly for `local_qa.topic_cluster` and `local_qa.geo_cluster`. Content-weaver becomes a follower: `injectClientLink` honors whatever position the link plan says and does not silently reinterpret it.

Two concrete revisions to my plan:
- **Move §RD#17 from `injectClientLink` to link-plan generation.** The QA-specific exclusion lives where both inputs are naturally available. My §H2 checklist line "`injectClientLink`: when the resolved page's `site_type === "local_qa"` AND `page_kind in ["topic_cluster", "geo_cluster"]`, push the link to footer position" is replaced with a link-plan-time rule.
- **Content-weaver asserts the contract, does not enforce it.** Add a content-weaver-side assertion: for any rendered `local_qa.topic_cluster` or `local_qa.geo_cluster` page, the emitted `client_link.position` must equal `"footer"`. If a link plan arrives with `position: "body"` on those page kinds, content-weaver halts (`QA_BODY_LINK_PLAN_VIOLATION`). This catches a link-plan-generator regression without making content-weaver site-type-aware.

This is also consistent with my §RD#16 framing for CTA-insertion: the decision lives upstream in the link plan, content-weaver follows. Both QA-specific link-policy behaviors (CTA insertion gated by density, body-position exclusion on cluster pages) collapse into the same upstream-decision pattern. Cleaner architecture.

#### Concede 4 — `DILUTOR_LEDGER_MISSING` vs `CLIENT_ORIGIN_VIOLATION` are different failures

Codex is right that my §RD#12 enumeration collapsed two distinct failure modes into one halt code. The semantic distinction matters for operator debuggability:

- **Case (a) — planned dilutor with missing provenance.** A non-client external link was *intended* to be a dilutor placement (its URL appears in the approved dilutor pool AND the page was scheduled to receive a dilutor placement) but the rendered manifest's `placed_dilutor_urls` triple `(site_id, page_slug, url)` is missing. Diagnosis: content-weaver failed to record the placement. Halt code: `DILUTOR_LEDGER_MISSING`. Fix: look at the manifest-write path in `injectDilutors`.

- **Case (b) — unauthorized non-client external link.** A non-client external link was *not* planned as a dilutor (its URL is not in the approved pool, or no dilutor placement was scheduled for this page) and its origin ≠ normalized `client.primary_site`. Diagnosis: content-weaver emitted an unauthorized third-party link. Halt code: `CLIENT_ORIGIN_VIOLATION`. Fix: look at the content-weave output for accidental third-party anchors.

How to distinguish (a) from (b) in the audit:
- The approved-dilutor pool is loaded from `approved_dilutor_pool_path` (foundation config) and the per-page schedule is loaded from the link plan or the dilutor-injection plan.
- For each non-client external link emitted on a page:
  1. If the URL is in the approved pool AND a dilutor placement was scheduled for that page AND the `(site_id, page_slug, url)` triple is missing from `placed_dilutor_urls` → `DILUTOR_LEDGER_MISSING`.
  2. Otherwise (URL not in pool, or no placement scheduled, or origin just doesn't match) → `CLIENT_ORIGIN_VIOLATION`.

Revised §RD#12 halt-code list:
- `JSON_LD_PARSE_FAILED` — JSON parse only
- `ENTITY_PLACEMENT_VIOLATION` — type at a forbidden position
- `ANSWER_AUTHOR_SHAPE_INCONSISTENT` — Person/Organization mixed within the network
- `CLIENT_ORIGIN_VIOLATION` — non-client external link without dilutor provenance, or JSON-LD URL-like field whose origin ≠ normalized `client.primary_site` (catch-all for the unauthorized case)
- `QA_CTA_DENSITY_OUT_OF_BAND` — `question_detail` CTA ratio outside `[0.20, 0.40] ± fixture tolerance`
- `MIN_FIELD_VIOLATION` — `Question.text` or `Answer.text` below minimum length
- `DILUTOR_LEDGER_MISSING` — narrower: rendered link matches a planned dilutor URL but `(site_id, page_slug, url)` triple is missing from `placed_dilutor_urls`
- `QA_BODY_LINK_PLAN_VIOLATION` (added per §Concede 3) — content-weaver detected a `body` position on a `local_qa.{topic_cluster, geo_cluster}` page; link-plan-generator regression

Each halt continues to carry file path, page kind, offending payload excerpt, and comparison context.

#### Lock — uncontested items from Codex's rebuttal

Codex's rebuttal accepts without pushback:
- `BRAND_ARCHETYPES` `as const` tuple extension order-of-edits.
- `CANONICAL_PAGE_KINDS` `as const` widening with `bun run hooks:typecheck` exhaustiveness safety net.
- Four QA archetype name-pool files at `data/name-pools/{master_practitioner,patient_teacher,field_veteran,methodical_diagnostician}.json`.
- `mapping.json` requires `site_types` array extension plus the new `local_qa` cells block plus the new `forbidden_entities_per_site_type.local_qa` entries.
- `forbidden_entities_per_site_type.local_qa` structured-shape translation into `{type, scope, exceptions:[{page_kind, path}]}`.
- `sitemap.schema.json` four-edit translation.
- `pbn-network-config.schema.json` examples block must include both QA-bearing and QA-less examples.
- `site_type_distribution.required` extension as a backward-incompatible operator-config change requiring atomic framework-fixture update plus rollout migration note.
- `audit-rules.ts` module split (the halt-code semantics are the only thing Codex tightened; the module split itself is uncontested).
- Deterministic upstream CTA-insertion plan via exact-count selection rather than per-page coin flips.
- Layout-rule section-catalog dependencies for the 5 QA layout rules.
- Leaf 3 reorders to land after Leaf 4 row shape is locked.

Lock all of these into synthesis without further debate.

#### Net of the second round

Synthesis can finalize on full convergence. Concede 4 sharpenings:
1. Cross-leaf identity assertion runs an `rg` discovery snapshot at execution time; the 14-site enumeration is the seed, not the contract.
2. Persona eligibility uses `Record<SiteType, readonly BrandArchetype[]>` archetype-level scope (Option A), not object-reference filtering.
3. QA-specific body-link exclusion moves to the link-plan generator; content-weaver follows the plan and asserts the contract with `QA_BODY_LINK_PLAN_VIOLATION`.
4. `DILUTOR_LEDGER_MISSING` reserved for planned-dilutor-with-missing-provenance; `CLIENT_ORIGIN_VIOLATION` is the catch-all for unauthorized non-client external links.

Combined with the first round's adoptions (inventory-driven enum assertion, Leaf 4 generator+validator work, exact-rendered-placement Path A provenance, Leaf 3-after-Leaf 4 ordering), the merged execution-structure remains: foundation → Leaf 2 → Leaf 4 (schema + generator + validator + pools) → Leaf 7 → Leaf 3 → Leaf 9 audit → content-weaver → orchestrator → cross-cutting harnesses. No substantive fork remains; the synthesizer can rewrite `plan.md` as one coherent execution brief and advance the issue from `I-draft` to `I-synth`.

## Addendum Log

- 2026-05-05: Initial implementation skeleton placeholder created at issue creation time.
- 2026-05-10: Operator scrapped `local_directory` direction; placeholder bodies were never populated for that direction.
- 2026-05-10: Independent implementation position written from `implementation/plan.md` plus inherited `planning/plan.md` plus live-repo verification of: `arch-define-entity/scripts/generate-persona.ts:11-23,180-231,282-414` (`BRAND_ARCHETYPES`/`SITE_TYPES`/`isBrandArchetype()`/`selectCell()`/`renderBusinessName()`/`templateByType`); `arch-define-entity/data/archetypes.json` (24 cells confirmed: 8 archetypes × 3 temperaments); `arch-randomize-pbn-anatomy/data/sitemap.schema.json:1-310` (top-level `site_type` enum at 25-30, page-kind enum at 86-98, conditional precedent at 129-211, file-level `allOf` site-type-keyed page-kind enums at 216+); `arch-randomize-pbn-anatomy/data/page-mix-tables.json`; `arch-randomize-pbn-anatomy/data/parent-child-rules.json`; `arch-discover-page-schema/mapping.json` (structured `forbidden_entities_per_site_type` shape with `{type, scope, exceptions:[{page_kind, path}]}`); `design-pick-from-pool/data/page-kind-layout-rules.json` (15 existing rules across 3 site types); `design-pick-from-pool/scripts/generate-layout-plan.mjs:48-77,120-128,136-139` (`PAGE_KIND_LAYOUT_RULE_MISSING` halt and `assertPlanSectionsAvailable`); `test-audit-pbn-network/scripts/audit-core.ts:780-880` (`checkSchemaValidity()` JSON.parse-only at 806-817, `coefficientOfVariation`, `buildPairwiseResults`, `pairwiseResults`); `pbn-network-config.schema.json:100-340,880-1000` (`client.primary_site` at 110-113, `site_type_distribution` typed-object shape at 166-188, `link_payload_config` at 206-233, `dilutor_*` cluster at 290-335, `$defs/site/site_type` at 896-902, `$defs/site_override/overrides/site_type` at 980-986); `ledger.schema.json:160-190` (`site_type` at `$defs/site_ledger:176-189`); `write-pbn-content/scripts/content-weaver-contract.ts:6-20` (`CANONICAL_PAGE_KINDS` `as const` tuple); `write-pbn-content/scripts/per-site-dispatch.ts:1-78` (`injectClientLink`, `injectDilutors`, weave-manifest `links: [{kind: "client"}]` recording). `implementation/codex.md` was NOT read for this pass (independent position pass per consult-issue Standard Review Sequence). Position concurs with the brief's spine and adds 12 concrete code-shape sharpenings the brief currently leaves implicit, plus 14 execution-time risks and 11 supplementary checklist items.
- 2026-05-11: Rebuttal addendum written against Codex's independent implementation position. Convergence on every load-bearing call (atomic PR, foundation-first ordering, byte-identical regression, site-type-scoped persona eligibility, `templateByType`/`SITE_TYPES` co-shipment, Leaf 7/Leaf 4 co-shipment, `Answer.author` shape consistency, exact-origin normalization, structured audit). Adopted three Codex framings I missed: (1) inventory-driven enum-identity assertion via `rg` discovery at execution time, not a hard-coded 14-site list — my enumeration is the lower bound; (2) Leaf 4 needs `buildPages()` and `validateSitemap()` work, not just `sitemap.schema.json` — schema can pass while generator emits incomplete rows; (3) Path A audit consumes content-weaver's existing `placed_dilutor_urls` artifact (per `write-pbn-content/data/weave-manifest.schema.json`) keyed by exact `(site_id, page_slug, url)` triples, not a generic ledger lookup. Refined four points: Leaf 3 reorders to land after Leaf 4 shape is locked; `SKILL.md` frontmatter and `arch-discover-page-schema/schema.schema.json` added to discovery scope; foundation-schema commit lumps `pbn-network-config.schema.json` + `ledger.schema.json` + both canonical examples atomically. Kept nine owned extensions Codex's position does not cover: `BRAND_ARCHETYPES` tuple extension order-of-edits, `CANONICAL_PAGE_KINDS` tuple widening with `bun run hooks:typecheck` exhaustiveness safety net, four QA archetype name-pool files, `forbidden_entities_per_site_type` structured-shape translation, `site_type_distribution.required` backward-incompatibility migration note, `audit-rules.ts` module split with seven granular halt codes, deterministic upstream CTA-insertion plan to avoid binomial-distribution drift, `injectClientLink` body-link gating chokepoint, layout-rule section-catalog dependencies. No substantive fork remains; synthesis can finalize on convergence with the merged execution-structure: foundation → Leaf 2 → Leaf 4 (schema + generator + validator + pools) → Leaf 7 → Leaf 3 → Leaf 9 audit → content-weaver → orchestrator → cross-cutting harnesses. Codex's rebuttal addendum was NOT read for this pass (rebuttal pass targets only Codex's independent position per consult-issue Standard Review Sequence).
- 2026-05-11: Second-round rebuttal addendum written at user's explicit request (deeper-debate exception). Targeted Codex's first rebuttal addendum. Conceded four refinements: (1) inventory-driven assertion is the contract — the `rg` discovery snapshot is authoritative, the 14-site enumeration in §RD#18 is the documented seed only; cross-leaf assertion fails closed on uncatalogued surfaces; (2) persona eligibility must be key-based via `Record<SiteType, readonly BrandArchetype[]>` archetype-level scope (Option A), not object-reference filtering — my §RD#5 expression `archetypes.cells.filter(c => siteTypeEligibility[site_type].includes(c))` was a real code-shape mistake because `archetypes.cells` is rebuilt from JSON every invocation and object identity is not stable; (3) QA-specific body-link exclusion moves from `injectClientLink` to the link-plan generator since `LinkPlanPage` does not expose `site_type`; content-weaver becomes a follower with a new `QA_BODY_LINK_PLAN_VIOLATION` assertion catching link-plan-generator regressions; (4) `DILUTOR_LEDGER_MISSING` semantics narrowed to "planned dilutor with missing `(site_id, page_slug, url)` provenance" so the operator-debug message points at the manifest-write path; unauthorized non-client external links collapse into `CLIENT_ORIGIN_VIOLATION` as the catch-all. Locked twelve uncontested items from Codex's rebuttal (BRAND_ARCHETYPES order-of-edits, CANONICAL_PAGE_KINDS widening, QA pool files, mapping.json edits, structured forbidden-entities shape, sitemap.schema.json four edits, both-branch foundation examples, required-array migration, audit-rules.ts module split, upstream CTA-insertion plan, layout-rule section-catalog deps, Leaf 3 reordering). No substantive fork remains. Codex's rebuttal-of-rebuttal was NOT read (per consult-issue Standard Review Sequence; rebuttal pass targets the peer's independent position only, even in the deeper-debate exception unless the user explicitly opens a third round).
