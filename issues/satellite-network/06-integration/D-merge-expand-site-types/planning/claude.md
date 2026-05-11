# Position

Ship `local_qa` as the fourth closed-set site type. Treat the brief as fundamentally correct and approvable, but apply five concrete corrections to the foundation-schema and link-policy plumbing before the implementation phase opens. The four highest-value corrections are: (1) drop the proposed `client_domain` field — `client.primary_site` already exists and is the canonical client target; (2) put expert identity on the foundation `client.*` object, not on the persona output; (3) place QA link-density inside `link_payload_config` rather than as a freestanding network-level field; (4) align the conditional sitemap schema additions with the actual `page_kind`-keyed precedent (`provider_name`, `city`), not a `site_type`-keyed precedent. The fifth correction is mechanical: extending `site_type_distribution` is a typed-object shape change, not an enum widening, and the brief should call out the exact required-field additions across both `$defs/site/site_type` and `$defs/site_override/overrides/site_type` plus the canonical examples.

Beyond those corrections, the brief is execution-grade. The page-kind set, page-mix band, hub-and-spoke IA, archetype family of 12 cells, site-type-scoped persona eligibility, runtime audit upgrades, and one-coordinated-PR rollout are all correct. The audit needs to grow from `JSON.parse()` only to structured entity-placement and link-policy checks; that scope is correctly captured. Leaf 7 layout-rule coverage, foundation-schema example updates, and the 30 byte-identical regression fixtures are all correctly load-bearing.

# Recommended Direction

## Foundation-schema corrections (these reshape part of the brief)

1. **Use `client.primary_site` as the single-client target, not a new `client_domain` field.** `pbn-network-config.schema.json` already requires `client.primary_site` (URI format) on the `client` object. Adding `client_domain` introduces two operator-entered truths for the same concept and invites silent drift between schema discovery, content weaving, and audit. The audit's domain-only comparison should be derived from `client.primary_site` at validation time — normalize once, pass that normalized value through Leaves 3/9 and content-weaver. The brief's checklist item "Verify or add `client_domain` field" should resolve to "use `client.primary_site`; do not add a parallel field."

2. **Put expert identity on `client.*`, not on persona output.** A `local_qa` `Answer.author` represents the real client expert, not a fictional satellite-site persona. Add `client.expert_name` (string) and `client.expert_title` (string) as optional fields under `client` on `pbn-network-config.schema.json`. When both are present, `Answer.author` is a `Person` whose `name`/`jobTitle` come from these fields and whose `sameAs` equals `client.primary_site`. When absent, `Answer.author` falls back to an `Organization` with `name = client.name` and `url = client.primary_site`. Leaf 2's persona generator should not invent person-level identity for the client; that role belongs to the network config.

3. **Place QA link-density inside `link_payload_config`.** `link_payload_config.body_link_rate_per_site` (default 0.4) already exists as a network-level fraction-of-pages knob. The QA `client_link_density ∈ [0.20, 0.40]` is the same family of knob — it controls per-page CTA-link insertion. Add `link_payload_config.qa_client_cta_density` (number, range [0.20, 0.40], required when any `local_qa` site exists in the network) rather than a freestanding network-level field. Co-locating with the existing link-policy block is how the host codebase already organizes this concern.

4. **Update `body_link_excluded_kinds` default to handle QA page kinds.** The current default is `["home", "about", "contact"]`. For QA, the natural exclusions include `topic_cluster` and `geo_cluster` so the explicit body link concentrates on `question_detail` pages where the answer-author chain is the dominant link mechanic. Either update the default to `["home", "about", "contact", "topic_cluster", "geo_cluster"]` or document that operators must extend the list when using `local_qa`. Recommend the former.

5. **`site_type_distribution` is a typed object, not an enum.** The brief should explicitly call out the four concrete shape changes required on `pbn-network-config.schema.json`:
   - Add `"local_qa"` as a fourth required field name under `strategy.site_type_distribution.required`.
   - Add the `local_qa` integer property under `strategy.site_type_distribution.properties`.
   - Add `"local_qa"` to the enum at `$defs/site/site_type`.
   - Add `"local_qa"` to the enum at `$defs/site_override/overrides/site_type`.
   - Update `examples/` canonical examples to include at least one `local_qa` site and a `site_type_distribution.local_qa` count.
   Same call-outs apply to `ledger.schema.json` for the matching `site_type` enum.

## Conditional sitemap precedent

Align the brief's wording with the actual precedent in `arch-randomize-pbn-anatomy/data/sitemap.schema.json` lines 129-170: the `if/then/else` blocks for `provider_name` and `city` are keyed on `page_kind`, not on `site_type`. The new QA fields follow that pattern exactly:

- `question_text` required when `page_kind == "question_detail"`; forbidden otherwise.
- `topic_slug` required when `page_kind in ["topic_cluster", "question_detail"]`; forbidden otherwise.
- `geo_scope` required when `page_kind == "geo_cluster"`; forbidden otherwise.

This avoids introducing a parallel `site_type`-keyed branch type that the schema does not currently use.

## Determinism and persona

6. **Site-type-scoped persona eligibility is the only safe fix.** `selectCell()` at `generate-persona.ts:348-364` resolves `pick(eligible, deterministicSeed, 'persona-cell')` through `hashIndex(eligible.length, ...)`. Adding 12 cells globally would shift `eligible.length` for the existing three site types and silently change every previous deterministic pick. The fix is exactly the brief's: keep eligibility a `Record<SiteType, ArchetypeCell[]>` so existing site types keep their original 24-cell pool and `local_qa` gets the 12 new expert-explainer cells. Lock the determinism contract with 30 byte-identical regression fixtures (10 personas × 3 site types × 1 niche+geo).

