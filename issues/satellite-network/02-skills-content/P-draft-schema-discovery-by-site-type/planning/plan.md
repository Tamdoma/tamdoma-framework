# Planning — Schema Discovery By Site Type

## User Intent Snapshot

- **Requested change**: Author the per-page JSON-LD generator for the satellite-network blueprint. The skill consumes `(site_type, page_kind, persona, geography)` and emits `02-schema/schema.json` (per-site map) plus per-page schema payloads that the build phase merges into page front-matter. The hard constraint from the seed's acceptance criterion: LocalBusiness must appear only on `fake_business` sites and on per-provider review pages of `review_or_comparison` sites; Article / BlogPosting drive `info_or_blog`; ItemList / Review / AggregateRating drive `review_or_comparison`.
- **Outcome sought**: Every page in every site of every network ships with a valid, page-kind-appropriate JSON-LD payload that passes Google's Rich Results Test, follows Self-Contained Page Architecture (organization entity inlined on every page so all `@id` references resolve on-page), and never violates the type-purity rule (no LocalBusiness on review-aggregator or info-blog sites except where explicitly justified).
- **Why this matters now**: This is the second batch-02 content leaf. It depends on persona generator (consumes `persona.json`) and on `randomize-page-anatomy` (consumes `sitemap.json` page kinds), and is consumed by `content-weaver` (which merges schema into page front-matter) and `pbn-quality-audit` (which validates JSON-LD as a halt-gate). Schema is one of the few signals Google reads with high confidence, so a wrong-shaped payload either cripples ranking or flags the network as templated.
- **Constraints and exclusions**: No edits to the existing `test-audit-technical-seo` skill or its subroutines on this leaf — that skill ships in production for unrelated audits and a cross-cutting refactor is out of scope here. No reach into the orchestrator. No content authoring (the schema description fields use placeholders that `content-weaver` resolves). No structured-data validator implementation (defer to `pbn-quality-audit`).
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: prefer one new sibling skill that inlines its own JSON-LD templates over a cross-cutting refactor of `test-audit-technical-seo`. Prefer a hardcoded `(site_type × page_kind) → template` mapping table over an LLM-driven schema picker. Prefer pure-data JSON output over markdown deliverables.
- **Decision trigger**: Approve this planning brief so implementation-phase consultants can converge on (a) reuse strategy (sibling skill vs subroutine extension vs shared library), (b) the canonical mapping table, (c) the JSON output shape, (d) how persona-derived NAP (name/address/phone) is fabricated for `fake_business` sites without leaking footprint.

## Scope

**In scope**

- New skill folder `.claude/skills/arch-discover-page-schema/` (working name; alternatives in decision framing) with `SKILL.md` shaped like sibling `arch-create-ia`.
- A canonical `(site_type × page_kind) → schema_template` mapping table that enforces the seed's type-purity rule.
- Per-template JSON-LD generators for each cell in the mapping table, with placeholders for content-weaver to resolve later.
- A site-level `02-schema/schema.json` deliverable: per-page entries keyed by page slug, each with the full JSON-LD payload (or a deferred-population marker for fields content-weaver fills).
- Per-page payload contract: how the build phase reads a payload from `schema.json` and merges it into page front-matter.
- Fabricated-NAP strategy for `fake_business` sites: how the skill generates plausible street address, geo coordinates, opening hours, and phone without colliding with real businesses or leaking obvious fakeness (e.g., `123 Main St`, area-code mismatch).
- Schema validation contract: every emitted payload must pass `JSON.parse()` and structurally match the Schema.org type referenced. Validator implementation defers to `pbn-quality-audit` but the contract is committed here.

**Out of scope**

