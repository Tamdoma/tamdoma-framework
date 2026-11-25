---
name: prep/extract-unit-specs
parent_skill: write-content
version: "1.1.0"
description: |
  Parses IA deliverable and business data to generate deterministic unit spec YAMLs.
  Produces one spec per page for parallel unit execution.
inputs:
  required:
    - key: ia_path
      type: path
      description: "Path to IA deliverable"
    - key: spec_output_path
      type: path
      description: "Where to write unit specs (typically /.spec/workspaces/[workspace]/context/writing/[project]/unit-specs/)"
    - key: output_path
      type: path
      description: "Where pages will be written"
    - key: meta_mapping_path
      type: path
      description: "Path to meta-mapping.md (SEO metadata for all pages)"
    - key: wireframes_path
      type: path
      description: "Wireframes directory, read per route through read-wireframes.ts and carry-wireframe-briefs.ts"
    - key: page_plan_path
      type: path
      description: "IA page plan (page-plan.yaml); its parent locks become lock links in Step 5c"
  optional:
    - key: business_data_path
      type: path
      description: "Path to business info files; mandatory for the in-scope content types (homepage, about, service-page, location-page, solution-page, industry-page, case-study-page, resource-page) and legal-page"
    - key: brand_voice_path
      type: path
      description: "Path to brand voice file (e.g., /.spec/shared/business/brand/voice.md)"
    - key: content_research_path
      type: path
      description: "Path to _content-research.yaml (consensus topics, recommended structure per page type)"
    - key: word_count_targets
      type: path
      description: "Path to pre-computed targets file from competitor analysis"
    - key: entity_vectors
      type: array
      description: "Pre-extracted geographical/topical vectors"
    - key: rewrite_unit_ids
      type: array
      description: "Unit ids to re-spec in rewrite mode, together with add_unit_ids; every other spec, the link map and the batch candidate stay untouched"
    - key: add_unit_ids
      type: array
      description: "New unit ids to spec in rewrite mode before init-manifest reconciles the inventory"
    - key: retire_unit_ids
      type: array
      description: "Unit ids init-manifest will retire; selects rewrite mode without re-speccing those units"
outputs:
  - key: unit_spec_files
    type: path
    description: "Unit spec files at [spec_output_path]/[unit_id].yaml"
  - key: internal_links_map
    type: path
    description: "Internal links map at [spec_output_path]/internal-links.yaml"
  - key: batch_assignments
    type: path
    description: "Staged candidate at [spec_output_path]/_batch-assignments.candidate.yaml, published as _batch-assignments.yaml by prep/init-manifest after fit"
---

# Extract Unit Specs

## Purpose

Transforms IA deliverable and business data into deterministic YAML unit spec files. Each spec defines one page's requirements so unit writers don't re-interpret upstream artifacts.

## When to Use

- Prep phase of content writing execution
- Before spawning parallel page writer Tasks
- After IA is complete and approved

## Input

**Required:**
- `ia_path`: Path to IA deliverable
- `spec_output_path`: Where to write unit specs (typically `/.spec/workspaces/[workspace]/context/writing/[project]/unit-specs/`)
- `output_path`: Where pages will be written
- `meta_mapping_path`: Path to meta-mapping.md (SEO metadata for all pages)
- `wireframes_path`: Wireframes directory, read per route through `read-wireframes.ts` and `carry-wireframe-briefs.ts`
- `page_plan_path`: IA page plan (`page-plan.yaml`); its parent locks become lock links in Step 5c

**Optional:**
- `business_data_path`: Path to business info files; mandatory for the in-scope content types (homepage, about, service-page, location-page, solution-page, industry-page, case-study-page, resource-page) and legal-page
- `brand_voice_path`: Path to brand voice file (e.g., `/.spec/shared/business/brand/voice.md`)
- `content_research_path`: Path to `_content-research.yaml` (consensus topics, recommended structure per page type)
- `word_count_targets`: Pre-computed targets from competitor analysis
- `entity_vectors`: Pre-extracted geographical/topical vectors
- `rewrite_unit_ids`: Unit ids to re-spec in rewrite mode (see Rewrite Mode)
- `add_unit_ids`: New unit ids to spec in rewrite mode (see Rewrite Mode)
- `retire_unit_ids`: Unit ids to retire through init-manifest (see Rewrite Mode)

## Token Efficiency Principle

**This subroutine reads large shared files ONCE so unit agents don't have to.**

| File | Size | Extract For Each Unit |
|------|------|----------------------|
| meta-mapping.md | ~42KB | SEO title, description, keywords (one row) |
| IA deliverable | ~11KB | Route, sections, internal links (one page) |
| _content-research.yaml | ~10KB | Consensus topics, recommended structure per page type |
| Business data | ~7KB | Name, type, USPs |
| Team overview | ~3KB | Approved people, credentials, affiliations |

**Result:** Unit spec ~2-3KB contains everything. Units never read the large files.

## Process

### Rewrite Mode

When the handoff carries `rewrite_unit_ids`, `add_unit_ids` or `retire_unit_ids`, use Rewrite Mode. The selected spec ids are the deduplicated union of `rewrite_unit_ids` and `add_unit_ids`, treating an absent list as empty. A retire-only change selects no specs: return without running Steps 0-8 or writing any files, and pass the existing published `_batch-assignments.yaml` to init-manifest.

1. Before any write, every selected id must name an IA page that Steps 1 and 4 map to that `unit_id`. Otherwise `HALT: REWRITE_UNIT_UNKNOWN` naming the ids, and write nothing. An id the IA maps but with no existing `[spec_output_path]/[unit_id].yaml` is an add: its spec is written new.
2. Steps 0-3, 5, 5b, 5c and 5d run for the selected units only. Steps 5c and 5d get the selected unit ids. Specs of other units are not written.
3. Step 6 (`internal-links.yaml`) and Step 8 (batch candidate, including the 8.4 batch fields) are skipped. Each re-specced unit keeps the `batch:` block from its existing spec verbatim. A spec written for an add carries no `batch:` block; `batch-lane.ts reconcile` writes it.
4. Each re-specced unit gets the new `prep_run`. Untouched specs keep their earlier `prep_run`.

### Step 0: Resolve Voice Sources (BLOCKING)

Run this first, before any spec, link map or batch candidate is written.