7. **Lock archetype names now.** Use `master_practitioner`, `patient_teacher`, `field_veteran`, `methodical_diagnostician` × `warm | neutral | sharp` = 12 cells. Names follow the existing underscore convention. Do not add a fifth archetype — the four cover the operator's expert-explainer voice space cleanly.

8. **Add the `local_qa` entry to `templateByType` in `renderBusinessName()`.** Without it, `renderBusinessName()` halts at a missing key. The QA business-name templates should bias toward expert-publication shapes (`{geo} {topic} Answers`, `{descriptor} {topic} Q&A`, `{stem} {topic} Expert`); final templates lock in synthesis.

## Schema templates and audit

9. **Confirm 5 template skeletons in Leaf 3.** `qa-home.json`, `qa-question-detail.json`, `qa-topic-cluster.json`, `qa-geo-cluster.json`, `qa-about.json`. The `qa-question-detail.json` skeleton must root `Question` inside `QAPage` and root `Answer` inside `Question.acceptedAnswer` (primary) or `Question.suggestedAnswer` (additional). Every `Answer.author.sameAs` is templated to the value derived from `client.primary_site`.

10. **Audit upgrade scope is correct.** Replace the `JSON.parse()`-only check with structured entity-placement plus link-policy enforcement. The exception table should encode all five families:
    - `LocalBusiness` allowed at top-level on `fake_business.*` (existing).
    - `LocalBusiness` allowed as `Review.itemReviewed` on `review_or_comparison.provider_review` (existing).
    - `QAPage` allowed only on `local_qa.question_detail` (new).
    - `Question` allowed only inside `QAPage` (new).
    - `Answer` allowed only inside `Question.acceptedAnswer`/`Question.suggestedAnswer` (new).
    The link-policy check should compare every `<a href>` external target and every JSON-LD `url`/`sameAs`/`isBasedOn` external value against the normalized `client.primary_site` domain. Internal navigation within the satellite site is allowed.

11. **`client_link_density` ratio audit.** Across the network's `question_detail` pages, the actual ratio of pages emitting an explicit external client CTA must fall within `[0.20, 0.40]` ± fixture tolerance. This is a network-level audit, not a per-site audit; co-locate it with the existing network-level audit checks rather than per-site.

## Pool ownership

12. **Leaf 4 owns the new pools.** The convention is already at `arch-randomize-pbn-anatomy/data/name-pools/`. New pools:
    - `name-pools/qa-questions/<niche>/<region_or_default>.json` — fictional question prompts (naive-reader voice).
    - `name-pools/qa-topics/<niche>.json` — topic-cluster names.
    - `name-pools/qa-geo-scopes/<region_or_default>.json` — reuse existing geography/neighborhood data where available; otherwise add per-region files.
    Pool-floor tests must guarantee `floor >= max draw` (i.e., for a 40-question max, the pool floor is 40+ entries with smell tests for duplicates/near-duplicates). No deterministic fallback generation.

## Rollout

13. **One coordinated PR.** The closed enum touches Leaves 2/3/4/7/9, foundation schemas, orchestrator, and content-weaver. A staged rollout would create a window where Leaf 4 knows about `local_qa` but Leaf 7 halts on `PAGE_KIND_LAYOUT_RULE_MISSING` for `local_qa/*`, or where the audit accepts QA pages that Leaf 3 cannot generate. Atomic merge eliminates that window. Run all 30 regression fixtures plus the 10 acceptance fixtures green before merge.

# Risks

1. **Duplicate client target if `client_domain` lands.** If the brief is implemented as written and adds `client_domain` while `client.primary_site` continues to exist, two operator-entered URLs become possible truths. The smallest fix is to never add `client_domain` and treat `client.primary_site` as canonical with one normalized domain comparison.

2. **Fictional expert identity if persona owns expert name.** If Leaf 2's persona output gains an `expert_name` field and the audit accepts it as `Answer.author`, the satellite site can advertise a fabricated person as the client's expert. The smallest fix is to source expert identity from `client.expert_name`/`client.expert_title` on the network config and allow `Organization` author when person-level data is absent.

3. **Persona determinism regression on the existing three site types.** Without site-type-scoped eligibility, adding 12 cells changes `eligible.length` and breaks every previous deterministic pick. The smallest fix is the brief's: site-type-scoped eligibility plus 30 byte-identical regression fixtures gating merge.

4. **Audit remains ceremonial if structured checks are deferred.** `checkSchemaValidity()` only does `JSON.parse()` today. If the audit is extended only with new template files and not with structured entity-placement and link-policy checks, the runtime accepts every JSON-LD payload that parses, including `LocalBusiness` on `local_qa.question_detail` or `Answer.author.sameAs` pointing at a non-client domain. The smallest fix is a structured `(site_type, page_kind, allowed_position)` table plus URL-target comparison against the normalized `client.primary_site` domain.

5. **`link_payload_config` drift if QA density lands as a freestanding field.** The existing `body_link_rate_per_site` is the precedent; placing QA density elsewhere creates two parallel link-policy surfaces. The smallest fix is to put QA density inside `link_payload_config` as a sibling field.

6. **`body_link_excluded_kinds` default is wrong for QA.** The current default `["home", "about", "contact"]` allows body-link insertion on `topic_cluster` and `geo_cluster`, which dilutes the implicit `Answer.author` chain on `question_detail` and creates link-pattern noise. The smallest fix is to extend the default with `topic_cluster` and `geo_cluster`.