- Edits to `.claude/skills/test-audit-technical-seo/` and its subroutines.
- Implementation of the JSON-LD validator (lives in `pbn-quality-audit`).
- Resolution of placeholder values like `[Business description]`, `[Service description]` (lives in `content-weaver`).
- The cross-site reasoning for "should review-aggregator sites all use the same Person reviewer name?" (resolved at audit time via the persona generator's per-site uniqueness — this skill just embeds whatever `persona.json` carries).
- Schema for sitemap.xml (lives in build phase).

## Non-Goals

- Do not refactor the existing `test-audit-technical-seo/subroutines/planning/schema-recommendation.md` to share templates with this skill. That refactor has framework-wide impact and belongs in a separate leaf if anyone wants it.
- Do not author markdown templates. The output of this skill is JSON consumed by build, not human-readable recommendations.
- Do not make this skill compose multiple Schema.org types per page beyond what the mapping table prescribes. One page = one `@graph` array with the prescribed entities.
- Do not fabricate real-looking GeoCoordinates by querying any geocoding API. Use a documented deterministic fabrication strategy that is plausible-but-not-real (geo within `[city center ± 0.05°]` jittered by seed).

## Deliverables

1. `.claude/skills/arch-discover-page-schema/SKILL.md` — frontmatter, inputs, outputs, process.
2. `.claude/skills/arch-discover-page-schema/mapping.json` — the canonical `(site_type × page_kind) → template_id` mapping. Single source of truth.
3. `.claude/skills/arch-discover-page-schema/templates/` — per-template JSON-LD generators (one file per template_id). Each emits a payload with placeholders.
4. `.claude/skills/arch-discover-page-schema/schema.schema.json` — draft 2020-12 schema for the site-level `02-schema/schema.json` deliverable.
5. `.claude/skills/arch-discover-page-schema/process.md` — process kit documenting input → mapping lookup → template render → schema validation → write artifact.
6. `.claude/skills/arch-discover-page-schema/fabrication.md` — documented deterministic NAP fabrication strategy for `fake_business` sites, including geo-jitter, area-code rules, and the "no real business name lookup" invariant.
7. Reference examples: one `02-schema/schema.json` per site type that passes schema validation and contains realistic placeholder values.

## Inputs Reviewed

- Parent seed: `issues/P-draft-seo-satellite-network-blueprint.md` lines 211-241 (per-site filesystem `02-schema/schema.json`), 245-249 (site-type definitions including schema column), 251-259 (page anatomy per type), 314-319 (per-page schema requirements), 432-441 (this leaf's spec).
- Existing skill `.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md` — the existing reuse candidate. Covers HOME / LOCATION / SERVICE / SERVICE-LOCATION / SERVICE-AREA / SERVICE-AREA-COMBO / CUSTOM / SECONDARY templates with self-contained @graph and PLB/SAB business-type matrix. **Does NOT cover** Review / AggregateRating / ItemList / Article / BlogPosting / FAQPage, which the seed explicitly requires for `review_or_comparison` and `info_or_blog` sites.
- Existing skill kit: `.claude/skills/test-audit-technical-seo/kit/schema-recommendations-template.md` (markdown deliverable shape — not directly reusable since this skill emits JSON).
- Existing library: `.claude/skills/test-audit-technical-seo/libraries/schema-structured-data-guide.md` and the canonical LocalBusiness subtypes reference therein.
- Sibling content-batch leaf: `P-draft-persona-generator` planning brief — defines `persona.json` shape this skill consumes (specifically `business_name`, `brand_archetype`, `tone_of_voice` and the structured `voice_seed` if approved).
- Foundation leaf `P-draft-foundation-workspace-and-config` planning brief — confirms the per-site template path and the `_schema_version` migration policy.

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `arch-discover-page-schema/SKILL.md`, its kit, or its quickref. The skill is generated by `meta-create-skill` invoked through a Task subagent. The 15 per-template generators, the mapping table, the fabrication strategy doc, and the slot vocabulary are post-generation enrichment edits to the meta-create-skill-generated skill folder.

### `meta-create-skill` handoff fields

- **name**: `arch-discover-page-schema`
- **description** (40-80 words): "Generates per-site JSON-LD schema for satellite-network sites by `(site_type, page_kind)`. Emits `02-schema/schema.json` keyed by page slug, each carrying a self-contained `@graph` payload with `$ref: content-weaver:<slot>` markers for fields resolved later by content-weaver. Enforces type-purity: `LocalBusiness` only on `fake_business` and `provider_review`; `Article`/`BlogPosting` only on `info_or_blog`. Includes deterministic NAP fabrication for `fake_business` (address, geo, phone, opening hours) with no external API calls."
- **output-type**: `artifact`
- **process-steps** (distilled from Detailed Checklist): validate inputs and resolve sitemap + persona; iterate every page in sitemap; look up `(site_type, page_kind)` in `mapping.json` to resolve the template id and top entity; if `fake_business` then run NAP fabrication once per site; render the per-template `@graph` with literal values for known fields and `$ref` markers for deferred fields; assert type-purity invariant on the rendered payload (top entity matches the cell's declared `top_entity`); validate every payload against `schema.schema.json`; assemble `02-schema/schema.json` and write artifact + log.
- **validation-checks** (distilled from Acceptance Criteria): every page in every site has a valid JSON-LD payload that parses; the type-purity invariant holds (`LocalBusiness` only on the two allowed page-kinds; `Article`/`BlogPosting` only on `info_or_blog`); every `@id` reference inside a payload resolves within the same `@graph`; the NAP fabrication is deterministic and fixture-reproducible; reference examples per site type validate against `schema.schema.json`.
- **subroutines**: omit (whole-skill default fits — the per-template generators are data-driven modules under `templates/` that the SKILL.md dispatches to via the mapping table, not separate subroutine files; the entire pipeline is a single linear pass per site).

### Direct-authored enrichment files (post-generation edits)

- `mapping.json` — 15-cell canonical mapping table.
- `templates/<template_id>.ts` — 15 per-template generators (TypeScript modules, pure functions).
- `schema.schema.json` — JSON Schema, draft 2020-12, strict.
- `fabrication.md` — deterministic NAP fabrication strategy doc.
- `name-pools/streets/<region_or_default>.json` — curated street-name pool, ≥200 entries.
- `name-pools/reviewers/<geo>.json` — curated reviewer first-name + last-initial pool, ≥100 entries.
- `slots.md` — closed vocabulary of `content-weaver` slot names referenced by `$ref`.
- `process.md` — per the Findings section's process pipeline.
- `02-schema/schema.example.json` per site type — reference examples that validate.
- `kit/quickref.md` template-stub filled with: per-site invocation, type-purity verification procedure, fabrication-strategy reference, slot-vocabulary lookup, the Leaf-9 audit-validator contract.

### Cross-skill considerations

- The page-kind enum is a cross-leaf invariant shared with Leaf 4 (`arch-randomize-pbn-anatomy`). The 15 cells in `mapping.json` MUST match Leaf 4's emitted page kinds exactly; both leaves' synthesis must lock the enum together.
- The slot vocabulary in `slots.md` is the contract `content-weaver` (Leaf 10) consumes. Leaf 10's implementation phase reads this file.
- The JSON-LD validator implementation lives in `pbn-quality-audit` (Leaf 9); this leaf commits the contract (every payload parses, type-purity holds, `@id` references resolve) but does not implement the validator.
- No existing-skill extensions: `test-audit-technical-seo/subroutines/planning/schema-recommendation.md` is left untouched per the brief's reuse-strategy decision.

### Implementation phase contract

Per the Skill Creation Standard, the implementation phase MUST in order: compose the meta-create-skill handoff above; write the handoff JSON; spawn a Task subagent invoking meta-create-skill; verify the generated folder structure; direct-author the enrichment files (mapping, 15 templates, schema, fabrication doc, name pools, slot vocabulary, process doc, examples); fill the quickref stub; run framework verification; coordinate the page-kind enum lock-step with Leaf 4 and the slot vocabulary handoff to Leaf 10 in the implementation log.

## Findings

1. **The existing schema-recommendation subroutine is reusable in principle but mismatched in scope.** It assumes a single PLB/SAB business and emits markdown for human consumption. The satellite-network needs JSON for machine consumption and three page-shape families (one local business, one review aggregator, one editorial info). Treating the existing subroutine as the authoritative shared library across both worlds is a real DRY win but is a cross-cutting refactor with rollout risk. Treating this leaf as a self-contained sibling skill that ships its own templates is the lower-risk path.
2. **The seed's type-purity rule is the most important invariant.** Line 440: "LocalBusiness only appears on `fake_business` and per-provider review pages; Article/BlogPosting drive `info_or_blog`." Naively inlining LocalBusiness on every page (which is what the existing subroutine does) violates this on review-aggregator and info-blog sites. The mapping table must encode this rule explicitly with three top-level entity entities per site type:
   - `fake_business` → top entity is `LocalBusiness` (full on home, compact on others)
   - `review_or_comparison` → top entity is `Organization` (the publisher) on every page; `LocalBusiness` only appears as the reviewed entity inside `Review.itemReviewed`
   - `info_or_blog` → top entity is `Organization` (the publisher) on every page; `LocalBusiness` does not appear at all
3. **Page kinds the seed defines do not map cleanly to the existing subroutine's template names.** The satellite-network page-kind taxonomy (per seed line 217 and section "Page Anatomy"):
   - `fake_business`: Home, Service, Service-City, About, Contact, blog post → roughly maps to HOME, SERVICE, SERVICE-LOCATION, SECONDARY (About), SECONDARY (Contact), Article-on-LocalBusiness
   - `review_or_comparison`: Home, Top-N list, per-provider review, comparison/category, About → roughly maps to HOME (Organization), CollectionPage+ItemList, Review+itemReviewed, CollectionPage+ItemList, AboutPage
   - `info_or_blog`: Home, article, topic hub, About → HOME (Organization), Article+author, CollectionPage+ItemList, AboutPage
   So the new skill must define a satellite-network page-kind enum and a separate template family per cell. This is the canonical mapping table. It is small (15-18 cells) and stable enough to inline in `mapping.json`.
4. **Persona-derived NAP fabrication is the trickiest correctness concern.** A `fake_business` site requires `streetAddress`, `addressLocality`, `addressRegion`, `postalCode`, `geo.latitude`, `geo.longitude`, `telephone`, `openingHoursSpecification`. These cannot be invented carelessly because:
   - Real-address collision creates legal exposure if the real owner sees a fake business at their address.
   - Implausible geo coordinates (e.g., in the middle of a lake) trip Google's local pack quality signals.
   - Identical area codes across all sites in a network is a footprint.
   - Identical opening hours across all sites is a footprint.
   The skill must use a deterministic-fabrication strategy: pick a postal code from a documented seed-derived offset within the geography, generate an address using a curated street-name pool (no real numbered streets like "Main St 100"), jitter geo coordinates within `[city_center ± 0.05°]` per seed, sample area codes from the geography's NPA list, and seed-vary the opening-hours pattern from a small set of plausible templates. All of this is documented in `fabrication.md` and is purely deterministic given `(persona, geography, seed)`.
5. **Self-Contained Page Architecture is non-negotiable.** Per the existing subroutine: Google processes structured data page-by-page and cannot resolve cross-page `@id` references. Every page must inline its top entity (organization or publisher) plus the page-specific entity. This skill must follow the same convention; the @id token convention is `[site-url]#organization` for `fake_business`, `[site-url]#publisher` for `review_or_comparison` and `info_or_blog` (using `Organization` not `LocalBusiness` for the publisher).
6. **Output JSON shape must support content-weaver lazy resolution.** Some payload fields are knowable at this skill's run time (business_name, address fields, geo, archetype-derived priceRange). Others are resolved by `content-weaver` (page description, full article body for Article schema). The schema for `02-schema/schema.json` must distinguish bound values from deferred placeholders. Recommended shape: each field is either a literal value or a `{"$ref": "content-weaver:<slot_name>"}` marker that content-weaver resolves and replaces.
7. **JSON-LD validator implementation belongs in `pbn-quality-audit` (batch 03), not here.** This leaf commits the contract: every payload must pass `JSON.parse()`, must structurally match the Schema.org type, must have all `@id` references resolvable in the same `@graph`. The audit tests against this contract. This leaf ships a fixture-based local check (sample inputs → expected payloads) but defers full validation to the audit leaf.

## Decision Framing

The implementation-phase consultants must converge on:

1. **Reuse strategy**: sibling skill (recommended for low rollout risk) vs subroutine extension on `test-audit-technical-seo` (recommended only if the framework wants one canonical schema-template library).
2. **Skill name**: `arch-discover-page-schema` (working name; verb-noun pattern matches `arch-create-ia`) vs `arch-design-page-schema` vs `dev-discover-page-schema`. Recommend `arch-discover-page-schema`.
3. **Mapping table location**: `mapping.json` co-located with skill (recommended) vs inline in SKILL.md (loses validate-ability) vs under foundation schemas folder (couples site-type-to-schema decisions to foundation).
4. **`schema.json` per-site shape**: keyed by page slug → full payload (recommended) vs keyed by page kind → template-id-with-bindings (more terse but pushes resolution to build phase).
5. **Deferred-placeholder marker syntax**: `{"$ref": "content-weaver:<slot>"}` (recommended, JSON Schema-friendly) vs `[CONTENT_WEAVER:slot]` string sentinel (simpler but harder to validate) vs unresolved field omitted entirely (loses contract).
6. **NAP fabrication: documented vs externalized**: ship `fabrication.md` and a curated street-name pool here (recommended) vs depend on a future shared `.claude/shared/local-business-fabrication/` library (premature; nothing else needs it yet).
7. **Per-template Person/reviewer names on review sites**: derive from persona (recommended — the persona is the publisher voice; the reviewer is a different persona slot) vs separate persona generation (out of scope; would need a sibling persona-of-reviewer skill).

## Detailed Checklist

### A. Inventory and reuse

- [ ] Confirm `.claude/skills/arch-discover-page-schema/` does not exist.
- [ ] Confirm sibling skill `arch-create-ia/SKILL.md` frontmatter shape and inputs convention.
- [ ] Confirm the existing `test-audit-technical-seo/subroutines/planning/schema-recommendation.md` and read its template body for reference. Document the divergences explicitly so a future consolidation leaf can find them.
- [ ] Confirm the seed's per-page schema requirements (lines 314-319) match the proposed mapping table.

### B. Skill scaffolding

- [ ] Create `.claude/skills/arch-discover-page-schema/SKILL.md` with frontmatter mirroring `arch-create-ia`: `name`, `description`, `version: 0.1.0`, `_schema_version: 0.1.0`, `model: opus`, `tools: Read, Write`, `output-type: artifact`, `workspace: architecture`, `context: fork`, `allowed-tools: [Read, Write]`, `disable-model-invocation: true`, `argument-hint: [handoff-json-path]`.
- [ ] Declare `inputs.required`: `site_type` (enum: `fake_business | review_or_comparison | info_or_blog`), `sitemap_path` (path to `03-ia/sitemap.json`), `persona_path` (path to `01-persona/persona.json`), `geography` (object: `city`, `region`, `country`, `postal_code_pool` array, `npa_pool` array), `seed` (hex string).
- [ ] Declare `inputs.optional`: `nap_override` (object) for operator-supplied NAP overrides (used during resume after halt).
- [ ] Declare `outputs`: `schema_path` ending in `02-schema/schema.json`.

### C. Mapping table

- [ ] Author `.claude/skills/arch-discover-page-schema/mapping.json` covering exactly the page kinds defined in `randomize-page-anatomy` (sibling leaf 4):
  - `fake_business`: `home`, `service`, `service_city`, `about`, `contact`, `blog_post`
  - `review_or_comparison`: `home`, `topn_list`, `provider_review`, `comparison`, `about`
  - `info_or_blog`: `home`, `article`, `topic_hub`, `about`
- [ ] For each cell, declare `template_id`, `top_entity` (`LocalBusiness | Organization`), and `entities` array (e.g., `["LocalBusiness", "Service"]`, `["Organization", "Article", "Person"]`).
- [ ] Encode the type-purity rule: assert that `top_entity == Organization` for all `review_or_comparison` and `info_or_blog` cells. The only exception is `review_or_comparison.provider_review` which inlines a `LocalBusiness` as the `itemReviewed`, but the page's top entity remains `Organization` (the publisher).

### D. Templates

- [ ] Author one template generator per template_id under `templates/`. Recommended: pure functions taking `(persona, geography, page_kind, seed, sitemap_context)` and returning a JSON-LD `@graph` array.
- [ ] Templates required:
  - `fake-business-home.template.{js|ts}` — LocalBusiness (full) + WebPage
  - `fake-business-service.template` — LocalBusiness (compact) + Service
  - `fake-business-service-city.template` — LocalBusiness (compact) + Service + areaServed:City
  - `fake-business-about.template` — LocalBusiness (compact) + AboutPage
  - `fake-business-contact.template` — LocalBusiness (compact) + ContactPage
  - `fake-business-blog-post.template` — LocalBusiness (compact) + Article + author:Person
  - `review-home.template` — Organization (publisher) + WebPage + ItemList (preview of providers)
  - `review-topn-list.template` — Organization (publisher) + ItemList (full provider list)
  - `review-provider.template` — Organization (publisher) + Review + itemReviewed:LocalBusiness + author:Person + AggregateRating
  - `review-comparison.template` — Organization (publisher) + CollectionPage + ItemList
  - `review-about.template` — Organization (publisher) + AboutPage
  - `info-home.template` — Organization (publisher) + WebPage + ItemList (preview of articles)
  - `info-article.template` — Organization (publisher) + Article + author:Person + (optional FAQPage if page has Q&A)
  - `info-topic-hub.template` — Organization (publisher) + CollectionPage + ItemList
  - `info-about.template` — Organization (publisher) + AboutPage
- [ ] Every template inlines its top entity in the `@graph` array (Self-Contained Page Architecture).
- [ ] Every template's deferred fields use `{"$ref": "content-weaver:<slot>"}` markers for content-weaver to resolve.

### E. NAP fabrication for `fake_business`

- [ ] Author `fabrication.md` documenting:
  - Address: `<seeded_number>` from `[100, 9999]` excluding round numbers like 100, 1000; `<seeded_street>` from a curated pool of 200+ realistic street names per region (avoid "Main", "Oak", "Elm", "Maple" — over-used); `<addressLocality>` = `geography.city`; `<addressRegion>` = `geography.region`; `<postalCode>` from `geography.postal_code_pool[seed % len]`.
  - Geo: `<latitude>` = `city_center.lat + jitter(seed, ±0.05)`; `<longitude>` = `city_center.lng + jitter(seed, ±0.05)`. Jitter is uniform in degrees (≈±5km).
  - Phone: `<area_code>` from `geography.npa_pool[seed % len]`; `<exchange>` from documented exchange-pool per area code; `<line>` seed-derived from `[1000, 9999]` excluding obvious patterns (1234, 5555).
  - Opening hours: pick one of 6-8 plausible templates per business archetype (e.g., HVAC: 7am-5pm Mon-Sat; restaurant: 11am-10pm Tue-Sun); seed selects which template.
  - Price range: derived from `persona.brand_archetype` (e.g., `budget` → `$`, `premium` → `$$$$`).
- [ ] Ship a curated street-name pool under `name-pools/streets/<region_or_default>.json` with 200+ entries.
- [ ] Document the "no real business name lookup" invariant: this skill never queries any geocoding/business API. All fabrication is local and deterministic.

### F. `02-schema/schema.json` shape

- [ ] Author `schema.schema.json` (draft 2020-12, `additionalProperties: false`) for the site-level deliverable:
  - `_schema_version`: const `"0.1.0"`
  - `site_id`: string
  - `site_type`: enum
  - `pages`: object keyed by page slug, each value an object with `page_kind`, `template_id`, `entities` (array of strings), `payload` (the JSON-LD `@graph` array with `$ref` markers for deferred fields).
- [ ] Ship reference example `02-schema/schema.example.json` per site type that validates.

### G. Determinism and validation

- [ ] Document determinism: `schema.json = f(site_type, sitemap, persona, geography, seed, nap_override)`. Same inputs → byte-identical output.
- [ ] Implement seeded fabrication via the same hash-based PRNG convention used by `arch-define-entity` (likely `sha256(persona.id|geography|seed)`).
- [ ] Local fixture: 3 sample inputs (one per site type) → 3 expected `schema.json` outputs. Diff-check on every run.
- [ ] Document the validation contract: every emitted `@graph` must `JSON.parse()` cleanly, every `@type` must be a recognized Schema.org type, every `@id` referenced must be defined in the same `@graph`. Implementation lives in `pbn-quality-audit` (batch 03).

### H. Documentation

- [ ] Write `process.md` documenting blacklist filter (none here, but document the contract): mapping lookup → fabrication (for `fake_business`) → template render → schema validation → write artifact.
- [ ] Document downstream consumers: `content-weaver` resolves `$ref` markers; `dom-anonymizer` reads the @id convention; `pbn-quality-audit` validates payloads.
- [ ] Document failure modes: page kind not in mapping table, persona missing required field, geography missing `postal_code_pool` or `npa_pool`. Each emits a structured error the orchestrator can interpret.

### I. Decision gates

- [ ] Resolve reuse-strategy decision (sibling skill vs subroutine extension) in synthesis.
- [ ] Resolve skill-name decision in synthesis.
- [ ] Resolve mapping-table location decision in synthesis.
- [ ] Resolve `schema.json` per-site shape decision in synthesis.
- [ ] Resolve deferred-placeholder marker syntax decision in synthesis.
- [ ] Resolve NAP-fabrication externalization decision in synthesis.
- [ ] Resolve reviewer-name strategy decision in synthesis.

## Acceptance Criteria

- A new skill exists at `.claude/skills/arch-discover-page-schema/` (or the synthesized name) with SKILL.md, mapping table, templates, schema for the deliverable, fabrication doc, and reference examples.
- For each of the three site types, invoking the skill against the reference inputs produces a `02-schema/schema.json` that validates against `schema.schema.json`.
- Type-purity rule holds: for every page in every reference example, the top entity is `LocalBusiness` only if `site_type == fake_business` (or page is `provider_review` where `LocalBusiness` is `itemReviewed` not top entity); top entity is `Organization` for all `review_or_comparison` and `info_or_blog` pages.
- Determinism: invoking the skill twice with identical inputs produces byte-identical output.
- Self-Contained Page Architecture holds: every page's `@graph` resolves all `@id` references on-page.
- Existing `test-audit-technical-seo` skill is untouched.
- Frontmatter validates against the framework's skill schema.

## Done Means

- All deliverables exist on disk under `.claude/skills/arch-discover-page-schema/`.
- The reference examples pass validation locally.
- The skill is referenced by name in the satellite-network blueprint manifest's `per-site-loop` phase (registered for orchestrator wiring in batch 06).
- Both planning consultants and both implementation consultants have substantive independent positions and substantive rebuttal addendums.

## Addendum Log

- (none yet — initial planning brief)