1. Build the ordered `voice_sources` list:
   - `<business_data_path>/brand/approved-copy.md` when it exists.
   - Then the voice file when it exists: `brand_voice_path` when the handoff gives one, else `<business_data_path>/brand/voice.md`.
2. If `voice_sources` is empty and the handoff has no `inputs.neutral_draft_approval`: `HALT: MISSING_VOICE_SOURCE`. Write nothing.
3. If `voice_sources` is empty and the handoff carries `inputs.neutral_draft_approval`, continue with `sources: []` and record the approval string in the execution log.
4. Every spec gets the same `inputs.voice` block:

```yaml
inputs:
  voice:
    sources: ["<voice_sources, in order>"]
    neutral_draft_approval: "<inputs.neutral_draft_approval>"   # null when the handoff has none
```

The files themselves are the voice. Writers read them whole through the manifest's `source_paths`. Prep never digests them into tone, theme, phrase or vocabulary fields.

### Step 0b: Resolve Customer Words (BLOCKING)

Run this right after Step 0, before any spec, link map or batch candidate is written.

1. Run `bun "$(git rev-parse --show-toplevel)/.claude/skills/write-research-voc/scripts/check-voc-research.ts" <business_data_path>/voc/research.md`.
2. stdout `usable`: every spec gets `inputs.voc.research_path: "<business_data_path>/voc/research.md"`, in the same path form as the `voice.sources` entries, and `inputs.voc.no_customer_words_approval: null`.
3. stdout `empty`, or exit 1 with `FILE_MISSING`: if the handoff has no `inputs.no_customer_words_approval`, `HALT: NO_CUSTOMER_WORDS`. Write nothing. If it has one, continue with `inputs.voc.research_path: null` and `inputs.voc.no_customer_words_approval: "<inputs.no_customer_words_approval>"`, and record the approval string in the execution log. An empty research file is never customer words.
4. Any other exit 1 means the file is invalid: HALT with the script's error text. Write nothing.

```yaml
inputs:
  voc:
    research_path: "<business_data_path>/voc/research.md"   # null only with an approval
    no_customer_words_approval: null                        # "<inputs.no_customer_words_approval>" when research_path is null
```

Writers read the research file whole through the manifest's `source_paths`, after the voice sources. Prep never summarises it into spec fields.

### Step 1: Read IA Deliverable

Read IA from `ia_path` and extract:
- Page inventory (all pages to write)
- Page identification: each page's IA `TYPE` column value plus its URL or slug (Step 4 maps on both)
- Route paths
- Section requirements per page
- Internal linking map

Writer artifact `page_type` values are service, location, core, legal, solution, industry, resource, product, category, buying-guide, and comparison (see `kit/contracts.md`). These are distinct from the IA `TYPE` used to identify pages.

### Step 2: Read Business Data

From `business_data_path`, extract (scope-dependent):

**All scopes:**
- Business/brand name
- USPs (unique selling points)

Before placing a USP into any renderable unit-spec field, restate it as an evidence-faithful customer-visible benefit, and do not invent a benefit that the source evidence does not support.

**Local scope (PLB/SAB):**
- Business type (PLB/SAB)
- Service list with descriptions
- Location list with details

**National scope (B2B/B2C/D2C):**
- Business type (B2B/B2C/B2B2C/D2C)
- Solution list with features and use cases
- Industry verticals served
- Case studies / customer references

**Ecommerce scope (D2C/marketplace/B2B Commerce):**
- Store model (B2C/DTC/Marketplace/B2B Commerce)
- Product catalog structure (departments, categories)
- Sample product data (names, categories, features, specifications, pricing)
- Product record per `product-page` unit: `<business_data_path>/products/sample-products/<unit_id>.md`, source of the `purchase_facts` block and `product_record_path` (Step 2.9)

Also read `team/overview.md` under `business_data_path` and emit `inputs.team` as a top-level unit-spec block parallel to `inputs.business`. Extract only approved person names, aliases, credentials, affiliations, roles, and short source notes. If `team/overview.md` is absent for an in-scope content type, HALT with `MISSING_BUSINESS_DATA: team`.

**Office phones (all scopes):** when `<business_data_path>/facts/gbp-profiles.yaml` exists, read its `offices[]` and write `inputs.offices` on every `custom-page` and `core-contact` unit. Each office whose `phone` is non-blank gets one `{label, phone}` entry, with `phone` copied verbatim. `label` is the `# ` title line of `<business_data_path>/locations/<name>/info.md`, verbatim without the `# ` (for example `Buffalo Office`), where `<name>` is the office's gbp-profiles `name`. Omit `label` when that file or its title line is absent. Never write the `name` slug as a label. When no office has a phone, write `offices: []`. When gbp-profiles.yaml is absent, omit `inputs.offices`, never `null`.

### Step 2.5: Read Meta-Mapping (SEO Data)

Read `meta_mapping_path` once and build a lookup table.

From meta-mapping.md, extract for each route:
- SEO title
- Meta description
- Primary keyword
- Secondary keywords

```python
# Conceptual: Build lookup from meta-mapping
seo_lookup = {}
for row in meta_mapping:
    seo_lookup[row.route] = {
        "title": row.seo_title,
        "description": row.meta_description,
        "keywords": [row.primary_kw] + row.secondary_kws
    }
```

The H1 is not copied here. Step 5c writes `inputs.seo.h1` from the route's meta-mapping row.

### Step 2.6: Read Wireframe Section Definitions (Single Source)

Wireframes are the single authority for each route's section ids and order, for every unit type, homepage and custom pages included. If `wireframes_path` is absent, **HALT** with `MISSING_INPUT: wireframes_path`.

Prep never parses wireframe files. Step 5c writes the section list and briefs into each spec. Where an earlier step needs a route's section ids or section briefs (Step 2.6c framing, Step 5b area-using units), read the joined route view:

```bash
bun .claude/skills/_shared/scripts/read-wireframes.ts --wireframes <wireframes_path> --route <route>
```

It prints JSON with `sections` (ordered ids), `stem_brief`, `page_brief` and `locks`. Exit 1 (`ROUTE_STEM_MISSING`, `ROUTE_STEM_AMBIGUOUS`, a layout refusal): HALT with its message.

Also read `content_research_path` if provided — content research informs topic depth and coverage within sections, NOT section naming:

```python
content_research_by_type = {
    "service-page": {"consensus_topics": [...], "recommended_depth": "..."},
    # ... etc
}
```