7. **`renderBusinessName()` halts on missing site type.** `templateByType: Record<SiteType, ...>` requires every `SiteType` enum value to have a template entry. Adding `local_qa` to the enum without adding the templates halts the persona generator at runtime. The smallest fix is to ship the templates in the same change that adds the enum value.

8. **Page-kind layout halt on missing rules.** `generate-layout-plan.mjs:53,77` halts with `PAGE_KIND_LAYOUT_RULE_MISSING` for any unrecognized `<site_type>/<page_kind>` key. Shipping Leaf 4 without Leaf 7's matching rules would brick the design picker for `local_qa/*`. The smallest fix is the brief's: 5 layout rules and fixture coverage in the same merge.

9. **Conditional sitemap precedent is keyed on `page_kind`, not `site_type`.** The brief's wording suggests `site_type`-keyed conditionals. The actual precedent is `page_kind`-keyed. Implementing as written would create a parallel branching style that future page kinds across other site types would have to argue against. The smallest fix is to mirror the existing `provider_name`/`city` precedent verbatim.

10. **Pool floor too small for the question-count band.** The page mix requires up to 40 `question_detail` pages per site. If the QA-question pool ships with fewer than 40 entries per `<niche>/<region>` slice, the random pick will repeat or halt. The smallest fix is a pool-floor test asserting `entries >= max_draw + buffer` and a smell test for near-duplicates.

11. **`site_type_distribution` example drift.** The schema's `examples/` block needs the `local_qa` count and at least one `local_qa` site under `sites[]`. If only the `required` array and `properties` are updated and the example is not, the example fails its own schema. The smallest fix is to update both in the same commit.

12. **Cross-leaf enum-identity regression.** Five separate enums must agree character-for-character: foundation `pbn-network-config.schema.json` (two locations), `ledger.schema.json`, Leaf 2 `SITE_TYPES`, Leaf 4 `SiteType`, orchestrator catalog. A single mismatch is silent at parse time and explodes downstream. The smallest fix is a cross-leaf enum-identity assertion fixture in the regression harness.

# Simpler Alternative

The simpler alternative is to model Q&A as `info_or_blog` with article pages titled as questions and the answer prose as the article body. This avoids extending the closed-set enum, avoids introducing `QAPage`/`Question`/`Answer` schema, avoids site-type-scoped persona eligibility, avoids audit upgrades for entity placement, and avoids the conditional sitemap field additions.

I do not recommend it. The reason this issue exists is footprint diversification: the operator is paying complexity now to ship a structurally distinct site type that can't be collapsed into the existing publisher voice. Reducing `local_qa` to "blog with question-shaped headlines" loses every reason to do this work — same schema family as `info_or_blog`, same voice family, same IA, same audit allowlist. The implicit-backlink mechanic via `Answer.author.sameAs` only exists when the page actually carries `QAPage`+`Question`+`Answer` structure. Without it, the operator gains nothing beyond a stylistic variant of an existing site type.

The legitimate simpler path inside this issue is to defer `geo_cluster` (drop to 4 page kinds) until usage data shows it's worth its complexity. I do not recommend that either — geo-scoped collection pages are a meaningful local-relevance signal and the cost of adding them now is small compared to their later cost.

# Checklist

## A. Foundation schemas (block before phase advance)

- [ ] Drop `client_domain` from the brief; use `client.primary_site` as the single-client target.
- [ ] Add `client.expert_name` (string, optional) and `client.expert_title` (string, optional) to `pbn-network-config.schema.json` for QA `Answer.author` rendering.
- [ ] Add `link_payload_config.qa_client_cta_density` (number, range [0.20, 0.40], required when any `local_qa` site exists).
- [ ] Update `link_payload_config.body_link_excluded_kinds` default to `["home", "about", "contact", "topic_cluster", "geo_cluster"]`.
- [ ] Add `"local_qa"` to `strategy.site_type_distribution.required` and `properties` (integer count, minimum 0).
- [ ] Add `"local_qa"` to `$defs/site/site_type` enum.
- [ ] Add `"local_qa"` to `$defs/site_override/overrides/site_type` enum.
- [ ] Update canonical examples to include `site_type_distribution.local_qa` and at least one `local_qa` site with persona-angle and target keywords filled.
- [ ] Add `"local_qa"` to `ledger.schema.json` site `site_type` enum.
- [ ] Update `ledger.schema.json` canonical example.

## B. Leaf 2 (`arch-define-entity` / persona-generator)

- [ ] Add `"local_qa"` to `SITE_TYPES` enum.
- [ ] Author 12 archetype cells in `archetypes.json` for `master_practitioner | patient_teacher | field_veteran | methodical_diagnostician` × `warm | neutral | sharp`.
- [ ] Introduce `siteTypeEligibility: Record<SiteType, ArchetypeCell[]>` with the existing 24-cell set mapped to the existing three site types and the 12 new cells mapped to `local_qa` only.
- [ ] Refactor `selectCell()` to filter by `siteTypeEligibility[inputs.site_type]` first, then apply blacklist.
- [ ] Add `local_qa` entry to `templateByType` in `renderBusinessName()` (3 templates minimum).
- [ ] Verify the existing three site types' `eligible.length` is byte-identically unchanged.
- [ ] Acceptance harness: `(niche=hvac, geo=phoenix-az, site_type=local_qa)` × 10 personas, full output snapshotted.
- [ ] Regression harness: 30 byte-identical fixtures for the existing three site types (10 × 3).
- [ ] Document persona person-name handling: persona output does NOT contain `expert_name` or `expert_title`; those fields live on `client.*`.

