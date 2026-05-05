# Planning — Schema Discovery By Site Type

## User Intent Snapshot

- **Requested change**: Author the per-page JSON-LD generator for the satellite-network blueprint. The skill consumes `(site_type, page_kind, persona, geography)` and emits `02-schema/schema.json` (per-site map) plus per-page schema payloads that the build phase merges into page front-matter. The hard constraint from the orchestrator's acceptance criteria: `LocalBusiness` must appear only on `fake_business` sites and on per-provider review pages of `review_or_comparison` sites; `Article` / `BlogPosting` drive `info_or_blog`; `ItemList` / `Review` / `AggregateRating` drive `review_or_comparison`.
- **Outcome sought**: Every page in every site of every network ships with a valid, page-kind-appropriate JSON-LD payload that passes producer-side structural checks (`JSON.parse`, recognized Schema.org `@type`, same-page `@id` resolution, type-purity invariants), follows Self-Contained Page Architecture (publisher/business entity inlined on every page so all `@id` references resolve on-page), and never violates the type-purity rule (no `LocalBusiness` on review-aggregator or info-blog sites except where it appears as `Review.itemReviewed` on `provider_review` pages). Live Google Rich Results Test eligibility is not a producer-side guarantee; the producer's contract stops at structural correctness, and `pbn-quality-audit` (Leaf 9) is the halt-gate.
- **Why this matters now**: This is the second batch-02 content leaf. It depends on the persona generator (consumes `persona.json`) and on `arch-randomize-pbn-anatomy` (consumes `sitemap.json` page kinds and `provider_name` fields), and is consumed by `content-weaver` (which fills `$ref` slot markers and merges schema into page front-matter) and `pbn-quality-audit` (which validates JSON-LD as a halt-gate). Schema is one of the few signals Google reads with high confidence, so a wrong-shaped payload either cripples ranking or flags the network as templated.
- **Constraints and exclusions**: No edits to the existing `test-audit-technical-seo` skill or its subroutines on this leaf — that skill ships in production for unrelated audits and a cross-cutting refactor is out of scope here. No reach into the orchestrator. No content authoring (the schema description fields use `$ref` markers that `content-weaver` resolves). No structured-data validator implementation (defer to `pbn-quality-audit`). No external API calls at any stage of NAP fabrication. No code-execution runtime declared on this skill: templates are data, not modules.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: one new sibling skill that ships its own data-first JSON template skeletons over a cross-cutting refactor of `test-audit-technical-seo`; a hardcoded `(site_type × page_kind) → template` mapping table over an LLM-driven schema picker; pure-data JSON output over markdown deliverables; flat token substitution + `$ref` slot-marker rendering documented in `process.md` over a Bun/Node runtime contract for skill-internal modules.
- **Decision trigger**: Approve this synthesized planning brief so implementation can begin against the locked decisions below. All planning forks have been resolved; the synthesizer's job here is integration, not adjudication.

## Scope

**In scope**

- New skill folder `.claude/skills/arch-discover-page-schema/` (final name; locked) with `SKILL.md` shaped like sibling `arch-create-ia`, generated through `meta-create-skill` per the framework's Skill Creation Standard.
- A canonical 15-cell `(site_type × page_kind) → schema_template` mapping table at `mapping.json` that encodes the type-purity rule with both positive `top_entity` per cell and negative `forbidden_entities_per_site_type` at the top level.
- 15 per-template data skeletons under `templates/<template_id>.json`: literal `@graph` arrays carrying producer-side token placeholders for fields knowable at this skill's run time (e.g., `{{persona.business_name}}`, `{{geography.city}}`, `{{nap.streetAddress}}`, `{{seeded.review.author.name}}`) and `{"$ref": "content-weaver:<slot>"}` markers for fields content-weaver fills later.
- A site-level `02-schema/schema.json` deliverable: per-page entries keyed by page slug, each carrying `{page_kind, template_id, entities, payload}`, plus a top-level `_fabrication_seed` digest for forensic traceability.
- A draft 2020-12 strict JSON Schema at `schema.schema.json` validating the deliverable, including a `$defs.contentWeaverRef` definition that pins the `$ref` slot vocabulary to the closed enum declared in `slots.md`.
- Deterministic NAP fabrication strategy for `fake_business` sites with reserved-address exclusions, denylist street names, area-code/exchange consistency, coordinate-bounds fixtures per geography, and an audit-visible `_fabrication_seed`. Documented in `fabrication.md` including a `## Known residual risks` section that names `cf-domain-purchaser` (Leaf 11) as the actual final collision gate.
- Reviewer-Person identity owned by this leaf via `name-pools/reviewers/<geo>.json` with per-site uniqueness across `provider_review` pages and pool size `≥ max(provider_count_per_site)` plus margin.
- Producer-side validation contract: every emitted payload must pass `JSON.parse()`, every `@type` must resolve to a recognized Schema.org type, every `@id` must resolve within the same `@graph`, `top_entity` must match the cell's mapping declaration, and no `@type` from `forbidden_entities_per_site_type` may appear outside documented exceptions.

**Out of scope**