### Step 2.6b: Refuse Canonical Entity Enumeration

Before writing unit specs, derive canonical entity sets from the IA at `ia_path`. Use the IA memberships produced by `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md` as the city-county, service-area, and service-category authorities. Do not read `_navigation-spec.json` here: composition maps are produced later, after content-writing prep.

Scan only structured `inputs.*` fields that would duplicate those canonical entity sets. HALT with `CANONICAL_SOURCE_VIOLATION` when a unit spec would include fields such as `citiesInCountyWithOfficeCleaning: []`, `cities_in_county: []`, `servicesInCategory: []`, or equivalent structured arrays/objects whose field name and shape duplicate IA-owned entities.

Allowed writer-owned fields remain unflagged: `seo.*`, `voice.sources`, `voice.neutral_draft_approval`, `voc.research_path`, `voc.no_customer_words_approval`, `internal_links[]`, `area_facts[]` (including `area_facts[].place`), `offices[]` (including `offices[].label` and `offices[].phone`), `reviews[]`, `sibling_place`, `target_word_count`, `usps`, `location_details.*`, primary service/location labels, and editorial framing. Free-text content is never scanned.

Failure message must include the offending field name, the IA entity-set source, and `.claude/docs/canonical-data-sources.md`.

### Step 2.6c: Emit Canonical Local-Business Framing

Apply the Local-Business Coverage Contract per section. When `business.type` is `PLB` or `SAB` and the IA carries at least one page with pageType `SERVICE`, emit `client-gallery` framing on affected unit specs. When the project industry is additionally `plumbing`, `hvac`, `electrical`, or `roofing`, also emit `service-area-grid` framing on those specs. This is the writer-prep projection of the same local scope consumed later by component gap analysis as `business_scope`.

For `client-gallery`, emit framing in the conventional content-section form using `client-gallery` as the section ID:

```yaml
sections:
  client-gallery:
    headline: "[page-type variant]"
    subhead: "[page-type variant]"
    cta:
      label: "[optional label]"
      href: "[optional href]"
```

For `service-area-grid`, emit framing in the conventional content-section form using `service-area-grid` as the section ID:

```yaml
sections:
  service-area-grid:
    headline: "[page-type variant]"
    subhead: "[page-type variant]"
    cta:
      label: "[optional label]"
      href: "[optional href]"
```

The copy variants keyed by page type:

```yaml
service-area-grid:
  homepage:
    headline: "Serving customers across the region"
    subhead: "Our team works in towns and cities across the region every week."
    cta:
      label: "Request service"
      href: "/contact"
  service-detail:
    headline: "[Service] help across nearby counties"
    subhead: "We bring [service] to homes and businesses in each city and county we serve."
  industry-detail:
    headline: "Coverage for [industry] properties nearby"
    subhead: "We serve [industry] properties in cities across each county we cover."
  geo-page:
    headline: "More places we serve around [location]"
    subhead: "Our team also brings the same service to the towns around [location]."
```

Do not include city, county, service-area, or service-category enumerations in either block. Those entities remain IA-owned canonical data sources; this step emits editorial framing only.

### Step 2.6d: Require Render-Ready Display Labels

Before writing unit specs, verify that every unit whose `unit_type` emits a render-eligible heading or label naming a primary entity receives a render-ready editorial display label from IA or the relevant product/customer source. This applies to `service-page`, `location-page`, `solution-page`, `industry-page`, `product-page`, `category-page`, `core-pricing`, `buying-guide`, `comparison-page`, `case-study-page`, and `custom-page`.

HALT with `RENDER_READY_SOURCE_VIOLATION` when the source for a primary-entity display field is missing, slug-only, a route segment, or a unit identifier. The failure message must include the offending `unit_id`, the missing display field name, the IA source path or section that should supply it, and `.claude/skills/arch-create-ia/SKILL.md` as the upstream contract location for IA-side correction.

Prep does not normalize, does not title-case, and does not strip route particles. The halt is the contract; fix the upstream IA or product/customer source so it supplies a render-ready editorial display label.

### Step 2.8: Read Legal Sources

For each IA page mapped to `legal-page` (Step 4), read `<business_data_path>/legal/<unit_id>.md`:

- File absent → omit both `inputs.legal_source` and `inputs.legal_source_path`; the unit proceeds as standard content. This is a normal zero-hit, not a Step 6.5 data gap.
- File exists but whitespace-only → write the spec with `status: failed`, `reason: LEGAL_SOURCE_EMPTY`, and both fields omitted. The failed unit stays in `_batch-assignments.candidate.yaml` and the manifest so it is visibly logged, not silently dropped.
- File present with content → emit both fields:
  - `inputs.legal_source`: file text byte-identical via a YAML literal block scalar. Choose the chomping indicator to preserve the file's trailing newline: `|` when the file ends in exactly one trailing newline, `|-` when it ends with none, `|+` when it ends in multiple trailing newlines. Emit with every source line indented to block indent, relative indentation preserved; never rewrap, reformat, or trim.
  - `inputs.legal_source_path`: repo-rooted `<business_data_path>/legal/<unit_id>.md` (leading slash as handed off).

For each `legal-page` unit, also read `<business_data_path>/legal/privacy-context.yaml` (one record shared by all legal pages in the batch, distinct from the per-unit legal text above):

- File absent → omit `inputs.privacy_context`; same zero-hit convention as `legal_source`, not a Step 6.5 data gap.
- File whitespace-only, unparseable as YAML, or missing any of `governing_law`, `consent_scope.regions`, `territories.operating`, or `territories.targeted` → log a warning naming the missing keys and omit `inputs.privacy_context`. An invalid record is never emitted; the unit falls back to business address/state for jurisdiction.
- File valid → emit `inputs.privacy_context` as a nested block carrying the record fields verbatim. `legal_jurisdiction` is optional: include it when present and omit only that key when absent:

  ```yaml
  inputs:
    privacy_context:
      governing_law: "..."
      legal_jurisdiction: "..."
      consent_scope:
        regions: [us, eu, ...]
      territories:
        operating: [...]
        targeted: [...]
  ```

### Step 3: Generate Unit Specs

For each page in inventory, generate a **complete** spec using lookups from Steps 0-2.8:

Set top-level `prep_run` on every generated unit spec, in every mode, to the prep handoff's `id`.

Set top-level `content_origin` on every generated unit spec:

- `authored` for generated writer units produced from IA, SEO, business, brand, product, customer, or research inputs.
- `preserved` only when prep has an explicit framework-owned preserved-unit source and the page body is carried forward rather than newly written.

Legacy specs without `content_origin` are accepted by validators as `unknown` and use directory fallback. Do not derive this field from app-local `content_mode` unless a framework-owned prep source explicitly maps that unit to preserved content.

```yaml
unit_id: "[slug]"
unit_type: "service-page"     # or location-page, core-homepage, etc.
content_origin: authored       # authored or preserved
prep_run: "[prep handoff id]"
output_relpath: "service-pages/[slug].md"
route: "/[slug]"

inputs:
  # SEO metadata (from meta-mapping.md lookup)
  seo:
    title: "[SEO title from meta-mapping]"
    description: "[Meta description from meta-mapping]"
    keywords: ["[primary keyword]", "[kw1]", "[kw2]"]
    h1: "[meta-mapping H1]"      # Step 5c

  # Business context (from business data)
  business:
    name: "[Business Name]"
    type: "PLB"                  # or SAB
    # Customer-visible benefits restated from source USPs.
    usps:
      - "[USP 1]"
      - "[USP 2]"

  team:
    people:
      - display_name: "[Approved Name]"
        aliases: ["[Approved Alias]"]
        credentials: ["[Credential]"]
        affiliations: ["[Affiliation]"]
        role: "[Role]"

  # Voice sources (from Step 0)
  voice:
    sources: ["[approved-copy.md path]", "[voice file path]"]
    neutral_draft_approval: null

  # Customer words (from Step 0b)
  voc:
    research_path: "[voc/research.md path]"
    no_customer_words_approval: null

  # Page structure (Step 5c, from the route's wireframe stem list)
  sections:
    - "hero"
    - "service-intro"
    - "process-steps"
    - "benefits"
    - "faq"

  # Page brief (Step 5c, from the wireframe stem and page briefs)
  page_brief:
    stem: "service"
    blocks: ["[block]"]
    prohibited_topics: [{topic: "[topic]", reason: "[punished|not_offered|operator]", source: "[ref]"}]
    prohibited_sections: [{section_id: "[id]", reason: operator, source: "[ref]"}]

  # Content research context (from _content-research.yaml, null if not provided)
  content_research:
    consensus_topics: ["[topic1]", "[topic2]"]   # Recommended topics for this page type
    recommended_structure: "[structure notes]"     # Structural guidance from research

  # Internal linking (from IA). Step 5c adds href to a parent lock link: "/[parent]#[section_id]" for a kept lock, "/[parent]" for a dropped one.
  internal_links:
    - to_route: "/locations/[slug]"
      href: "/locations/[slug]#[section_id]"   # optional
      anchor_text: "[suggested text]"
    - to_route: "/[related]"
      anchor_text: "[suggested text]"

  # Page-specific (from IA)
  # Depth field convention: null means no source data is available; [] / empty collection / blank string means a source was consulted and returned no depth material.
  # Render-ready display label - source from IA editorial display label, NOT the route slug or unit identifier.
  # Writers interpolate this verbatim into H1/H2/anchor labels. No title-casing a slug, no derivation from route or unit_id.
  primary_service: "[render-ready display label]"     # null for non-service pages
  primary_location: "[render-ready display label]"
  target_word_count: null        # Step 5c

  # Location details (for location pages only)
  location_details:
    address: "[full address]"
    phone: "[phone]"
    hours: "[hours]"
    services: ["[s1]", "[s2]"]

  # Area facts (from Step 5b). Present only on area-using units.
  area_facts:
    - origin: research           # an entry copied whole from facts/local.md
      id: "[place-slug]-[nn]"
      place: "[scope place]"
      type: "[history|landmark|neighbourhood|community|geography|market]"
      statement: "[the fact in one plain sentence]"
      excerpt: "[verbatim text from the url]"
      context: "[which page and section]"
      url: "[https url]"
      retrieved: "[YYYY-MM-DD]"
      subject: "[what the fact is about]"
      qualifications:
        place: "[the exact area the fact holds for]"
        time: "[when the fact holds, or current]"
    - origin: folder             # no entry left for this place: the owner's own text
      place: "[scope place]"
      text: "[scope.places folder_text, verbatim]"
      source_path: "[folder file the place came from]"

  # Page reviews (Step 5d), [] when none are assigned
  reviews:
    - reviewer: "[reviewer]"
      stars: 5
      quote: "[quote, verbatim]"
      source: "[source]"

# Section briefs (Step 5c), one per inputs.sections id. Step 2.6c framing keys stay beside brief.
sections:
  service-intro:
    brief:
      required_topics: [{topic: "[topic]", source: {kind: "[consensus|rare|lock|client_fact|default|operator]", ref: "[ref]"}}]
      heading_directive: "[optional]"
      resolution_brief: "[what the section must resolve]"
      word_ceiling: [number|null]

source:
  path: "[ia_path]"
  section: "[section reference in IA]"
  notes: null

status: pending
reason: null                     # Failure reason if status=failed
```

#### National Scope Spec Template

For national pages (solution, industry, resource, case-study, pricing), use `inputs.business.*`:

```yaml
unit_id: "[slug]"
unit_type: "solution-page"     # or industry-page, resource-page, case-study-page, core-pricing
content_origin: authored       # authored or preserved
prep_run: "[prep handoff id]"
output_relpath: "solution-pages/[slug].md"
route: "/solutions/[slug]"

inputs:
  # SEO metadata (from meta-mapping.md lookup)
  seo:
    title: "[SEO title from meta-mapping]"
    description: "[Meta description from meta-mapping]"
    keywords: ["[primary keyword]", "[kw1]", "[kw2]"]
    h1: "[meta-mapping H1]"      # Step 5c

  # Business context (from business data)
  business:
    name: "[Brand Name]"
    # Customer-visible benefits restated from source USPs.
    usps:
      - "[USP 1]"
      - "[USP 2]"

  team:
    people:
      - display_name: "[Approved Name]"
        aliases: ["[Approved Alias]"]
        credentials: ["[Credential]"]
        affiliations: ["[Affiliation]"]
        role: "[Role]"

  # Voice sources (from Step 0, same shape as the local spec)
  voice:
    sources: ["[approved-copy.md path]", "[voice file path]"]
    neutral_draft_approval: null

  # Customer words (from Step 0b)
  voc:
    research_path: "[voc/research.md path]"
    no_customer_words_approval: null

  # Page structure and page brief (Step 5c, same shape as the local spec)
  sections:
    - "hero"
    - "solution-overview"
    - "features"
  page_brief: {stem: "solution", blocks: [], prohibited_topics: [], prohibited_sections: []}

  # Internal linking (from IA)
  internal_links:
    - to_route: "/industries/[slug]"
      href: "/industries/[slug]#[section_id]"   # optional, Step 5c lock link
      anchor_text: "[suggested text]"

  # Page-specific (varies by unit_type)
  # Depth field convention: null means no source data is available; [] / empty collection / blank string means a source was consulted and returned no depth material.

  # --- Solution page fields ---
  # Render-ready display label - source from IA editorial display label, NOT the route slug or unit identifier.
  # Writers interpolate this verbatim into H1/H2/anchor labels. No title-casing a slug, no derivation from route or unit_id.
  solution_name: "[render-ready display label]"
  solution_category: "[value]"
  features: ["[f1]"]
  use_cases: ["[u1]"]
  integrations: ["[i1]"]              # Optional

  # --- Industry page fields ---
  # Render-ready display label - source from IA editorial display label, NOT the route slug or unit identifier.
  # Writers interpolate this verbatim into H1/H2/anchor labels. No title-casing a slug, no derivation from route or unit_id.
  industry_name: "[render-ready display label]"
  industry_challenges: ["[c1]"]
  solution_fit: "[value]"
  case_study_ref:
    customer: "[name]"
    result: "[headline result]"
    metric: "[key metric]"

  # --- Case study page fields ---
  # Render-ready display label - source from IA editorial display label, NOT the route slug or unit identifier.
  # Writers interpolate this verbatim into H1/H2/anchor labels. No title-casing a slug, no derivation from route or unit_id.
  customer_name: "[render-ready display label]"
  customer_industry: "[render-ready display label]"
  customer_description: "[value]"
  challenge: "[value]"
  solution: "[value]"
  results:
    - metric: "[name]"
      value: "[result]"

  # --- Resource page fields ---
  # Render-ready display label - source from IA editorial display label, NOT the route slug or unit identifier.
  # Writers interpolate this verbatim into H1/H2/anchor labels. No title-casing a slug, no derivation from route or unit_id.
  resource_topic: "[render-ready display label]"

  # --- Pricing page fields ---
  value_proposition: "[value]"
  pricing_tiers:
    - name: "[tier]"
      price: "[value]"
      features: ["[f1]"]
  feature_matrix: {}
  faq_items:
    - question: "[q]"
      answer: "[a]"

  target_word_count: null        # Step 5c

# Section briefs (Step 5c), same shape as the local spec
sections:
  "[section_id]":
    brief: {required_topics: [], resolution_brief: "[...]", word_ceiling: null}

source:
  path: "[ia_path]"
  section: "[section reference in IA]"
  notes: null

status: pending
reason: null
```

#### Ecommerce Scope Spec Template

For ecommerce pages (product, category, buying-guide, comparison, commerce-functional), use `inputs.business.*`:

```yaml
unit_id: "[slug]"
unit_type: "product-page"      # or category-page, buying-guide, comparison-page, commerce-functional
content_origin: authored       # authored or preserved
prep_run: "[prep handoff id]"
output_relpath: "product-pages/[slug].md"
route: "/products/[slug]"

inputs:
  # SEO metadata (from meta-mapping.md lookup)
  seo:
    title: "[SEO title from meta-mapping]"
    description: "[Meta description from meta-mapping]"
    keywords: ["[primary keyword]", "[kw1]", "[kw2]"]
    h1: "[meta-mapping H1]"      # Step 5c

  # Business context (from business data)
  business:
    name: "[Store/Brand Name]"

  # Voice sources (from Step 0, same shape as the local spec)
  voice:
    sources: ["[approved-copy.md path]", "[voice file path]"]
    neutral_draft_approval: null

  # Customer words (from Step 0b)
  voc:
    research_path: "[voc/research.md path]"
    no_customer_words_approval: null

  # Page structure and page brief (Step 5c, same shape as the local spec)
  sections:
    - "product-title"
    - "product-description"
    - "specifications"
  page_brief: {stem: "product", blocks: [], prohibited_topics: [], prohibited_sections: []}

  # Internal linking (from IA)
  internal_links:
    - to_route: "/categories/[slug]"
      href: "/categories/[slug]#[section_id]"   # optional, Step 5c lock link
      anchor_text: "[suggested text]"

  # Purchase facts: copied verbatim from the product record; never a depth field
  # product-page units only; a failed spec omits both keys (Step 2.9)
  purchase_facts:
    sale_quantity: { state: known|not_applicable, value|reason, source? }
    storage_handling: { state: known|not_applicable, value|reason, source? }
    bundle_fulfilment: { state: known|not_applicable, value|reason, source? }
  product_record_path: "/.spec/shared/business/products/sample-products/[slug].md"

  # Page-specific (varies by unit_type)
  # Depth field convention: null means no source data is available; [] / empty collection / blank string means a source was consulted and returned no depth material.

  # --- Product page fields ---
  # Render-ready display label - source from IA editorial display label, NOT the route slug or unit identifier.
  # Writers interpolate this verbatim into H1/H2/anchor labels. No title-casing a slug, no derivation from route or unit_id.
  product_name: "[render-ready display label]"
  product_category: "[render-ready display label]"
  product_description_brief: "[value]"
  product_features: ["[f1]"]
  product_specifications: {}
  product_price: "[value]"

  # --- Category page fields ---
  # Render-ready display label - source from IA editorial display label, NOT the route slug or unit identifier.
  # Writers interpolate this verbatim into H1/H2/anchor labels. No title-casing a slug, no derivation from route or unit_id.
  category_name: "[render-ready display label]"
  category_hierarchy: ["[root]", "[parent]", "[current]"]
  category_description_points: ["[p1]"]

  # --- Buying guide fields ---
  # Render-ready display label - source from IA editorial display label, NOT the route slug or unit identifier.
  # Writers interpolate this verbatim into H1/H2/anchor labels. No title-casing a slug, no derivation from route or unit_id.
  guide_topic: "[render-ready display label]"
  target_audience: "[value]"
  comparison_criteria: ["[c1]"]
  top_picks:
    - name: "[product]"
      route: "/products/[slug]"
      strengths: ["[s1]"]
      weaknesses: ["[w1]"]
  verdict: "[value]"

  # --- Comparison page fields ---
  # Render-ready display label - source from IA editorial display label, NOT the route slug or unit identifier.
  # Writers interpolate this verbatim into H1/H2/anchor labels. No title-casing a slug, no derivation from route or unit_id.
  comparison_category: "[render-ready display label]"
  products:
    - name: "[product]"
      route: "/products/[slug]"
      key_features: ["[f1]"]
      specifications: {}
      price: "[value]"
      pros: ["[p1]"]
      cons: ["[c1]"]
      best_for: "[use case]"
  comparison_criteria: ["[c1]"]
  quick_verdict: "[value]"

  # --- Commerce functional fields ---
  page_function: "[value]"
  trust_signals: ["[t1]"]
  support_contact: "[value]"

  target_word_count: null        # Step 5c

# Section briefs (Step 5c), same shape as the local spec
sections:
  "[section_id]":
    brief: {required_topics: [], resolution_brief: "[...]", word_ceiling: null}

source:
  path: "[ia_path]"
  section: "[section reference in IA]"
  notes: null

status: pending
reason: null
```