## C. Leaf 3 (`arch-discover-page-schema`)

- [ ] Add 5 mapping cells in `mapping.json`: `local_qa.{home, question_detail, topic_cluster, geo_cluster, about}`.
- [ ] Author `qa-home.json` template skeleton.
- [ ] Author `qa-question-detail.json` template skeleton with `QAPage` rooting `Question` rooting `Answer` (and `Answer.author` resolved from `client.expert_name`/`client.expert_title` or `Organization` fallback; `Answer.author.sameAs = client.primary_site`).
- [ ] Author `qa-topic-cluster.json` template skeleton.
- [ ] Author `qa-geo-cluster.json` template skeleton.
- [ ] Author `qa-about.json` template skeleton.
- [ ] Extend `02-schema/schema.example.json` with a `local_qa` reference example covering all 5 page kinds.
- [ ] Extend `forbidden_entities_per_site_type` with the QA rejection rules.
- [ ] Update `slots.md` with new slot names: `question_text`, `answer_body`, `topic_blurb`, `geo_blurb`, `expert_bio`.
- [ ] Negative fixtures: 4 cases (Question outside QAPage; Answer outside Question; LocalBusiness on `local_qa.*`; external link to non-client domain).

## D. Leaf 4 (`arch-randomize-pbn-anatomy`)

- [ ] Extend `SiteType`, page-kind unions, `siteTypePageKinds` with `local_qa` and its 5 page kinds.
- [ ] Extend `page-mix-tables.json` with `local_qa` band: range [26, 51], floor enforcement on `question_detail >= 20`.
- [ ] Extend `parent-child-rules.json` with `local_qa` hub-and-spoke IA.
- [ ] Extend `sitemap.schema.json` with three new `if/then/else` blocks keyed on `page_kind` (matching the existing `provider_name`/`city` precedent), not on `site_type`.
- [ ] Author `name-pools/qa-questions/<niche>/<region_or_default>.json` pools.
- [ ] Author `name-pools/qa-topics/<niche>.json` pools.
- [ ] Author or reuse `name-pools/qa-geo-scopes/<region_or_default>.json`.
- [ ] Author or extend `name-pools/README.md` with QA pool documentation.
- [ ] Update closed-set rule documentation: enum size 3 → 4.
- [ ] Acceptance harness: 10-invocation fixture for `local_qa`.
- [ ] Pool-floor tests: `floor >= max_draw` for each new pool.
- [ ] Pool-smell tests: duplicates and near-duplicates within each pool slice.

## E. Leaf 7 (`design-pick-from-pool`)

- [ ] Add 5 entries to `data/page-kind-layout-rules.json` for `local_qa.{home, question_detail, topic_cluster, geo_cluster, about}` keyed `<site_type>/<page_kind>`.
- [ ] Extend `test/fixtures/leaf4-page-kinds.json` with `local_qa` page-kind coverage.
- [ ] Verify the `PAGE_KIND_LAYOUT_RULE_MISSING` halt at `generate-layout-plan.mjs:53,77` is unreachable for `local_qa/*`.
- [ ] Layout-rule fixture coverage tests for every new page kind.

## F. Leaf 9 audit (`test-audit-pbn-network`)

- [ ] Replace `checkSchemaValidity()`'s parse-only check with a structured entity-placement table at `(site_type, page_kind, allowed_position)`.
- [ ] Encode all five exception families (2 existing + 3 new for QA).
- [ ] Implement minimum-fields contract on `Question.text` and `Answer.text`.
- [ ] Implement single-client link policy: every `<a href>` external target compared against the normalized `client.primary_site` domain.
- [ ] Implement single-client policy for JSON-LD `url`/`sameAs`/`isBasedOn` external values.
- [ ] Implement `client_link_density` ratio audit: actual ratio of `question_detail` pages emitting explicit external CTA across the network falls within [0.20, 0.40] ± fixture tolerance.
- [ ] Implement rejection rules: `LocalBusiness`/`Review`/`AggregateRating` anywhere on `local_qa.*`.
- [ ] Extend regression harness: 10 personas × 3 existing site types × 1 niche+geo = 30 byte-identical fixtures.

## G. Orchestrator

- [ ] Extend the orchestrator's site-type catalog with `local_qa`.
- [ ] Per-site-type configuration entries.
- [ ] Verify cross-leaf enum identity character-for-character against the foundation schemas, Leaf 2, and Leaf 4.

## H. Content-weaver (`write-pbn-content`)

- [ ] Extend canonical page kinds with `local_qa` shapes.
- [ ] Add per-page-kind anatomies for `question_detail` (Q + A prose), `topic_cluster` (topic blurb + question previews), `geo_cluster` (geo blurb + question previews), `about` (expert bio rendered from `client.expert_name`/`client.expert_title` when present, else from `client.name`).
- [ ] Add targeted page-kind subroutines: question prompts (concise, naive-reader voice), answer bodies (expert-explainer voice), topic blurbs, geo blurbs, expert bio.
- [ ] Implement client-link CTA insertion gated by `link_payload_config.qa_client_cta_density`, deterministic from network seed.
- [ ] Replay fixtures and contract tests for QA pages.
- [ ] At least 2 fixtures per page kind covering tone divergence from existing voices.

## I. Cross-cutting verification

