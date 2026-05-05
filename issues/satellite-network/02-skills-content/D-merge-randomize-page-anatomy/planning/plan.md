# Planning — Randomize Page Anatomy

## User Intent Snapshot

- **Requested change**: Author the per-site IA randomizer for the satellite-network blueprint. The skill consumes `(site_type, niche, geography, seed, persona)` and emits `03-ia/sitemap.json` with a deterministic-but-cross-site-divergent page count, page-kind mix, slug set, and parent-child structure that respects each site type's anatomy band (per seed lines 251-259) while obeying the ≥10-page floor.
- **Outcome sought**: 10 sites in one network produce 10 sitemaps that all satisfy the page-floor constraint, all match the per-type page-kind mix bands, all use persona-aware page names (tone of voice and brand archetype influence slug pools), and all have pairwise URL-slug-set Jaccard similarity below the threshold defined by `pbn-quality-audit`. This guarantees that the network does not visibly templated when an auditor walks the site URLs.
- **Why this matters now**: This is the third batch-02 content leaf. It depends on persona generator (for tone-aware naming) and foundation (for the per-site template + slug conventions). It is consumed by `arch-discover-page-schema` (which keys its mapping by `sitemap.json`'s page kinds), by `authority-link-weaver` (which sources dilutors per page), by `image-folder-bootstrap` (which creates `06-images/pages/<slug>/` per slug), and by `content-weaver` (which writes the per-page Markdown). A wrong page-kind enum or slug rule here cascades to every downstream skill in the per-site loop.
- **Constraints and exclusions**: No edits to the existing `arch-create-ia` skill or its subroutines on this leaf — its scope (LOCAL/NATIONAL/ECOMMERCE detection emitting markdown architecture documents) does not match satellite-network's deterministic JSON sitemap need. No content authoring (this skill produces structure only). No real geocoding API (neighborhood lists for `service_city` come from a curated pool keyed by `geography`).
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: prefer one new sibling skill that ships its own page-mix tables and slug pools over extending `arch-create-ia` with a satellite-network mode. Prefer a deterministic seed-driven mix over an LLM-driven page planner. Prefer hub-and-spoke micro-IA on review sites (the SEO-correct shape) over a flat sibling structure.
- **Decision trigger**: Approve this planning brief so the implementation-phase consultants can converge on (a) reuse strategy (sibling skill vs subroutine extension), (b) the per-type page-mix tables, (c) URL slug rules per page kind, (d) hub-and-spoke pattern for review sites, (e) how persona-aware naming integrates without losing determinism.

## Scope

**In scope**

- New skill folder `.claude/skills/arch-randomize-pbn-anatomy/` (working name; alternatives in decision framing) with `SKILL.md`.
- Per-site-type page-kind mix tables (declarative band ranges, per-kind min/max counts, parent-child rules).
- Slug pools per niche per page kind, persona-tone-aware (e.g., `high_tech` archetype draws from a different service-slug pool than `family_owned`).
- Neighborhood pools per geography for `service_city` page generation.
- Topic pools per niche for `article` and `blog_post` page generation.
- Provider-name pools per geography for `provider_review` page generation (overlap with the reviewer pool from `arch-discover-page-schema` — see decision framing).
- The `03-ia/sitemap.json` schema (draft 2020-12, strict).
- Deterministic seed-driven generator: same `(site_type, niche, geography, seed, persona, page_count_override?)` → byte-identical sitemap.
- Acceptance harness: 10 invocations on one (niche, geo) with rotating seeds → pairwise URL-slug-set Jaccard similarity below threshold.

**Out of scope**

- Edits to `.claude/skills/arch-create-ia/` and its subroutines, kits, or libraries.
- Page content authoring (lives in `content-weaver`).
- Per-page schema selection (lives in `arch-discover-page-schema` — that skill keys off the page kinds this skill emits).
- Per-page link planning (lives in `authority-link-weaver`).
- Internal cross-site cross-linking (out of scope for v1; behind `cross_link_mode` flag in the network config).

## Non-Goals

- Do not refactor `arch-create-ia` to share slug-pool or page-mix logic. Those concerns are blueprint-specific to satellite-network.
- Do not generate slugs via LLM. Slug pools are curated data files; generation is deterministic seeded selection. LLMs can produce charming slugs but they create non-determinism on resume-after-halt.
- Do not enforce the URL-slug Jaccard threshold inside this skill. The skill emits sitemaps; the cross-site audit (batch 03 `pbn-quality-audit`) measures Jaccard. This skill ships an acceptance fixture proving it can hit the threshold for the canonical inputs, but cross-site enforcement is the audit's job.
- Do not invent a "page-mix DSL" that lets operators define new site types at runtime. Site types are a closed set: `fake_business | review_or_comparison | info_or_blog`. New site types require a new leaf.

## Deliverables

1. `.claude/skills/arch-randomize-pbn-anatomy/SKILL.md` — frontmatter, inputs, outputs, process.
2. `.claude/skills/arch-randomize-pbn-anatomy/page-mix-tables.json` — per-site-type bands and per-kind min/max counts.
3. `.claude/skills/arch-randomize-pbn-anatomy/slug-pools/` — per-niche per-page-kind slug pools, organized as `<niche>/<page_kind>/<archetype_or_default>.json`.
4. `.claude/skills/arch-randomize-pbn-anatomy/neighborhoods/<geo>.json` — neighborhood pools for `service_city` generation.
5. `.claude/skills/arch-randomize-pbn-anatomy/topic-pools/<niche>.json` — article/blog-post topic pools.
6. `.claude/skills/arch-randomize-pbn-anatomy/provider-pools/<geo>.json` — fictional provider-name pools for `provider_review` pages.
7. `.claude/skills/arch-randomize-pbn-anatomy/sitemap.schema.json` — draft 2020-12 strict schema for `03-ia/sitemap.json`.
8. `.claude/skills/arch-randomize-pbn-anatomy/process.md` — process kit documenting input → page-count selection → page-kind allocation → slug-pool draws → parent-child wiring → schema validation → write artifact.
9. `.claude/skills/arch-randomize-pbn-anatomy/url-rules.md` — slug rules per page kind, depth caps, no-trailing-slash convention, reserved-slug list.
10. Reference examples: one `03-ia/sitemap.json` per site type that passes validation.

## Inputs Reviewed

- Parent seed: `issues/P-draft-seo-satellite-network-blueprint.md` lines 211-241 (per-site filesystem `03-ia/sitemap.json`), 243-249 (site-type definitions with page floor 10), 251-259 (page anatomy bands per type), 443-452 (this leaf's spec).
- Existing skill `.claude/skills/arch-create-ia/SKILL.md` — heavyweight LOCAL/NATIONAL/ECOMMERCE detector emitting markdown architecture documents with `pageType` registry. Useful as reference for slug-rule depth and `pageType` semantics, but its scope (real-business IA) is the wrong target for satellite-network (deterministic randomized PBN sitemap).
- Sibling content-batch leaf 3 `P-draft-schema-discovery-by-site-type` planning brief — defines the page-kind enum that this skill must produce. The two leaves' page-kind enums must match exactly.
- Sibling content-batch leaf 2 `P-draft-persona-generator` planning brief — defines `persona.json` shape with `brand_archetype`, `tone_of_voice`, structured `voice_seed`. The naming logic in this skill consumes `brand_archetype` to pick the right slug pool.
- Foundation leaf — confirms per-site template path, slug conventions for `network_id`/`site_id`, `_schema_version` migration policy.

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `arch-randomize-pbn-anatomy/SKILL.md` or its kit. The skill is generated by `meta-create-skill` invoked through a Task subagent. The page-mix tables, slug pools, neighborhood pools, topic pools, provider pools, and URL-rules doc are post-generation enrichment edits.

### `meta-create-skill` handoff fields

- **name**: `arch-randomize-pbn-anatomy`
- **description** (40-80 words): "Generates per-site `03-ia/sitemap.json` for satellite-network sites with deterministic seed-driven page count, page-kind mix, slug set, and parent-child structure. Slug pools branch on `persona.brand_archetype` so 10 sites in one network with the same niche and geography produce sitemaps whose pairwise URL-slug-set Jaccard similarity sits below the audit threshold. Default hub-and-spoke micro-IA on review_or_comparison sites; flat IA via operator override. Owns curated neighborhood, provider-name, topic, and slug pools."
- **output-type**: `artifact`
- **process-steps** (distilled from Detailed Checklist): validate inputs and resolve persona; pick page count via seeded draw within the per-type band; allocate page-kind mix per the `page-mix-tables.json` bands; enforce ≥10-page floor by drawing additional from the documented filler kind if seeded sum is below 10; draw slugs from `slug-pools/<niche>/<page_kind>/<archetype_or_default>.json` per page; wire parent-child relationships per the hub-and-spoke (or flat-override) rule per site type; build URL paths per the per-page-kind rules in `url-rules.md`; assert reserved-slug exclusion and depth caps; validate against `sitemap.schema.json`; write artifact and log.
- **validation-checks** (distilled from Acceptance Criteria): every site has ≥10 pages; page-kind enum exactly matches Leaf 3's `mapping.json` cells; reserved slugs never appear in any pool draw; parent-child depth never exceeds 3; 10 invocations on one `(niche, geo)` with rotating seeds and rotating personas yield 10 sitemaps with pairwise URL-slug-set Jaccard similarity below the threshold inherited from `pbn-quality-audit`; reference examples per site type validate.
- **subroutines**: omit (whole-skill default fits — the entire pipeline is a single linear pass per site, with all branch logic data-driven by the page-mix tables and slug pools).

### Direct-authored enrichment files (post-generation edits)

- `page-mix-tables.json` — per-site-type bands and per-kind min/max counts with the ≥10-page floor enforcement.
- `slug-pools/<niche>/<page_kind>/<archetype_or_default>.json` — curated, ≥50 entries per pool for seed-required niches.
- `neighborhoods/<geo>.json` — curated, ≥20 neighborhoods per supported geography.
- `topic-pools/<niche>.json` — curated, ≥50 article topics per niche.
- `provider-pools/<geo>.json` — curated, ≥100 fictional provider names per geography.
- `sitemap.schema.json` — JSON Schema, draft 2020-12, strict; enforces page-kind enum exactly.
- `process.md` and `url-rules.md` — per the Findings section's process pipeline and URL invariants.
- Reference examples (`03-ia/sitemap.example.json` per site type) — validate against schema.
- Acceptance harness under `test/` (Bun runner) — direct-authored.
- `kit/quickref.md` template-stub filled with: per-site invocation, slug-pool curation expectations, hub-and-spoke vs flat semantics, Jaccard-threshold coordination with Leaf 9.

### Cross-skill considerations

- Page-kind enum cross-leaf invariant (Leaves 3, 4, 5, 6, 10): synthesis on Leaves 3 and 4 must lock the enum together. The implementation phase coordinates with Leaf 3.
- URL-slug Jaccard threshold inherited from `pbn-quality-audit` (Leaf 9). The implementation phase resolves the value with Leaf 9.
- Provider-name pool ownership lives in this leaf; Leaf 3 (`arch-discover-page-schema`) consumes provider names from the sitemap. Cross-leaf coordination ask: Leaf 3 reads `provider_name` from `sitemap.json`, not from a provider pool.
- No existing-skill extensions: `arch-create-ia` is left untouched.

### Implementation phase contract

Per the Skill Creation Standard, the implementation phase MUST in order: compose the meta-create-skill handoff above; write the handoff JSON; spawn a Task subagent invoking meta-create-skill; verify the generated folder; direct-author the enrichment files (mix tables, slug/neighborhood/topic/provider pools, schema, process doc, URL rules, examples, harness); fill the quickref stub; run framework verification; coordinate the page-kind enum lock with Leaf 3, the Jaccard threshold with Leaf 9, and the provider-name handoff to Leaf 3 in the implementation log.

## Findings

1. **`arch-create-ia` is reusable in spirit but mismatched in shape.** Like the schema-discovery leaf, the existing skill's scope (LOCAL/NATIONAL/ECOMMERCE detection, markdown deliverables, real-business IA) does not align with satellite-network's needs (deterministic seed-driven JSON sitemap, three closed PBN site types, persona-aware naming). Bolting on a `satellite-network` mode pollutes a stable skill. The right move is a sibling skill that ships its own per-type tables and slug pools.
2. **Page kinds must match `arch-discover-page-schema` exactly.** The mapping table in Leaf 3 has 15 cells across three site types (6 + 5 + 4). This leaf's `page-mix-tables.json` must produce sitemaps that only emit those 15 page kinds. Cross-leaf coordination is mandatory in synthesis. The page-kind enum is:
   - `fake_business`: `home`, `service`, `service_city`, `about`, `contact`, `blog_post`
   - `review_or_comparison`: `home`, `topn_list`, `provider_review`, `comparison`, `about`
   - `info_or_blog`: `home`, `article`, `topic_hub`, `about`
3. **Page-mix bands must guarantee the ≥10-page floor.** Per the seed (line 259): "every site has at least 10 pages regardless of type." The bands per type must sum to ≥10 even at minimum draws. Recommended bands:
   - `fake_business`: 1 home + 3-6 service + 2-4 service_city + 1 about + 1 contact + 1-2 blog_post → range [9, 15]; floor enforcement via mandatory minimum draw of 1 blog_post if the band's minimum sums to <10
   - `review_or_comparison`: 1 home + 1 topn_list + 5-12 provider_review + 1-3 comparison + 1 about → range [9, 18]; floor enforcement via mandatory minimum draw of 5 provider_review (the seed's lower bound)
   - `info_or_blog`: 1 home + 6-12 article + 1-3 topic_hub + 1 about → range [9, 17]; floor enforcement via mandatory minimum draw of 7 articles if needed
4. **Persona-aware naming is the lever for cross-site Jaccard distinctness.** Two `fake_business` HVAC sites in Phoenix with the same niche/geo but different personas will both have a `home` and `about` and `contact` page (those slugs are universal). The differentiation comes from:
   - `service` slug pool varies by archetype (`high_tech`: precision-thermal-diagnostics; `family_owned`: whole-home-comfort-check)
   - `service_city` neighborhood selection varies by seed (different neighborhoods picked from the geography's pool)
   - `blog_post` slugs drawn from per-niche topic pool varies by seed
   So persona drives ~50% of the slug-set distinctness; seed-driven neighborhood/topic selection drives the other ~50%. Together they comfortably push Jaccard below threshold.
5. **Hub-and-spoke micro-IA inside review sites is the SEO-correct pattern.** A flat structure (home → 5 sibling provider_review pages) loses internal-link concentration. A hub-and-spoke (home → topn_list (hub) → 5 provider_review (spokes); home → comparison (hub) → spokes) concentrates link equity on the hub pages, which is where the dilutor and footer links to the client land. This matters because the entire blueprint's purpose is link equity flow. Recommend hub-and-spoke as the default; flag a `flat_review_ia: true` operator override for cases where flat structure is preferred.
6. **URL-slug Jaccard threshold must be inherited from `pbn-quality-audit`, not invented here.** Same as the persona generator's embedding threshold (Leaf 2 finding 7), the audit owns the threshold. This skill ships an acceptance fixture proving it can hit "below 0.4 Jaccard" or whatever the audit eventually commits to. Cross-leaf coordination required in synthesis between Leaves 4 and 9.
7. **Provider-name pool overlaps with reviewer-name pool from Leaf 3.** Leaf 3 (`arch-discover-page-schema`) needs reviewer names (Person.author for Review). This leaf needs provider names (LocalBusiness.name for Review.itemReviewed). They are different roles but both fictional. Two options: ship them as separate pools (cleaner; recommended) or share one pool (DRY but conflates two Person/Organization concepts). Recommend separate pools, both shipped under `arch-randomize-pbn-anatomy/` since this skill produces the sitemap that triggers per-provider pages, and the schema skill consumes the provider names from the sitemap.

## Decision Framing

The implementation-phase consultants must converge on:

1. **Reuse strategy**: sibling skill (recommended for low rollout risk) vs subroutine extension on `arch-create-ia` (would require carving a satellite-network sub-process inside its LOCAL/NATIONAL/ECOMMERCE branch tree).
2. **Skill name**: `arch-randomize-pbn-anatomy` (working name; descriptive but long) vs `arch-design-pbn-sitemap` vs `arch-randomize-pbn-sitemap`. Recommend `arch-randomize-pbn-anatomy` for verbatim-from-seed continuity.
3. **Page-mix-tables location**: co-located with the skill (recommended) vs under foundation schemas folder (couples site-type definitions to foundation).
4. **Slug-pool granularity**: per-niche per-page-kind per-archetype (recommended for cross-site distinctness) vs per-niche per-page-kind only (simpler but persona has less effect).
5. **Provider-pool ownership**: shipped under this skill (recommended; the sitemap is the producer) vs shipped under `arch-discover-page-schema` (the schema consumes provider names) vs shared pool somewhere shared.
6. **Hub-and-spoke vs flat for review sites**: hub-and-spoke (recommended) vs flat vs operator-flag-driven.
7. **URL-slug Jaccard threshold coordination**: inherited from `pbn-quality-audit` (recommended; declared as a `SERIES.md` cross-leaf dependency).

## Detailed Checklist

### A. Inventory and reuse

- [ ] Confirm `.claude/skills/arch-randomize-pbn-anatomy/` does not exist.
- [ ] Confirm sibling skill `arch-create-ia` is left untouched.
- [ ] Confirm the page-kind enum matches Leaf 3's mapping table exactly.
- [ ] Confirm the per-site filesystem template path (`.claude/workspaces/seo/blueprints/satellite-network/per-site-template/03-ia/`) is what foundation lands on.

### B. Skill scaffolding

- [ ] Create `.claude/skills/arch-randomize-pbn-anatomy/SKILL.md` with frontmatter mirroring `arch-create-ia` (but simpler; no detection branches): `name`, `description`, `version: 0.1.0`, `_schema_version: 0.1.0`, `model: opus`, `tools: Read, Write`, `output-type: artifact`, `workspace: architecture`, `context: fork`, `allowed-tools: [Read, Write]`, `disable-model-invocation: true`, `argument-hint: [handoff-json-path]`.
- [ ] Declare `inputs.required`: `site_type` (enum: `fake_business | review_or_comparison | info_or_blog`), `niche` (string), `geography` (object: `city`, `region`, `country`), `seed` (hex string), `persona_path` (path to `01-persona/persona.json`).
- [ ] Declare `inputs.optional`: `page_count_override` (integer, must satisfy ≥10-page floor), `flat_review_ia` (boolean), `neighborhood_override` (array).
- [ ] Declare `outputs`: `sitemap_path` ending in `03-ia/sitemap.json`.

### C. Page-mix tables

- [ ] Author `.claude/skills/arch-randomize-pbn-anatomy/page-mix-tables.json` with per-site-type bands matching seed lines 255-257:
  - `fake_business`: 1 home + 3-6 service + 2-4 service_city + 1 about + 1 contact + 1-2 blog_post
  - `review_or_comparison`: 1 home + 1 topn_list + 5-12 provider_review + 1-3 comparison + 1 about
  - `info_or_blog`: 1 home + 6-12 article + 1-3 topic_hub + 1 about
- [ ] Encode the ≥10-page floor as a post-allocation assertion: if total < 10, draw additional from a documented "filler" page kind per type (e.g., extra blog_post on fake_business).
- [ ] Encode parent-child rules per type:
  - `fake_business`: home is root; service is direct child of home; service_city is child of corresponding service (`/services/<service-slug>/<city-slug>/`); about/contact/blog_post are direct children of home.
  - `review_or_comparison` (hub-and-spoke): home is root; topn_list is hub; provider_review is child of topn_list; comparison pages are sibling hubs; about is direct child of home.
  - `info_or_blog`: home is root; article is direct child of home (or child of topic_hub if `topic_hub_assignments` populated); topic_hub is direct child of home; about is direct child of home.

### D. Slug pools

- [ ] Author `.claude/skills/arch-randomize-pbn-anatomy/slug-pools/<niche>/<page_kind>/<archetype_or_default>.json` with at least 50 entries per slug pool to support cross-site distinctness. Default archetype pools fall back when an archetype-specific pool is missing.
- [ ] Reserved slugs (do not appear in any pool): `home`, `index`, `admin`, `wp-admin`, `api`, `sitemap`, `robots`. Reserved list documented in `url-rules.md`.
- [ ] Slug format invariants: lowercase ASCII; hyphens between words; no trailing slash; max 50 chars excluding parent path; no stop words by default (`a`, `an`, `the`, `of`, `for`, `in`, `on`).
- [ ] Document the slug-pool provenance: pools are seeded with realistic phrasing per niche, validated against the persona's voice instructions during slug selection.

### E. Neighborhood pools

- [ ] Author `.claude/skills/arch-randomize-pbn-anatomy/neighborhoods/<geo>.json` with at least 20 neighborhoods per supported geography (e.g., `phoenix-az.json` lists 20+ Phoenix neighborhoods).
- [ ] Document the no-real-business-validation invariant: pools list neighborhood names only; no cross-check against real businesses operating in those neighborhoods.
- [ ] Seeded selection: for `service_city` page generation, draw `count` neighborhoods from the pool using the seed; refuse if pool size < count.

### F. Topic pools

- [ ] Author `.claude/skills/arch-randomize-pbn-anatomy/topic-pools/<niche>.json` with at least 50 article/blog-post topics per niche.
- [ ] Topics phrased as title-case display names (e.g., "Common Furnace Problems In Cold Snaps") with corresponding slug derivation.
- [ ] Persona-aware filtering: each topic optionally tags one or more compatible archetypes; the seeded selection prefers topics tagged with `persona.brand_archetype`.

### G. Provider-name pools

- [ ] Author `.claude/skills/arch-randomize-pbn-anatomy/provider-pools/<geo>.json` with at least 100 fictional provider business names per supported geography (e.g., for HVAC in phoenix-az: "Sunline Mechanical", "Desert Air Pros", "Arroyo Climate Control" ...).
- [ ] Document the no-real-business-validation invariant.
- [ ] Provider names per `provider_review` page are seeded picks; uniqueness within site enforced.

### H. `03-ia/sitemap.json` shape

- [ ] Author `sitemap.schema.json` (draft 2020-12, `additionalProperties: false`) with:
  - `_schema_version`: const `"0.1.0"`
  - `site_id`: string
  - `site_type`: enum
  - `niche`: string
  - `geography`: object
  - `seed`: string
  - `pages`: array of `{slug, page_kind, parent_slug | null, display_title, depth}` — depth is derived from parent chain.
- [ ] Ship reference example `03-ia/sitemap.example.json` per site type that validates.

### I. Determinism and acceptance

- [ ] Document determinism: `sitemap = f(site_type, niche, geography, seed, persona, overrides)`. Same inputs → byte-identical output.
- [ ] Implement seeded selection via `sha256(persona.id|niche|geography|seed)` PRNG matching the convention used in Leaves 2 and 3.
- [ ] Acceptance harness under `arch-randomize-pbn-anatomy/test/`: 10 invocations on `(niche=hvac, geo=phoenix-az, site_type=fake_business)` with seeds `0x01..0x0a` and rotating personas; verify ≥10 pages each, verify pairwise URL-slug-set Jaccard similarity below the threshold inherited from `pbn-quality-audit`.
- [ ] Threshold coordination: declare in `SERIES.md` that Leaf 4 inherits its Jaccard threshold from Leaf 9.

### J. Documentation

- [ ] Write `process.md` documenting input → page-count selection → page-kind allocation → slug-pool draws → parent-child wiring → schema validation → write artifact.
- [ ] Write `url-rules.md` documenting slug format invariants, reserved slugs, depth caps (max 3 from root), and the trailing-slash convention.
- [ ] Document downstream consumers: `arch-discover-page-schema` (page kinds), `authority-link-weaver` (per-page targets for dilutors), `image-folder-bootstrap` (per-slug folders), `content-weaver` (per-slug Markdown).
- [ ] Document failure modes: page-mix table missing for site_type, slug-pool empty for `(niche, page_kind, archetype)`, neighborhood pool too small for `service_city` count, provider pool too small for `provider_review` count. Each emits a structured error the orchestrator can interpret.

### K. Decision gates

- [ ] Resolve reuse-strategy decision (sibling skill vs subroutine extension) in synthesis.
- [ ] Resolve skill-name decision in synthesis.
- [ ] Resolve page-mix-tables location decision in synthesis.
- [ ] Resolve slug-pool granularity decision in synthesis.
- [ ] Resolve provider-pool ownership decision in synthesis.
- [ ] Resolve hub-and-spoke vs flat for review sites in synthesis.
- [ ] Resolve URL-slug Jaccard threshold coordination decision in synthesis.

## Acceptance Criteria

- A new skill exists at `.claude/skills/arch-randomize-pbn-anatomy/` (or the synthesized name) with SKILL.md, page-mix tables, slug pools, neighborhoods, topics, provider pools, sitemap schema, process kit, URL rules, and reference examples.
- For each of the three site types, invoking the skill against the reference inputs produces a `03-ia/sitemap.json` that validates against `sitemap.schema.json` and has ≥10 pages.
- Determinism: invoking the skill twice with identical inputs produces byte-identical output.
- Acceptance harness: 10 invocations on `(niche=hvac, geo=phoenix-az, site_type=fake_business)` with seeds `0x01..0x0a` and rotating personas → all 10 sites have ≥10 pages, pairwise URL-slug-set Jaccard similarity below the threshold inherited from `pbn-quality-audit`.
- Page-kind enum matches Leaf 3's exactly (cross-leaf invariant verified).
- Hub-and-spoke parent-child wiring on `review_or_comparison` sites (unless `flat_review_ia: true` override).
- Existing `arch-create-ia` skill is untouched.

## Done Means

- All deliverables exist on disk under `.claude/skills/arch-randomize-pbn-anatomy/`.
- The reference examples pass validation locally.
- The skill is referenced by name in the satellite-network blueprint manifest's `per-site-loop` phase.
- Both planning consultants and both implementation consultants have substantive independent positions and substantive rebuttal addendums.

## Addendum Log

- (none yet — initial planning brief)