#### Custom Page Fields

`unit_type: custom-page` has no TYPE-specific spec fields. Its spec uses the shared `inputs` fields above, including the Step 5c wireframe fields, plus:

- `inputs.page_title`: the page-plan entry's `name` (stamped from the IA Page Name) emitted by map-unit-types.ts (Step 4), verbatim.
- `inputs.has_child_pages`: boolean emitted by map-unit-types.ts (Step 4).
- `inputs.offices`: `[{label, phone}]` from Step 2's office phones, omitted (not `null`) without `facts/gbp-profiles.yaml`.
- `inputs.seo.keywords`: used when present, `[]` valid.

Every `inputs.*` field must be populated from source data. If data is missing:
- Log which field is missing
- Set field to `null` with a note
- Unit will fail fast with clear reason rather than searching shared files

#### Ecommerce Purchase Facts Admission (Step 2.9)

Applies to every `product-page` unit. The record is `<business_data_path>/products/sample-products/<unit_id>.md`.

- Record absent → write the spec with `status: failed`, `reason: PRODUCT_RECORD_MISSING <unit_id>: <guided question naming the product and the intake question>`, and omit both `inputs.purchase_facts` and `inputs.product_record_path`. The failed unit stays in `_batch-assignments.candidate.yaml` and the manifest, same convention as `LEGAL_SOURCE_EMPTY` in Step 2.8.
- Record present but a fact key absent, or a `known` entry without `value` → `status: failed`, `reason: PURCHASE_FACT_MISSING <unit_id> <fact>: <guided question>`, both keys omitted.
- `not_applicable` passes when it carries a `reason`; a `known` entry requires both `value` and `source`.
- Record present and complete → emit `inputs.purchase_facts` as the record's block verbatim and `inputs.product_record_path` as the repo-rooted `<business_data_path>/products/sample-products/<unit_id>.md`, matching the `legal_source_path` precedent.

After the product specs are written, run `bun .claude/skills/write-content/scripts/check-purchase-facts.ts <spec> <record>` once per emitted product spec. Exit 1 against a readable, complete record re-emits `inputs.purchase_facts` verbatim from the record and reruns the checker under the repair rule (`common-boilerplate.md#halt-protocol`); the spec is rewritten to `status: failed`, `reason: PURCHASE_FACT_MISMATCH`, drops `inputs.purchase_facts` and `inputs.product_record_path`, and the unit joins the Step 7 `PREP-FAILED UNITS` block only when the mismatch remains after the bound. An exit 2 is a usage or input error routed by its cause: a malformed call fixes the call, a missing or unparseable file routes to that file's own handling, and it is never labeled `PURCHASE_FACT_MISMATCH`. `purchase_facts` is admission data, never a depth field, so Step 6.5 does not scan it.

For `legal-page` units, emit the required inputs `inputs.business.name`, `inputs.business_address`, `inputs.contact_email`, and `inputs.effective_date` (from `business_data_path`, all scopes), and add the Step 2.8 legal fields to `inputs` (all three scope templates use the same shape): `inputs.legal_source` (verbatim file text, byte-identical) and `inputs.legal_source_path` (repo-rooted `<business_data_path>/legal/<unit_id>.md`, provenance only). Omit both fields when the legal file is absent (standard content); omit both and write `status: failed`, `reason: LEGAL_SOURCE_EMPTY` when the file is whitespace-only. When the privacy-context record is present and valid, also emit `inputs.privacy_context` (nested block: `governing_law`, `legal_jurisdiction`, `consent_scope.regions`, `territories.operating`, `territories.targeted`); omit it when the record is absent or invalid.

### Step 4: Determine Unit Types