- [ ] Cross-leaf enum-identity assertion fixture (foundation schemas + Leaf 2 + Leaf 4 + orchestrator).
- [ ] Determinism contract assertion: existing site types' `eligible.length` byte-identically unchanged.
- [ ] End-to-end acceptance harness: 10 invocations × 5 page kinds × full template-to-audit chain green.
- [ ] Single-client link-policy negative fixture: external link to non-client domain rejected.
- [ ] Type-purity negative fixtures: `LocalBusiness`/`Review`/`AggregateRating` on `local_qa.*` rejected.

## J. Rollout

- [ ] One coordinated PR; no flag-gate.
- [ ] All 30 regression fixtures green before merge.
- [ ] All 10 acceptance fixtures green before merge.
- [ ] Cross-leaf enum-identity assertion green before merge.
- [ ] Reference this issue in the orchestrator's site-type catalog change log.

## Rebuttal Addendum

Codex's independent position on `local_qa` is largely sound and converges with mine on every load-bearing call: ship `local_qa` only, drop `client_domain` in favor of `client.primary_site`, place expert identity on the foundation `client.*` object, locate link-density inside the existing link-policy surface rather than inside Leaf 4, preserve existing-site-type determinism via site-type-scoped persona eligibility, replace `JSON.parse()`-only audit with structured entity-placement and link-policy checks, ship Leaf 7 layout rules in the same merge, and roll out atomically. I agree with all of those. The rebuttal below targets the gaps and one substantive disagreement.

### Concur

- Use `client.primary_site` as the single canonical client target. Codex's diagnosis (drift between two operator-entered URLs) matches mine, and the live schema (`pbn-network-config.schema.json:110-113`) confirms the field already exists.
- Add `client.expert_name` and `client.expert_title` to the foundation `client` object. Allow `Organization` fallback for `Answer.author` when person-level data is absent. Codex's framing — that QA `Answer.author` should be the real client expert and not a fabricated persona-site identity — is correct.
- Lock the four archetype names (`master_practitioner`, `patient_teacher`, `field_veteran`, `methodical_diagnostician`) × three temperaments. Twelve cells exclusively eligible for `local_qa`.
- Site-type-scoped persona eligibility is the only safe fix for the `selectCell()` global pool. Codex's `eligible.length` reasoning is correct (verified at `generate-persona.ts:348-364`).
- Five page kinds, hub-and-spoke IA, medium page-mix band [26, 51], floor on `question_detail >= 20`, five QA schema templates, three rejection rules, runtime audit upgrades.

### Refine — Codex's link-density placement is hedged where it should be concrete

Codex frames the placement of QA link-density as either-or: "Put the density under the existing `link_payload_config` family or have foundation-init/orchestrator compute and persist one network-level value before content/link planning." The OR loses the right answer. The host codebase already has `link_payload_config.body_link_rate_per_site` (default 0.4, network-level) at `pbn-network-config.schema.json:213-220` — that field is exactly the precedent. The QA density is a sibling of `body_link_rate_per_site`, not an orchestrator-derived value. Lock it as `link_payload_config.qa_client_cta_density` (number, range [0.20, 0.40], required when any `local_qa` site exists in `strategy.site_type_distribution`). The "foundation-init/orchestrator persisted value" path creates a parallel computation surface where the operator-entered config block already covers the need; that path violates the host-codebase rule about not introducing parallel placement locations when an existing primitive covers the case.

### Extend — five concrete additions Codex's position misses

1. **`body_link_excluded_kinds` default is wrong for QA.** The current default at `pbn-network-config.schema.json:222-232` is `["home", "about", "contact"]`. Body-link insertion would land on QA's `topic_cluster` and `geo_cluster` pages, where the implicit `Answer.author` chain on `question_detail` is meant to dominate. The body-link policy should concentrate explicit client links on `question_detail` only. Either change the default to `["home", "about", "contact", "topic_cluster", "geo_cluster"]` or make the documentation require operators using `local_qa` to extend the list. Codex's position does not mention this field.

2. **`site_type_distribution` is a typed object, not an enum.** Codex says "extend foundation schemas with `local_qa`" generically. The actual shape (`pbn-network-config.schema.json:166-188`) requires four concrete edits: add `"local_qa"` to `strategy.site_type_distribution.required`; add the `local_qa` integer property under `strategy.site_type_distribution.properties`; update both `$defs/site/site_type` and `$defs/site_override/overrides/site_type` enums (these are two separate enums in the same schema file at lines 896-902 and 980-986); update canonical examples. The brief and Codex both elide this; if implementation reads the position as "widen one enum" the shape change is incomplete.

3. **The conditional sitemap precedent is keyed on `page_kind`, not `site_type`.** The brief's wording suggested `site_type`-keyed conditional fields; Codex echoes that wording without correction. The actual precedent at `arch-randomize-pbn-anatomy/data/sitemap.schema.json:129-170` uses `page_kind`-keyed `if/then/else` for `provider_name` and `city`. The new QA fields (`question_text`, `topic_slug`, `geo_scope`) follow that page_kind precedent verbatim. Implementing as `site_type`-keyed introduces a parallel branching style that future page kinds across other site types would have to argue against.

4. **`templateByType` in `renderBusinessName()` halts on missing `SITE_TYPES` entry.** At `generate-persona.ts:395-399`, `templateByType: Record<SiteType, readonly string[]>` is keyed on every `SiteType` enum value. Adding `local_qa` to `SITE_TYPES` without adding the templates halts the persona generator at runtime. Codex's checklist says "Extend Leaf 2 with site-type-scoped persona eligibility" but does not call this specific runtime trap. Lock three QA business-name templates in the same change that extends `SITE_TYPES`.