- Edits to `.claude/skills/test-audit-technical-seo/` and its subroutines.
- Implementation of the JSON-LD validator that runs at audit time (lives in `pbn-quality-audit`, Leaf 9).
- Resolution of `$ref` slot values (lives in `content-weaver`, Leaf 10).
- Cross-site reasoning for reviewer uniqueness across sites (per-site uniqueness is enforced here; cross-site collision is acceptable since reviewer pools are geography-scoped).
- Schema for `sitemap.xml` (lives in build phase).
- Live Google Rich Results Test calls (out of producer's contract; an audit-time external concern at most).
- Provider business name fabrication: consumed from `sitemap.json[page].provider_name` per Leaf 4's locked contract.

## Non-Goals

- Do not refactor `test-audit-technical-seo/subroutines/planning/schema-recommendation.md` to share templates with this skill.
- Do not author markdown deliverables. The output of this skill is JSON consumed by build, not human-readable recommendations.
- Do not compose multiple Schema.org types per page beyond what the mapping table prescribes. One page = one `@graph` array with the prescribed entities.
- Do not fabricate real-looking GeoCoordinates by querying any geocoding API. Use the documented deterministic fabrication strategy (geo within `[city_center ± jitter]`, jitter range adjusted per city radius in `fabrication.md`).
- Do not declare a Node/TypeScript/Bun runtime as part of the skill's allowed-tools or execution contract. Templates render via flat token substitution documented in `process.md` and dispatched from the SKILL.md process pipeline.
- Do not promise live Google Rich Results Test eligibility on the producer side. The producer guarantees structural correctness; live RRT outcomes are observed at audit time and are not part of this leaf's contract.

## Deliverables

1. `.claude/skills/arch-discover-page-schema/SKILL.md` — frontmatter, inputs, outputs, process. Generated by `meta-create-skill`.
2. `.claude/skills/arch-discover-page-schema/mapping.json` — canonical 15-cell `(site_type × page_kind) → {template_id, top_entity, entities}` table plus top-level `forbidden_entities_per_site_type` block. Single source of truth for the type-purity rule.
3. `.claude/skills/arch-discover-page-schema/templates/<template_id>.json` — 15 per-template `@graph` skeletons with producer-side token placeholders (`{{namespace.field}}`) and `{"$ref": "content-weaver:<slot>"}` markers for deferred fields.
4. `.claude/skills/arch-discover-page-schema/schema.schema.json` — draft 2020-12 strict JSON Schema for `02-schema/schema.json`, including `$defs.contentWeaverRef` enum-pinning the `$ref` slot vocabulary.
5. `.claude/skills/arch-discover-page-schema/slots.md` — closed vocabulary of `content-weaver` slot names referenced by `$ref`.
6. `.claude/skills/arch-discover-page-schema/process.md` — process kit documenting input → mapping lookup → NAP fabrication (for `fake_business`) → reviewer-pool draw (for `review_or_comparison.provider_review`) → flat token-substitution render → type-purity assertions → write artifact + log.
7. `.claude/skills/arch-discover-page-schema/fabrication.md` — deterministic NAP fabrication strategy for `fake_business` sites: reserved-address exclusions, denylist street names, area-code consistency, coordinate-bounds fixtures, opening-hours templates per archetype, price-range mapping. Includes `## Known residual risks` naming `cf-domain-purchaser` as final collision gate.
8. `.claude/skills/arch-discover-page-schema/name-pools/streets/<region_or_default>.json` — curated street-name pool, ≥200 entries, denylist applied.
9. `.claude/skills/arch-discover-page-schema/name-pools/reviewers/<geo>.json` — curated reviewer first-name + last-initial pool, ≥100 entries.
10. `02-schema/schema.example.json` per site type (3 files) — reference examples covering every page kind for that site type (6 + 5 + 4 = 15 entries total) that validate against `schema.schema.json`.
11. `kit/quickref.md` — per-site invocation, type-purity verification procedure, fabrication-strategy reference, slot-vocabulary lookup, Leaf-9 audit-validator contract.

## Inputs Reviewed

- Orchestrator brief at `issues/satellite-network/06-integration/P-draft-satellite-network-blueprint-orchestrator/planning/plan.md` — canonical seed reference for the satellite-network blueprint. The original `issues/P-draft-seo-satellite-network-blueprint.md` has been decomposed into per-leaf briefs and the orchestrator; the orchestrator carries the cross-leaf type-purity rule and per-page schema requirements.
- Existing skill `.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md` — reuse-evidence reference only. Covers `HOME` / `LOCATION` / `SERVICE` / `SERVICE-LOCATION` / `SERVICE-AREA` / `SERVICE-AREA-COMBO` / `CUSTOM` / `SECONDARY` templates with self-contained `@graph` and PLB/SAB business-type matrix. Does NOT cover `Review` / `AggregateRating` / `ItemList` / `Article` / `BlogPosting` / `FAQPage`. Left untouched per the locked reuse decision.
- Existing skill kit: `.claude/skills/test-audit-technical-seo/kit/schema-recommendations-template.md` (markdown deliverable shape — pattern reference only; not directly reusable since this skill emits JSON).
- Existing library: `.claude/skills/test-audit-technical-seo/libraries/schema-structured-data-guide.md` and the canonical LocalBusiness subtypes reference therein.
- Sibling content-batch leaf `P-draft-persona-generator/planning/plan.md` — defines `persona.json` shape this skill consumes (`business_name`, `brand_archetype`, `tone_of_voice`, structured `voice_seed`).
- Sibling content-batch leaf `P-draft-randomize-page-anatomy/planning/plan.md` — owns the page-kind enum and `provider_name` per `provider_review` page. The cross-leaf contract is locked: this leaf consumes `sitemap.json[page].provider_name`; provider-name pool ownership lives in Leaf 4.
- Foundation leaf `P-draft-foundation-workspace-and-config/planning/plan.md` — confirms the per-site template path and the `_schema_version` migration policy.

## Creation Path

Per the Skill Creation Standard, the implementation phase does NOT hand-author `arch-discover-page-schema/SKILL.md`, its kit, or its quickref. The skill folder + SKILL.md + scripts/.gitkeep + kit/quickref.md template-stub are generated by `meta-create-skill` invoked through a Task subagent. Direct authoring is reserved for enrichment files (mapping table, 15 template skeletons, schema, slots vocabulary, process doc, fabrication doc, name pools, reference examples).

### `meta-create-skill` handoff fields

- **name**: `arch-discover-page-schema`
- **description** (40-80 words): "Generates per-site JSON-LD schema for satellite-network sites by `(site_type, page_kind)`. Emits `02-schema/schema.json` keyed by page slug, each carrying a self-contained `@graph` payload with `$ref` slot markers for fields content-weaver fills later. Enforces type-purity: `LocalBusiness` only on `fake_business` and `provider_review.itemReviewed`; `Article`/`BlogPosting` drive `info_or_blog`. Ships deterministic local NAP fabrication for `fake_business` (address, geo, phone, opening hours) with no external API calls."
- **output-type**: `artifact`
- **process-steps** (distilled from Detailed Checklist): validate inputs and resolve sitemap + persona; iterate every page in sitemap; look up `(site_type, page_kind)` in `mapping.json` to resolve template_id and top_entity; if `fake_business` then run NAP fabrication once per site (deterministic via `sha256(persona.id|geography|seed)`); if `review_or_comparison.provider_review` then draw reviewer-Person from per-site reviewer-pool without replacement; render the per-template `@graph` by flat token substitution against the resolved values; assert type-purity invariants (positive `top_entity` matches; no `forbidden_entities_per_site_type` types appear outside documented exceptions); validate every payload against `schema.schema.json`; assemble `02-schema/schema.json` with `_fabrication_seed` digest and write artifact + log.
- **validation-checks** (distilled from Acceptance Criteria): every page in every site has a valid JSON-LD payload that parses; positive type-purity holds (`top_entity` per cell); negative type-purity holds (`forbidden_entities_per_site_type`); every `@id` reference resolves within the same `@graph`; NAP fabrication is deterministic and fixture-reproducible; reference examples per site type cover every page kind in that site type and validate against `schema.schema.json`.
- **subroutines**: omit (whole-skill default fits — the per-template skeletons are data files under `templates/` rendered by a single linear pipeline; no separate subroutine logic is needed).

### Direct-authored enrichment files (post-generation edits)

- `mapping.json` — 15-cell canonical mapping with `top_entity` per cell and top-level `forbidden_entities_per_site_type`.
- `templates/<template_id>.json` — 15 per-template `@graph` skeletons.
- `schema.schema.json` — JSON Schema, draft 2020-12, strict, with `$defs.contentWeaverRef`.
- `slots.md` — closed vocabulary of content-weaver slot names referenced by `$ref` markers (must match the enum in `$defs.contentWeaverRef`).
- `process.md` — input → mapping lookup → fabrication → reviewer draw → token-substitution render → type-purity assertion → schema validation → write artifact pipeline.
- `fabrication.md` — deterministic NAP fabrication including reserved-address exclusions, denylist street names, area-code consistency, per-geography coordinate-bounds fixtures, opening-hours templates per archetype, price-range mapping, and `## Known residual risks` section.
- `name-pools/streets/<region_or_default>.json` — curated street-name pool, ≥200 entries, denylist applied.
- `name-pools/reviewers/<geo>.json` — curated reviewer first-name + last-initial pool, ≥100 entries.
- `02-schema/schema.example.json` per site type — reference examples covering every page kind in that site type.
- `kit/quickref.md` — per-site invocation procedure, type-purity verification, fabrication-strategy reference, slot-vocabulary lookup, Leaf-9 audit-validator contract.

### Cross-skill considerations

- **Page-kind enum lock-step with Leaf 4.** The 15 cells in `mapping.json` MUST match Leaf 4's emitted page kinds exactly. Both leaves' implementation phases verify the enum is character-identical. A fixture in this leaf fails on any unmapped page kind emitted by `arch-randomize-pbn-anatomy`.
- **`provider_name` consumed from sitemap.** Per Leaf 4's locked contract, this leaf reads `sitemap.json[page].provider_name` for `provider_review` pages and uses it as `LocalBusiness.name` inside `Review.itemReviewed`. Provider-name pool ownership lives in Leaf 4, not here.
- **Reviewer-Person identity owned here.** `Review.author.name` is rendered as a literal value drawn from `name-pools/reviewers/<geo>.json` with per-site uniqueness across `provider_review` pages. Not a `$ref`. This keeps a clean ownership boundary: schema producer owns the entity graph, content-weaver fills prose slots.
- **Slot vocabulary is the contract `content-weaver` (Leaf 10) consumes.** Leaf 10's implementation phase reads `slots.md` and the corresponding `$defs.contentWeaverRef` enum.
- **JSON-LD validator implementation lives in `pbn-quality-audit` (Leaf 9).** This leaf commits the producer-side contract; Leaf 9 implements the audit validator and acts as the halt-gate.
- **`cf-domain-purchaser` (Leaf 11) is the final collision gate** for fabricated business names against real domains. `fabrication.md` names it explicitly; the residual-risk section frames the pools as plausibility seed material, not legal contracts.
- **No existing-skill extensions.** `test-audit-technical-seo/subroutines/planning/schema-recommendation.md` is left untouched per the locked reuse-strategy decision.

## Findings

1. **The existing schema-recommendation subroutine is reusable in principle but mismatched in scope.** It assumes a single PLB/SAB business and emits markdown for human consumption. The satellite-network needs JSON for machine consumption and three page-shape families (one local business, one review aggregator, one editorial info). Treating the existing subroutine as the authoritative shared library is a real DRY win but a cross-cutting refactor with rollout risk. Treating this leaf as a self-contained sibling skill that ships its own data-first templates is the lower-risk path. **Decision: sibling skill.**
2. **The type-purity rule is the most important invariant.** The orchestrator names a specific Schema.org type with an exclusion clause: `LocalBusiness` only on `fake_business` and per-provider review pages; `Article`/`BlogPosting` drive `info_or_blog`. Naively inlining `LocalBusiness` on every page (which is what the existing subroutine does) violates this on review-aggregator and info-blog sites. The mapping table encodes this rule as both a positive `top_entity` per cell and a negative `forbidden_entities_per_site_type` at the top level. The renderer asserts both before writing each payload. The audit (Leaf 9) halts on a violation; the producer must refuse to violate.
3. **Page kinds the orchestrator defines do not map cleanly to the existing subroutine's template names.** The satellite-network page-kind taxonomy:
   - `fake_business`: `home`, `service`, `service_city`, `about`, `contact`, `blog_post` (6 cells)
   - `review_or_comparison`: `home`, `topn_list`, `provider_review`, `comparison`, `about` (5 cells)
   - `info_or_blog`: `home`, `article`, `topic_hub`, `about` (4 cells)
   The new skill defines a satellite-network page-kind enum and a separate template family per cell. This is the canonical mapping table. It is small (15 cells) and stable enough to inline in `mapping.json`.
4. **Persona-derived NAP fabrication is the trickiest correctness concern.** Real-address collision creates legal exposure; implausible geo coordinates trip Google's local pack quality signals; identical area codes and identical opening hours across sites in a network are footprints. The skill uses a deterministic-fabrication strategy: seeded number from `[100, 9999]` excluding round/repeat numbers; seeded street from a curated 200+ pool per region with denylisted overused names (`Main`, `Oak`, `Elm`, etc.); `addressLocality` and `addressRegion` from `geography.city`/`region`; postal code from `geography.postal_code_pool[seed % len]`; geo coordinates `city_center ± jitter` with per-city-radius adjustment in `fabrication.md`; NPA from `geography.npa_pool[seed % len]` with per-NPA exchange consistency; opening hours from a small set of plausible templates per `persona.brand_archetype`; price range from `persona.brand_archetype`. Every output carries `_fabrication_seed = sha256(persona.id|geography|seed)` for forensic traceability. `cf-domain-purchaser` (Leaf 11) is the actual final collision gate; `fabrication.md` documents this in `## Known residual risks` rather than implying the pools solve real-world collisions.
5. **Self-Contained Page Architecture is non-negotiable.** Per Google's documented page-by-page processing behavior, every page must inline its top entity (organization or publisher) plus the page-specific entity. The `@id` token convention is `[site-url]#organization` for `fake_business` and `[site-url]#publisher` for `review_or_comparison` and `info_or_blog`. Repeated metadata (~500 bytes per page × 12 pages × 10 sites ≈ 60 KB per network) is unavoidable cost.
6. **Templates render as data, not as code.** The framework runs Bun for hooks and workflow scripts, but skill execution is a different model: a Claude subagent reads `SKILL.md` and follows its process, not import-and-call a `.ts` module. Declaring a Bun runtime, allowed `Bash` tool, harness command, and per-template fixture would be real surface area for marginal benefit. The lower-complexity path is data-first templates: `templates/<template_id>.json` is a literal `@graph` skeleton with producer-side token placeholders (`{{namespace.field}}`) and `$ref` slot markers; `process.md` documents flat token substitution as the rendering contract. No new runtime, no allowed-tools change, no harness.
7. **Output JSON shape supports content-weaver lazy resolution.** Some payload fields are knowable at this skill's run time (business_name, address fields, geo, archetype-derived priceRange). Others are resolved by `content-weaver` (page description, full Article body, FAQ Q&A pairs). The `02-schema/schema.json` distinguishes bound values from deferred placeholders: bound fields carry literal values; deferred fields are `{"$ref": "content-weaver:<slot_name>"}` markers. The slot vocabulary is closed in `slots.md` and validated by `$defs.contentWeaverRef` in `schema.schema.json` so typos and accidental new slots fail validation rather than reach content-weaver.
8. **Reviewer Person identity belongs to this leaf.** `Schema.org Review` requires the `author` property to reference a `Person` entity with at least a `name`. Deferring this to content-weaver via `$ref` would either duplicate fabrication logic across two leaves or couple a content skill to the entity graph. The reviewer pool ships under `name-pools/reviewers/<geo>.json` with per-site uniqueness across `provider_review` pages and pool size `≥ max(provider_count_per_site)` plus margin. `Review.author.name` is a literal value, not a `$ref`. Provider business names, by contrast, come from sitemap (`provider_name` per Leaf 4's locked contract).
9. **JSON-LD validator implementation belongs in `pbn-quality-audit`, not here.** This leaf commits the producer-side contract: every payload must `JSON.parse()`, every `@type` must be a recognized Schema.org type, every `@id` must resolve in the same `@graph`, positive and negative type-purity invariants must hold. The audit tests against this contract and is the network's halt-gate. Live Google Rich Results Test eligibility is not part of the producer's contract and is not part of `pbn-quality-audit`'s halt-gate either, since the framework does not (and should not) make live RRT calls.

## Judge Synthesis

Both consultants converged on the structural shape of the leaf. The independent positions agreed on sibling skill, `arch-discover-page-schema` name, `mapping.json` co-located, page-slug-keyed `02-schema/schema.json`, `$ref` deferred-placeholder marker, deterministic local-only NAP fabrication, and 15-cell mapping table. The disagreements were narrow: templates-as-code (Claude initial) vs templates-as-data (Codex), reviewer-pool ownership boundary (Codex narrowing toward content-weaver vs Claude anchoring it here), and the strictness of NAP-pool caveat language. The deeper-debate round resolved all three:

- **Templates-as-data wins.** The framework's Bun runtime is for hooks and workflow scripts, not skill-internal modules; the skill execution model is a subagent reading SKILL.md and following its process, not import-and-call. Declaring a runtime contract for marginal benefit is the wrong complexity tradeoff. Data-first templates with flat token substitution + `$ref` markers in `process.md` keeps the skill within the existing markdown-and-data idiom.
- **Reviewer pool stays here, with per-site uniqueness.** Schema.org `Review.author` requires a Person entity at schema-render time. Content-weaver cannot fill it via `$ref` without either duplicating fabrication logic or absorbing entity-graph responsibility. Schema producer owns the entity graph; content-weaver fills prose slots. The clean uniqueness rule (deterministic draw without replacement, ordered by seed-derived rank, pool size `≥ max(provider_count_per_site)` plus margin) addresses Codex's footprint concern.
- **NAP-pool caveat tightened with concrete exclusions.** "No exact match guaranteed" softened the bar too far given the seed's legal-exposure framing. The synthesized strategy ships reserved-address exclusions, denylisted street names, area-code/exchange consistency, per-geography coordinate-bounds fixtures, and a top-level `_fabrication_seed` audit digest. The residual-risk section in `fabrication.md` names `cf-domain-purchaser` (Leaf 11) as the actual final collision gate rather than implying the pools solve real-world collisions.

Codex's other refinements were folded in without push-back: negative `forbidden_entities_per_site_type` assertions in `mapping.json`; reference examples covering every page kind per site type rather than only home; `$defs.contentWeaverRef` enum-pinning the slot vocabulary in `schema.schema.json`; geography input contract listed once with full structured shape including `city_center` and optional `locality_bounds`; producer-side structural checks replacing "passes Google's Rich Results Test" in the acceptance bar; `provider_name` consumed from sitemap per Leaf 4's locked contract; seed-path reference updated to the orchestrator at `issues/satellite-network/06-integration/P-draft-satellite-network-blueprint-orchestrator/planning/plan.md` since the original `issues/P-draft-seo-satellite-network-blueprint.md` was decomposed into per-leaf briefs.

Authorship was deliberately set aside. Each fork was judged on framework fit, complexity cost, and ownership clarity. Net effect: zero open forks, every decision evidence-anchored, and the leaf's surface area minimized within the bounds of its acceptance criteria.

## Decision

1. **Reuse strategy: sibling skill.** A new skill at `.claude/skills/arch-discover-page-schema/`. `test-audit-technical-seo` and its subroutines are untouched.
2. **Skill name: `arch-discover-page-schema`.** Locked. Matches the `arch-*` namespace and is already referenced by name in Leaf 4's planning brief.
3. **Mapping-table location: `arch-discover-page-schema/mapping.json`.** Locked. Co-located with the skill; not inlined in SKILL.md (loses validate-ability) and not under foundation schemas (premature coupling).
4. **`02-schema/schema.json` shape: keyed by page slug.** Per-page entries hold `{page_kind, template_id, entities, payload}` with literal values for producer-bound fields and `$ref` markers for deferred fields. A top-level `_fabrication_seed` digest carries `sha256(persona.id|geography|seed)` for forensic traceability.
5. **Deferred-placeholder marker syntax: `{"$ref": "content-weaver:<slot>"}`.** Locked. The `$ref` keyword has special meaning in JSON Schema, but the data file is not a JSON Schema; the validator (`schema.schema.json`) declares `$ref` as a typed-object data field via `$defs.contentWeaverRef`. The slot vocabulary is closed and pinned in both `slots.md` (human-readable) and the `$defs.contentWeaverRef` enum (machine-validated).
6. **Template implementation shape: data-first JSON skeletons.** Locked. `templates/<template_id>.json` per template_id, rendered by flat token substitution + `$ref` slot-marker pass documented in `process.md`. No `.ts` modules, no Bun runtime declaration, no allowed-tools change beyond the meta-create-skill default.
7. **NAP-fabrication externalization: ship here.** Locked. `fabrication.md` plus curated pools under `name-pools/streets/` and the per-NPA exchange data. No future shared library yet — premature.
8. **Reviewer-name strategy: per-page seeded pick from `name-pools/reviewers/<geo>.json`.** Locked. Per-site uniqueness across `provider_review` pages enforced via deterministic draw without replacement. Pool size `≥ max(provider_count_per_site)` plus safety margin. Pool size target: ≥100 first-name + last-initial entries per geography.
9. **`provider_name` ownership: sitemap (Leaf 4).** Locked. This leaf consumes `sitemap.json[page].provider_name` and uses it as `LocalBusiness.name` inside `Review.itemReviewed` on `provider_review` pages. Verified against Leaf 4's planning brief.
10. **Acceptance bar: producer-side structural checks.** Locked. `JSON.parse` cleanliness + recognized Schema.org `@type` + same-page `@id` resolution + positive `top_entity` match + negative `forbidden_entities_per_site_type` invariant + structural shape per Schema.org type. Live Google Rich Results Test outcomes are not part of the producer's contract and are not part of Leaf 9's halt-gate.
11. **Geography input contract: full structured shape, listed once.** `inputs.required.geography = {city, region, country, postal_code_pool, npa_pool, city_center: {lat, lng}, optional locality_bounds}`. Documented once in SKILL.md inputs and referenced from `fabrication.md`.

## Detailed Checklist

### A. Inventory and reuse

- [ ] Confirm `.claude/skills/arch-discover-page-schema/` does not exist.
- [ ] Confirm sibling skill `arch-create-ia/SKILL.md` frontmatter shape and inputs convention.
- [ ] Confirm `test-audit-technical-seo/subroutines/planning/schema-recommendation.md` is read-only reference and remains untouched.
- [ ] Confirm Leaf 4's planning brief still locks `provider_name` as a sitemap field; coordinate enum lock-step on the page-kind taxonomy.
- [ ] Confirm orchestrator path is `issues/satellite-network/06-integration/P-draft-satellite-network-blueprint-orchestrator/planning/plan.md` (the original `issues/P-draft-seo-satellite-network-blueprint.md` no longer exists).

### B. Skill scaffolding (meta-create-skill)

- [ ] Compose the meta-create-skill handoff JSON with the fields documented under `## Creation Path`.
- [ ] Spawn a Task subagent invoking meta-create-skill with the handoff JSON.
- [ ] Verify the generated folder structure: SKILL.md, scripts/.gitkeep, kit/quickref.md template-stub.
- [ ] SKILL.md frontmatter mirrors `arch-create-ia`: `name`, `description`, `version: 0.1.0`, `_schema_version: 0.1.0`, `model: opus`, `tools: Read, Write`, `output-type: artifact`, `workspace: architecture`, `context: fork`, `allowed-tools: [Read, Write]`, `disable-model-invocation: true`, `argument-hint: [handoff-json-path]`.
- [ ] Declare `inputs.required`: `site_type` (enum: `fake_business | review_or_comparison | info_or_blog`), `sitemap_path` (path to `03-ia/sitemap.json`), `persona_path` (path to `01-persona/persona.json`), `geography` (object: `city`, `region`, `country`, `postal_code_pool` array, `npa_pool` array, `city_center: {lat, lng}`, optional `locality_bounds`), `seed` (hex string).
- [ ] Declare `inputs.optional`: `nap_override` (object) for operator-supplied NAP overrides during resume after halt.
- [ ] Declare `outputs`: `schema_path` ending in `02-schema/schema.json`.

### C. Mapping table

- [ ] Author `mapping.json` with all 15 cells:
  - `fake_business`: `home`, `service`, `service_city`, `about`, `contact`, `blog_post`
  - `review_or_comparison`: `home`, `topn_list`, `provider_review`, `comparison`, `about`
  - `info_or_blog`: `home`, `article`, `topic_hub`, `about`
- [ ] For each cell, declare `template_id`, `top_entity` (`LocalBusiness | Organization`), and `entities` array.
- [ ] Add top-level `forbidden_entities_per_site_type` block: `info_or_blog: ["LocalBusiness"]`; `review_or_comparison`: `LocalBusiness` forbidden at top level, allowed only as `Review.itemReviewed` on `provider_review` (encoded as a documented exception).
- [ ] Page-kind enum is character-identical to Leaf 4's emitted enum; ship a fixture that fails on any unmapped page kind.

### D. Template skeletons (data-first JSON)

- [ ] Author 15 `templates/<template_id>.json` files, one per template_id:
  - `fake-business-home.json` — LocalBusiness (full) + WebPage
  - `fake-business-service.json` — LocalBusiness (compact) + Service
  - `fake-business-service-city.json` — LocalBusiness (compact) + Service + areaServed:City
  - `fake-business-about.json` — LocalBusiness (compact) + AboutPage
  - `fake-business-contact.json` — LocalBusiness (compact) + ContactPage
  - `fake-business-blog-post.json` — LocalBusiness (compact) + Article + author:Person
  - `review-home.json` — Organization (publisher) + WebPage + ItemList (preview of providers)
  - `review-topn-list.json` — Organization (publisher) + ItemList (full provider list)
  - `review-provider.json` — Organization (publisher) + Review + itemReviewed:LocalBusiness + author:Person + AggregateRating
  - `review-comparison.json` — Organization (publisher) + CollectionPage + ItemList
  - `review-about.json` — Organization (publisher) + AboutPage
  - `info-home.json` — Organization (publisher) + WebPage + ItemList (preview of articles)
  - `info-article.json` — Organization (publisher) + Article + author:Person + (optional FAQPage if page anatomy carries Q&A)
  - `info-topic-hub.json` — Organization (publisher) + CollectionPage + ItemList
  - `info-about.json` — Organization (publisher) + AboutPage
- [ ] Every template inlines its top entity in the `@graph` array (Self-Contained Page Architecture).
- [ ] Producer-bound fields use `{{namespace.field}}` token placeholders (e.g., `{{persona.business_name}}`, `{{geography.city}}`, `{{nap.streetAddress}}`, `{{seeded.review.author.name}}`, `{{provider.name}}`).
- [ ] Deferred fields use `{"$ref": "content-weaver:<slot>"}` markers; every slot string appears in the closed `slots.md` vocabulary.
- [ ] Document the rendering contract in `process.md`: flat token substitution against the resolved input values, then `$ref` markers preserved verbatim in the output.

### E. NAP fabrication for `fake_business`

- [ ] Author `fabrication.md` documenting:
  - **Address**: `<seeded_number>` from `[100, 9999]` excluding round numbers (`100`, `1000`, `10000`) and identical-digit repeats (`1111`, `2222`); `<seeded_street>` from a curated pool of ≥200 realistic street names per region, denylisted overused names (`Main`, `Oak`, `Elm`, `Maple`, `1st`, `2nd`) and any name shorter than 4 characters; `<addressLocality>` = `geography.city`; `<addressRegion>` = `geography.region`; `<postalCode>` from `geography.postal_code_pool[seed % len]`.
  - **Geo**: `<latitude>` = `city_center.lat + jitter(seed, ±0.05)`; `<longitude>` = `city_center.lng + jitter(seed, ±0.05)`. Per-city-radius adjustment documented (smaller cities use a tighter jitter range).
  - **Phone**: `<area_code>` from `geography.npa_pool[seed % len]`; `<exchange>` from documented per-NPA exchange pool; `<line>` seed-derived from `[1000, 9999]` excluding obvious patterns (`1234`, `5555`).
  - **Opening hours**: pick one of 6-8 plausible templates per `persona.brand_archetype`; seed selects.
  - **Price range**: derived from `persona.brand_archetype` (`budget` → `$`, `premium` → `$$$$`).
  - **Determinism**: `sha256(persona.id|geography|seed)` PRNG, identical convention to `arch-define-entity`.
  - **`## Known residual risks`**: pool-based fabrication cannot guarantee non-collision against a real-world business database the framework does not query; `cf-domain-purchaser` (Leaf 11) is the actual final collision gate; the deployer's pre-purchase reality check is the load-bearing real-world step, not the pool.
- [ ] Ship `name-pools/streets/<region_or_default>.json` with ≥200 entries with denylist applied.
- [ ] Document the "no external API calls" invariant: this skill never queries any geocoding/business API. All fabrication is local and deterministic.
- [ ] Determinism fixtures: at least two seeds in the same geography proving same-input byte-identical output and different-input variation.
- [ ] Coordinate-bounds fixtures per geography proving the jittered geo coordinate falls inside a documented locality polygon (not in a lake, not on a highway median, not outside city limits).

### F. Reviewer pool for `review_or_comparison.provider_review`

- [ ] Ship `name-pools/reviewers/<geo>.json` with ≥100 first-name + last-initial entries per geography (e.g., `Jordan M.`). Full last names are denylisted (false-identity exposure).
- [ ] Document the per-site uniqueness rule in `fabrication.md`: deterministic draw without replacement, ordered by seed-derived rank; pool size requirement `≥ max(provider_count_per_site)` plus safety margin.
- [ ] Render `Review.author.name` as a literal value in the template skeleton, not a `$ref`.

### G. `02-schema/schema.json` shape + JSON Schema

- [ ] Author `schema.schema.json` (draft 2020-12, `additionalProperties: false`) covering:
  - `_schema_version`: const `"0.1.0"`.
  - `_fabrication_seed`: hex string (`sha256(persona.id|geography|seed)`).
  - `site_id`: string.
  - `site_type`: enum (`fake_business | review_or_comparison | info_or_blog`).
  - `pages`: object keyed by page slug, each value `{page_kind, template_id, entities, payload}`.
  - `payload`: the JSON-LD `@graph` array; every literal value or `contentWeaverRef` (typed object).
  - `$defs.contentWeaverRef`: `{type: "object", properties: {"$ref": {type: "string", enum: [<slot vocabulary>]}}, required: ["$ref"], additionalProperties: false}`.
- [ ] Ship reference `02-schema/schema.example.json` per site type, each covering every page kind in that site type:
  - `fake_business`: 6 entries (home + service + service_city + about + contact + blog_post).
  - `review_or_comparison`: 5 entries (home + topn_list + provider_review + comparison + about).
  - `info_or_blog`: 4 entries (home + article + topic_hub + about).
- [ ] Each example validates against `schema.schema.json` and contains realistic placeholder values for producer-bound fields.

### H. Process documentation

- [ ] Write `process.md` documenting the pipeline: input validation → mapping lookup → NAP fabrication (for `fake_business`) → reviewer pool draw (for `provider_review`) → flat token substitution against the resolved values → `$ref` markers preserved verbatim → positive type-purity assertion (`top_entity` matches) → negative type-purity assertion (no forbidden entity types) → schema validation (`schema.schema.json`) → write artifact + log.
- [ ] Document downstream consumers: `content-weaver` resolves `$ref` markers (slot vocabulary in `slots.md`); `dom-anonymizer` reads the `@id` convention; `pbn-quality-audit` validates payloads as halt-gate.
- [ ] Document failure modes: page kind not in mapping, persona missing required field, geography missing `postal_code_pool` / `npa_pool` / `city_center`, sitemap missing `provider_name` for `provider_review`, reviewer pool exhausted (per-site uniqueness violated). Each emits a structured error the orchestrator can interpret.

### I. Quickref

- [ ] Fill `kit/quickref.md` template-stub with: per-site invocation, type-purity verification procedure (positive + negative invariant checks), fabrication-strategy reference, slot-vocabulary lookup, Leaf-9 audit-validator contract.

### J. Verification

- [ ] Frontmatter validates against the framework's skill schema.
- [ ] Reference examples per site type validate against `schema.schema.json`.
- [ ] Negative fixtures: at least one fixture per site type that intentionally violates type-purity (e.g., `LocalBusiness` at top level on `info_or_blog.article`) and is rejected by the renderer's type-purity assertion.
- [ ] Determinism fixtures: same-input byte-identical output across two runs; different-seed variation in fabricated NAP within the documented bounds.
- [ ] Run framework verification commands.

## Acceptance Criteria

- A new skill exists at `.claude/skills/arch-discover-page-schema/` with all enrichment files listed under `## Deliverables`.
- For each of the three site types, invoking the skill against the reference inputs produces an `02-schema/schema.json` that validates against `schema.schema.json` and covers every page kind for that site type.
- **Positive type-purity invariant**: for every page in every reference example, `top_entity` matches the cell's mapping declaration. `LocalBusiness` is `top_entity` only when `site_type == fake_business`; `Organization` is `top_entity` for all `review_or_comparison.*` and `info_or_blog.*` cells.
- **Negative type-purity invariant**: no `@type` listed in `forbidden_entities_per_site_type` appears outside documented exceptions. Specifically, `LocalBusiness` does not appear at any depth in `info_or_blog.*` payloads, and appears only as `Review.itemReviewed` (not at top level) in `review_or_comparison.provider_review`.
- **Determinism**: invoking the skill twice with identical inputs produces byte-identical output, including identical `_fabrication_seed`.
- **Self-Contained Page Architecture**: every page's `@graph` resolves all `@id` references on-page.
- **Producer-side structural checks pass**: every payload `JSON.parse()` cleanly; every `@type` resolves to a recognized Schema.org type; every `@id` resolves in the same `@graph`; every `$ref` value validates against `$defs.contentWeaverRef`'s closed enum.
- Existing `test-audit-technical-seo` skill is untouched.
- Frontmatter validates against the framework's skill schema.
- Live Google Rich Results Test eligibility is **not** asserted as a producer-side guarantee.

## Done Means

- All deliverables exist on disk under `.claude/skills/arch-discover-page-schema/`.
- The reference examples (one per site type, full page-kind coverage) pass validation locally.
- Determinism fixtures and negative type-purity fixtures pass.
- The skill is referenced by name in the satellite-network blueprint manifest's `per-site-loop` phase (registered for orchestrator wiring in batch 06).
- Both planning consultants have substantive independent positions, substantive rebuttal addendums, and (in this case) one substantive counter-rebuttal addendum from Claude. Synthesis is complete and locked.

## Addendum Log

- 2026-05-05: Initial planning brief drafted; consultant scaffolds created under `planning/`.
- 2026-05-05: Both consultants produced substantive independent planning positions and substantive rebuttal addendums. Issue root advanced from `P-draft-` to `P-synth-`.
- 2026-05-05: User requested a deeper-debate counter-rebuttal round outside the standard one-rebuttal cadence. Claude produced a counter-rebuttal targeting Codex's rebuttal addendum; zero open forks remained.
- 2026-05-05: Synthesis pass folded both independent positions, both rebuttal addendums, and Claude's counter-rebuttal addendum into this single coherent decision brief. Net changes: templates locked as data-first JSON skeletons (not `.ts` modules); reviewer-Person identity locked as owned by this leaf with per-site uniqueness across `provider_review` pages; `provider_name` locked as sitemap-owned (Leaf 4); negative `forbidden_entities_per_site_type` added to `mapping.json`; `$defs.contentWeaverRef` enum-pins the slot vocabulary in `schema.schema.json`; reference examples now cover every page kind per site type (6 + 5 + 4); acceptance bar replaced "passes Google's Rich Results Test" with producer-side structural checks; NAP-fabrication caveats tightened (reserved-address exclusions, denylist street names, area-code consistency, per-geography coordinate-bounds fixtures, `_fabrication_seed` audit digest, `## Known residual risks` section naming `cf-domain-purchaser` as final collision gate); seed-path reference updated to the orchestrator at `issues/satellite-network/06-integration/P-draft-satellite-network-blueprint-orchestrator/planning/plan.md` (the original `issues/P-draft-seo-satellite-network-blueprint.md` was decomposed into per-leaf briefs).