Run the mapping script; it reads each page's identity from the stamped page plan and maps it with the unit_type tables in `unit-type-rules.ts`, their only copy:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/write-content/scripts/map-unit-types.ts" <page_plan_path> <LOCAL|NATIONAL|ECOMMERCE> [--has-ecommerce]
```

Semantics: URL-keyed rows bind before TYPE-keyed rows. Pass `--has-ecommerce` when `<business_data_path>/facts/market.yaml` holds `ecommerce_model`; it unions the Ecommerce TYPE mappings onto the primary scope.

- stdout prints YAML `pages:`, one entry per page-plan entry: `unit_id`, `route`, `type`, `unit_type`, `output_relpath`, `page_title`, `has_child_pages`. Use each entry's `unit_id`, `unit_type`, `output_relpath` and `route` verbatim in the spec; `page_title` and `has_child_pages` become spec inputs for `custom-page` units (Step 3).
- Exit 1 means at least one page-plan entry has no mapping: `HALT: UNMAPPED_IA_PAGE` forwarding the script's stderr lines verbatim, before any spec, manifest, link map or batch-assignment write.
- Exit 2 means the call was malformed; fix the arguments, do not retry silently.

### Step 5: Write Spec Files

Write each spec to `[spec_output_path]/[unit_id].yaml`

### Step 5b: Allocate Area Facts

Run this right after Step 5, in every mode, only when `<business_data_path>/facts/local.md` exists. In local scope without it, add the `warning` DATA GAP `area_facts: facts/local.md missing, no area facts allocated` to Step 7 and skip this step.

1. A unit is area-using when one of its route's wireframe sections (Step 2.6 `read-wireframes.ts`) has a brief asking for local area content: nearby towns, neighbourhoods, landmarks, community, local history or local market. Other units are not requested and get no `area_facts` key.
2. Covered places come from the current business folder, IA and page brief, and keep each place name as the folder writes it. The page brief is the `page_brief` that Step 2.6 `read-wireframes.ts` prints for the route. Only the office rule reads `facts/local.md`, and only its scope `location`. Apply the first rule that fits:
   - An SAB service-area page covers the service area it is for, as named in the business folder's `service_areas` record. Every other SAB area-using unit covers every `service_areas` area.
   - A PLB landing (page brief `page_role: gbp_landing_page`) covers every row of its office's `locations/<office>/geo-areas.md`.
   - A unit whose page brief has `area` covers that area.
   - A unit whose page brief has `office` and no `area` covers every `facts/local.md` scope place whose `location` is that office.
   - Any other area-using unit covers no place and is not requested.
3. Build the request `{"units":[{"unit_id":"<unit_id>","places":["<place>", ...]}],"service_entries":{"<entry id>":"<service key>"}}` with one row per area-using unit. In Rewrite Mode it names only the selected units. `service_entries` lists, for the requested places, each `facts/local.md` entry whose subject is one of the business's services, keyed to that service's key as the page briefs' `services` name it. Use `{}` when none.
4. Run `printf '%s' '<request json>' | bun "$(git rev-parse --show-toplevel)/.claude/skills/write-content/scripts/allocate-area-facts.ts" <business_data_path>/facts/local.md <spec_output_path> <wireframes_path>`.
5. Exit 1: HALT with the script's error text.
6. Exit 0: the script has written `inputs.area_facts` into each requested spec. Entries held by specs outside the request are never assigned, so a rewrite never takes an untouched sibling's entry. Copy its stdout lines into the Step 7 `AREA FACTS` block.

Prep never researches. An `UNRESEARCHED <place>` line is reported, not researched.

### Step 5c: Carry Wireframe Briefs

Run this right after Step 5b, in every mode:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/write-content/scripts/carry-wireframe-briefs.ts" --wireframes <wireframes_path> --meta-mapping <meta_mapping_path> --page-plan <page_plan_path> --specs <spec_output_path> [unit_id ...]
```

Rewrite Mode passes the selected unit ids. Otherwise it carries every spec in `spec_output_path`.

For each spec route the script writes `inputs.sections`, `inputs.page_brief`, `inputs.seo.h1` (meta-mapping H1), `inputs.target_word_count: null`, and `sections.<id>.brief` for every section id, keeping other `sections.<id>` keys. When the route's page-plan entry has `parent: {route, lock}`, it writes one parent link with `href` = parent route plus the lock's section fragment (none for a dropped lock). When the route's sections hold `child-links`, it writes the `section: child-links` link rows, and it writes `inputs.office_type` for a page whose brief holds an office; the script header states both. It marks town pages with `inputs.sibling_place: {parent_route}`: a `geo_area` entry (parent from `parent.route`), and a `geo_service` or `city_service` entry whose `pages` hold no `service/<slug>` (parent: the entry whose `pages` hold `service/<slug>` for its service), plus one untagged link to that route when none exists.

Exit 1 (`ROUTE_STEM_MISSING`, `ROUTE_STEM_AMBIGUOUS`, `H1_MISSING`, `LOCK_UNKNOWN`, `TREE_PARENT_UNKNOWN`, `OFFICE_UNKNOWN`, `PAGE_PLAN_UNSTAMPED`, `SIBLING_PARENT_MISSING`): it wrote no spec. HALT with its message.

### Step 5d: Carry Page Reviews

Run this right after Step 5c, in every mode:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/write-content/scripts/carry-page-reviews.ts" --record <business_data_path>/customers/google-reviews-by-page.md --specs <spec_output_path> [unit_id ...]
```

Rewrite Mode passes the selected unit ids. Otherwise it writes every spec in `spec_output_path`.

The script copies each row the record assigns to a page route into that route's spec as `inputs.reviews`, byte for byte and in record order. Every written spec gets `inputs.reviews`, `[]` when the record is absent or assigns the page nothing. Pool and note rows never enter a spec. Prep never copies anything else from this record.

Exit 1 (`LABEL_UNKNOWN`, `ROW_INVALID`, `ROUTE_UNKNOWN`, `SPEC_INVALID`): it wrote no spec. HALT with its error text. The author edits the record by hand and reruns the step.

### Step 6: Generate Internal Link Map

Create `[spec_output_path]/internal-links.yaml`:

```yaml
rules:
  service_to_location: true
  location_to_services: true
links:
  - from_slug: "[service-slug]"
    to_route: "/locations/[location]"
    anchor_text: "[suggested text]"
```

### Step 6.5: Scan Depth Data Gaps

After unit specs are written and before returning the Step 7 summary, scan each generated spec for page-depth fields that can leave a writer with structurally complete but substantively thin input.

Incident-set fields by `unit_type`:

| unit_type | depth fields |
|-----------|--------------|
| product-page | `product_features`, `product_specifications`, `content_research` |
| category-page | `category_description_points`, `content_research` |
| buying-guide | `comparison_criteria`, `content_research` |
| comparison-page | `comparison_criteria`, `content_research` |
| solution-page | `solution_fit`, `content_research` |
| industry-page | `industry_challenges`, `solution_fit`, `content_research` |

Classify each gap without mutating the spec:

- `null` -> `info`: no data source available.
- `[]`, empty collection, or blank string -> `warning`: source consulted, returned no depth material.

Do not HALT on this scan. Append the results to the Step 7 `DATA GAPS` block so the operator sees the warning before batch dispatch.

### Step 7: Return Summary

```
UNIT SPECS GENERATED
====================
Total: [N] units
Path: [spec_output_path]
Prep run: [prep handoff id]
Scope: [LOCAL|NATIONAL|ECOMMERCE]

By type (only list types with count > 0):
- core-homepage: 1
- core-about: 1
- core-contact: 1
- legal-page: [n]
- service-page: [n]           # Local
- location-page: [n]          # Local
- solution-page: [n]          # National
- industry-page: [n]          # National
- resource-page: [n]          # National
- case-study-page: [n]        # National
- core-pricing: [n]           # National
- product-page: [n]           # Ecommerce
- category-page: [n]          # Ecommerce
- buying-guide: [n]           # Ecommerce
- comparison-page: [n]        # Ecommerce
- commerce-functional: [n]    # Ecommerce