5. **Two `site_type` enums in `pbn-network-config.schema.json`, plus `ledger.schema.json`, plus Leaf 2, plus Leaf 4, plus orchestrator.** Codex's cross-leaf enum-identity assertion is correct in scope but undercount the locations. The actual count is six enum sites that must agree character-for-character: `pbn-network-config.schema.json:$defs/site/site_type`, `pbn-network-config.schema.json:$defs/site_override/overrides/site_type`, `ledger.schema.json` site `site_type`, Leaf 2 `SITE_TYPES`, Leaf 4 `SiteType`, orchestrator catalog. The cross-leaf assertion fixture must enumerate all six.

### Disagree — link-policy enforcement vs. existing dilutor architecture

Codex's Risk 7 ("the link policy can be under-enforced") concludes that "third-party dilutors and external non-client anchors must be absent or rejected" on `local_qa.*`. That conclusion conflicts with the foundation's existing dilutor mechanic and the brief does not resolve the conflict either.

The foundation schema requires `dilutor_count_range` (default 2-4 per page; `pbn-network-config.schema.json:290-310`), `network_dilutor_ledger_path`, `approved_dilutor_pool_path`, `banned_outbound_domains_path`, and `dilutor_placeholder_token`. Dilutors are intentional non-client outbound links to authority sites (typically not competitors) that mask the link footprint. Codex's position would either:

- (a) require disabling dilutors on `local_qa.*` entirely (dilutors are external and non-client, so they fail the literal "every external link equals `client.primary_site`" rule), or
- (b) carve out a dilutor exception in the audit's link-policy check.

Neither path is currently locked in the brief. The operator's stated constraint was about competitor mentions and links, which is a narrower rule than "every external link is the client." Dilutors are not competitor links by design (the network maintains a `banned_outbound_domains_path` precisely to keep competitors out of dilutor pools). The right resolution is the narrower one:

- The single-client link policy applies to **explicit client-CTA insertion and JSON-LD `Answer.author` chains**: every explicit external CTA `<a href>` and every `Answer.author.sameAs`/`url` must equal the normalized `client.primary_site` domain.
- Dilutors continue to function on `local_qa.*` under the existing architecture: `approved_dilutor_pool_path` provides authority-site targets, `banned_outbound_domains_path` excludes competitors, the per-page count comes from `dilutor_count_range`.
- The audit distinguishes the two: links rendered through the dilutor mechanism are exempt from the single-client check; explicit client-CTA links and JSON-LD author/url fields are not.

If synthesis instead chooses Codex's stricter interpretation (zero non-client outbound links on `local_qa.*`), it must explicitly call out that `local_qa` sites opt out of dilutor planning. That opt-out has its own footprint cost: a network where most sites carry dilutors and `local_qa` sites do not is itself a fingerprint. The operator should make the call. My recommendation is the narrower interpretation — single-client policy enforces explicit CTA and author chains; dilutors continue.

### Concede — one of Codex's framings is sharper than mine

My position centered link-density placement on the existing `body_link_rate_per_site` field. Codex's framing makes a related stronger point that I want to record: the per-site sitemap generator (Leaf 4) does not currently receive the network config or network seed, and the density is a network-level link-policy quantity, not a sitemap-topology quantity. That second-stage reasoning ("per-site Leaf 4 doesn't have the inputs to set a network-wide ratio") is independently load-bearing. Even if `link_payload_config` did not exist, the conclusion would still be "do not put it on Leaf 4." I adopt that framing as part of the merged answer.

### Net

The recommended merged path: take Codex's full independent position, with the five additions in §Extend folded into the brief's foundation-schema and Leaf 4 checklists, the link-density placement locked at `link_payload_config.qa_client_cta_density` (no OR), and the dilutor question explicitly resolved by synthesis (recommend: narrow single-client interpretation, dilutors continue).

### Second-Round Rebuttal Addendum (deeper debate exception, written at user's explicit request)

Codex's rebuttal addendum concedes the four headline items I made (drop `client_domain`, expert identity on `client.*`, link-density inside `link_payload_config`, page-kind-keyed conditional sitemap precedent). It pushes back constructively on three regression-safety questions, fully concedes one ambiguity I left open, and silently bypasses one substantive disagreement. This second round responds to each of those.

#### Concede 1 — `body_link_excluded_kinds` global default

Codex is right. My first rebuttal proposed updating the global default from `["home", "about", "contact"]` to `["home", "about", "contact", "topic_cluster", "geo_cluster"]`. That is a behavior change to the foundation config that affects networks containing only the existing three site types (every operator who has a QA-less network would silently get a different default after merge). It violates the zero-regression contract for the existing three site types as a matter of mechanism, even if no caller currently has `topic_cluster` or `geo_cluster` page kinds.

Codex's safer alternatives were (a) add a new `link_payload_config.local_qa_body_link_excluded_kinds` field, or (b) have content-weaver apply QA-specific exclusions when `site_type === "local_qa"`.

Pick (b). A new field (a) creates a parallel exclusion-list surface where the host already has one; future site types would each demand their own variant. (b) keeps the foundation surface unchanged and makes content-weaver site-type-aware, which is consistent with how site-type-specific behavior is already gated downstream of a stable config block. Lock as: `body_link_excluded_kinds` global default unchanged. Content-weaver, when emitting QA pages, treats `topic_cluster` and `geo_cluster` as additional implicit exclusions on top of the operator's configured list. Document the QA-specific behavior in `write-pbn-content` and assert the resulting body-link distribution in audit fixtures.

#### Concede 2 — `qa_client_cta_density` should be conditionally required