Files written:
- homepage.yaml
- about.yaml
- [slug].yaml
- internal-links.yaml          # not in rewrite mode
- _batch-assignments.candidate.yaml   # not in rewrite mode
- ...

DATA GAPS
=========
- [severity] [unit_id] ([unit_type]) inputs.[field]: [reason]
- warning area_facts: facts/local.md missing, no area facts allocated   # local scope without facts/local.md
- ...

AREA FACTS                     # Step 5b stdout, verbatim
==========
SERVICE_ENTRY [entry id] [service key]
ALLOCATED [unit_id] [n research rows]
EXHAUSTED [unit_id] [place]
UNRESEARCHED [place]

PREP-FAILED UNITS
=================
- [unit_id]: [reason]
- ...
```

### Step 8: Compute Batch Assignments (Bounded Parallelization)

**Purpose:** Distribute units across batches for bounded parallel execution (`parallel_max` agents instead of N agents).

#### 8.1 Read Batching Configuration

From parent SKILL.md `parallel_max` and `unit_execution.batching`:
```yaml
parallel_max: 5                  # Max concurrent agents (default: 5)
batching:
  units_per_agent_per_round: 8  # Context window safety limit
```

#### 8.2 Compute Batch Distribution

```python
# Conceptual algorithm
total_units = len(unit_specs)
units_per_agent_per_round = config.units_per_agent_per_round  # 8

# Batch count from units and batch size only (no pool-size cap)
total_batches = ceil(total_units / units_per_agent_per_round)

# Units per batch (approximately equal distribution)
units_per_batch = ceil(total_units / total_batches)

```

#### 8.3 Assign Units to Batches (Contiguous)

```python
# Contiguous assignment groups consecutive units per batch
batches = [[] for _ in range(total_batches)]

for index, unit_spec in enumerate(unit_specs):
    batch_id = (index // units_per_batch) + 1  # 1-based
    batch_sequence = index % units_per_batch  # 0-based sequence within batch

    batches[batch_id - 1].append(unit_spec.unit_id)

    # Update unit spec with batch assignment
    unit_spec.batch = {
        "batch_id": batch_id,
        "sequence": batch_sequence
    }
```

#### 8.4 Update Unit Specs with Batch Fields

Each unit spec YAML gets batch assignment added:

```yaml
unit_id: "[slug]"
unit_type: "service-page"
# ... existing fields ...

batch:
  batch_id: 3              # Which batch this unit belongs to
  sequence: 2              # Order within the batch (0-based)
```

#### 8.5 Stage _batch-assignments.candidate.yaml

Write to `[spec_output_path]/_batch-assignments.candidate.yaml`:

**Note:** This file is a candidate, not the final assignments. `prep/init-manifest` runs the `batch-lane.ts fit` check on it after the manifest is written (the check requires the manifest) and publishes it as `_batch-assignments.yaml` only when every batch passes; on refusal it removes the candidate and leaves an existing `_batch-assignments.yaml` untouched. Do NOT include status fields - status is tracked in manifest. Once published, `_batch-assignments.yaml` changes only through `batch-lane.ts reconcile`.

```yaml
config:
  parallel_max: 5
  units_per_agent_per_round: 8
  total_units: 50
  total_batches: 7

batches:
  - batch_id: 1
    unit_ids:
      - homepage
      - about
      - services-drain-cleaning
      # ... next contiguous units (8 total)
    unit_count: 8

  - batch_id: 2
    unit_ids:
      - services-water-heater
      - locations-downtown
      - locations-midtown
      # ... next contiguous units (8 total)
    unit_count: 8

  # ... batches 3-7

# Round schedule: retained documentation of how batches sequence under
# parallel_max; NOT part of the declared schema (contracts.md) and not read by
# batch-lane.ts, which takes the round number as a CLI argument.
rounds:
  - round_number: 1
    batch_ids: [1, 2, 3, 4, 5]  # first parallel_max batches run in parallel
    units_in_round: 40          # 5 batches × 8 units
  - round_number: 2
    batch_ids: [6, 7]           # remaining batches
    units_in_round: 10
```

#### 8.6 Batch Config Handoff to init-manifest

No manifest update happens here — the manifest does not exist yet. `prep/init-manifest` creates `[output_path]/manifest.yaml` after this step and copies the batching metadata from `_batch-assignments.candidate.yaml` (Step 8.5) and each unit spec's `batch` block (Step 8.3):

```yaml
# Manifest fields init-manifest populates
batching:
  parallel_max: 5
  total_batches: 7

# Each unit entry gets batch fields
units:
  - unit_id: homepage
    # ... existing fields ...
    batch_id: 1
    batch_sequence: 0
```

#### 8.7 Return Batch Summary

Append to Step 7 summary:

```
BATCH ASSIGNMENTS
=================
Total batches: 7
Units per batch: ~8
Batch assignments candidate: [spec_output_path]/_batch-assignments.candidate.yaml

Batch distribution:
- Batch 1: 8 units (homepage, about, services-drain-cleaning, ...)
- Batch 2: 8 units (services-water-heater, locations-downtown, ...)
- Batch 3: 8 units (...)
- Batch 4: 8 units (...)
- Batch 5: 8 units (...)
- Batch 6: 8 units (...)
- Batch 7: 2 units (...)

Token savings: ~90% reduction vs N-agents pattern
```

## Output

- Unit spec files at `[spec_output_path]/[unit_id].yaml`
- Internal links map at `[spec_output_path]/internal-links.yaml`
- Batch assignments candidate at `[spec_output_path]/_batch-assignments.candidate.yaml` (published as `_batch-assignments.yaml` by `prep/init-manifest`)
- Summary for orchestrator

## Validation

- [ ] All IA pages have corresponding unit specs
- [ ] All unit specs have valid `unit_type`
- [ ] All routes are unique
- [ ] All slugs are path-safe
- [ ] Internal links reference valid routes
- [ ] `_batch-assignments.candidate.yaml` left for the `prep/init-manifest` `batch-lane.ts fit` check (not run here — the manifest does not exist yet)

## Notes

- This subroutine runs ONCE before parallel unit execution
- Unit specs are deterministic: same IA = same specs
- Does NOT write page content, only specs