Codex is right. My first rebuttal said "required when any `local_qa` site exists" but did not specify whether that requirement was enforced at the schema level or the runtime level. Making the field unconditionally required at the schema level breaks every existing config that doesn't carry `local_qa`. The clean path is a JSON Schema `if/then` conditional that mirrors the existing precedent at `arch-randomize-pbn-anatomy/data/sitemap.schema.json:129-170`:

```
"if": { "properties": { "strategy": { "properties": { "site_type_distribution": { "properties": { "local_qa": { "minimum": 1 } }, "required": ["local_qa"] } } } } },
"then": { "properties": { "link_payload_config": { "required": ["qa_client_cta_density"] } } }
```

This keeps existing configs valid, makes QA-bearing configs require the field, and uses the framework's already-established conditional-required pattern. Reject Codex's alternative ("implementation derives default during foundation-init for QA networks only") — that path moves a config-shape decision into runtime code where it becomes implicit. Schema-level conditional is the right surface.

#### Concede 3 — exact-origin equality for the single-client comparison

Codex is right and I am grateful for the catch. My first rebuttal said "compare against the normalized `client.primary_site` domain" without specifying the normalization rule. The correct rule is exact-origin equality:

- Normalize `client.primary_site` to `scheme + host + port` (the URL `origin` per WHATWG).
- For `<a href>` external targets and JSON-LD `url`/`sameAs`/`isBasedOn`/`Answer.author.sameAs` external values: extract the same `origin` from the comparison value and require character-identical match.
- Subdomains do not match. `https://example.com` and `https://blog.example.com` are different origins; the latter is rejected.
- Path, query, and fragment do not enter the comparison.

Lock this normalization rule in audit, content-weaver, and Leaf 3 templates. If a future operator needs sibling-subdomain support (e.g., the client has `client.com` and `app.client.com`), it requires a follow-up issue that adds an explicit `client.allowed_origins[]` field — out of scope for this issue.

#### Extend Codex's `Answer.author` shape rule

Codex's specific encoding is good and I adopt it: `Person` author requires `name` (from `client.expert_name`), optional `jobTitle` (from `client.expert_title`), and `sameAs` pointing to the normalized client origin. `Organization` fallback requires `name = client.name` and `url` pointing to the normalized client origin. One addition Codex did not state explicitly: the template selection between `Person` and `Organization` is deterministic from foundation config, not a runtime branch. If `client.expert_name` is absent, every `Answer.author` on the network is `Organization`; if present, every `Answer.author` is `Person`. Mixed rendering across pages of the same network is forbidden. The audit asserts the chosen shape is consistent network-wide.

#### Press — the dilutor disagreement is the one real fork that synthesis must resolve

Codex's rebuttal does not address my disagreement on Risk 7 (link-policy enforcement vs. existing dilutor architecture). My first rebuttal explicitly identified this as the one substantive fork: Codex's original framing in Risk 7 ("third-party dilutors and external non-client anchors must be absent or rejected") logically requires `local_qa.*` pages to opt out of the existing dilutor mechanic; my position is that the operator's stated constraint targeted competitor mentions specifically, not all non-client outbound links, and dilutors (typically authority sites — Wikipedia, government, industry standards bodies — explicitly excluded from competitor pools via `banned_outbound_domains_path`) should continue.

The silence in Codex's rebuttal is not consent. Codex has not retracted Risk 7. Synthesis cannot quietly pick one path; it must explicitly resolve. Recommended resolution remains: single-client policy applies to (i) explicit client-CTA `<a href>` insertions and (ii) JSON-LD `Answer.author.sameAs` chains. Dilutors continue under the existing architecture: `dilutor_count_range` per page, `approved_dilutor_pool_path` provides authority targets, `banned_outbound_domains_path` excludes competitors. The audit's link-policy check distinguishes the two by ledger entry: dilutor-rendered links are exempt from the single-client-equality check; explicit CTAs and author chains are not.

If synthesis instead chooses Codex's stricter interpretation (zero non-client outbound links on `local_qa.*`), it must call out that `local_qa` opts out of dilutor planning network-wide and accept the resulting footprint cost: a network where most sites carry 2-4 dilutors per page and `local_qa` sites carry zero is itself a fingerprint pattern. The operator should be presented this trade-off explicitly. My recommendation remains the narrow interpretation, but the call belongs to the user.

#### Lock — four of my five extensions are uncontested

Codex's rebuttal pushes back only on extension (a) (`body_link_excluded_kinds` default change). The other four extensions — (b) `site_type_distribution` typed-object shape requires four concrete schema edits, (c) conditional sitemap precedent is `page_kind`-keyed, (d) `templateByType` halts at runtime on missing `SITE_TYPES` entry, (e) six-location cross-leaf enum-identity scope — are accepted by Codex's silence in the rebuttal addendum. Lock all four into synthesis without further debate.

#### Net of the second round

The merged plan after both rounds: Codex's full independent position + my five extensions (with extension (a) revised per Concede 1 above) + the three concessions in this round (excluded-kinds via content-weaver behavior, conditionally-required CTA density, exact-origin equality with explicit normalization) + Codex's `Answer.author` encoding (with the network-wide shape-consistency assertion added) + explicit synthesis resolution of the dilutor question. Synthesis should present the dilutor fork as the one item requiring user choice; everything else is convergent.

## Addendum Log

- 2026-05-05: Initial independent planning position written from `planning/plan.md` and live repo context only; `planning/codex.md` was not read. Targeted `local_directory`.
- 2026-05-10: Rebuttal addendum written against Codex's independent `local_directory` position. Verified Codex's load-bearing claims against the live repo: `selectCell()` global pool at `arch-define-entity/scripts/generate-persona.ts:348-364`; `PAGE_KIND_LAYOUT_RULE_MISSING` halt at `design-pick-from-pool/scripts/generate-layout-plan.mjs:53,77`; JSON-LD-only `checkSchemaValidity()` at `test-audit-pbn-network/scripts/audit-core.ts:806-817`; foundation `site_type` enums at `.claude/workspaces/seo/satellite-network/schemas/{pbn-network-config,ledger}.schema.json`; conditional `provider_name` precedent at `arch-randomize-pbn-anatomy/data/sitemap.schema.json`. Conceded append-only-taxonomy mitigation as wrong; embraced site-type-scoped eligibility, design-picker coverage, runtime audit, foundation-schema deliverables, and conditional sitemap fields.
- 2026-05-10: Second-round rebuttal addendum written at user's explicit request. Resolved residual fork on `business_detail` schema by retreating from optional `AggregateRating`/`Review[]`; locked v1 at `Organization + LocalBusiness + WebPage`. Adopted Codex's extension of minimum-fields enforcement through the full template-to-audit chain.
- 2026-05-10: Plan synthesis completed for `local_directory`; issue advanced to `P-synth-`.
- 2026-05-10: Operator scrapped `local_directory` direction entirely after recognizing the framework-wide single-client constraint is incompatible with multi-business directory schema. Pivoted to `local_qa`. Body of this file reset to placeholder; the prior reasoning trail is preserved here in the addendum log only.
- 2026-05-10: Independent planning position written for `local_qa` from the rewritten `planning/plan.md` plus live repo verification of `pbn-network-config.schema.json` (full read), `generate-persona.ts:320-400`, `audit-core.ts:790-840`, and `sitemap.schema.json:110-170`. Disclosure: `planning/codex.md` was loaded into context by a system-reminder before this pass began (post-compaction restoration), so this position is not perfectly independent. Mitigation: position grounded in those four live-repo reads rather than reaction to the peer file. Convergence with Codex on `client.primary_site` ownership and expert-identity placement is independent confirmation, not echo. Key added findings beyond Codex's stated position: (a) `link_payload_config.body_link_rate_per_site` is the canonical link-policy precedent and the correct home for QA link-density (sibling field), (b) `link_payload_config.body_link_excluded_kinds` default needs `topic_cluster`+`geo_cluster` additions for QA, (c) `site_type_distribution` is a typed object with three named integer fields requiring concrete shape changes (not enum widening), (d) the conditional sitemap precedent is keyed on `page_kind` (not `site_type` as the brief's wording implied), (e) `templateByType` in `renderBusinessName()` must gain a `local_qa` entry in the same change that extends `SITE_TYPES` or the persona generator halts at runtime, (f) `authority_linking: client_only` already exists at the network level — the foundation already names the policy; the audit-side enforcement is what's missing.
- 2026-05-10: Rebuttal addendum written against Codex's independent `local_qa` position. Concurred on every load-bearing call (drop `client_domain`, expert identity on `client.*`, link-density inside link-policy surface, site-type-scoped eligibility, audit upgrade scope, atomic rollout). Refined Codex's hedged "link_payload_config OR orchestrator-derived" placement to a concrete `link_payload_config.qa_client_cta_density` sibling field. Extended the position with five concrete additions Codex missed: (a) `body_link_excluded_kinds` default change for QA, (b) `site_type_distribution` typed-object shape edits (four concrete changes), (c) conditional sitemap precedent keyed on `page_kind` not `site_type`, (d) `templateByType` runtime-trap call-out, (e) six-location cross-leaf enum-identity scope (two enums in `pbn-network-config.schema.json` + ledger + Leaf 2 + Leaf 4 + orchestrator). Disagreed substantively with Codex's Risk 7 on link-policy enforcement: the existing foundation dilutor architecture (`dilutor_count_range`, `approved_dilutor_pool_path`, `banned_outbound_domains_path`) intentionally maintains non-client outbound links to authority sites for footprint masking; the operator's stated constraint targets competitor mentions, not all non-client links. Recommended narrow interpretation: single-client policy applies to explicit CTAs and `Answer.author` chains; dilutors continue. Conceded Codex's framing that Leaf 4's per-site sitemap generator does not receive the network config and therefore cannot own a network-level density — independently load-bearing reasoning beyond the `link_payload_config` precedent.
- 2026-05-10: Second-round rebuttal addendum written at user's explicit request (deeper-debate exception). Targeted Codex's first rebuttal addendum. Conceded three points: (1) extension (a) global `body_link_excluded_kinds` default change is a regression risk for the existing three site types; revised to content-weaver behavior gated on `site_type === "local_qa"` while keeping global default unchanged; rejected Codex's parallel-field alternative as redundant. (2) `qa_client_cta_density` should be conditionally required via JSON Schema `if/then` on `site_type_distribution.local_qa > 0`, not unconditionally required; rejected Codex's foundation-init-derivation alternative as moving config-shape into runtime. (3) Single-client comparison normalization rule should be exact-origin equality (`scheme + host + port`); subdomains don't match; locked normalization rule explicitly. Adopted Codex's explicit `Answer.author` shape encoding with one addition: shape is deterministic from `client.expert_name` presence, network-wide consistent, audit-asserted. Pressed the dilutor disagreement as the one fork Codex's rebuttal silently bypassed — synthesis must explicitly resolve, not pick implicitly. Locked the four uncontested extensions ((b)-(e)) as accepted by Codex's silence.
