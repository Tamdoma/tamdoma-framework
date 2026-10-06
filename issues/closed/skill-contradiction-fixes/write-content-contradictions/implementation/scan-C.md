# Scan C — unit subroutines (units/ slice)

Finder record for the 16 files under `.claude/skills/write-content/subroutines/units/` plus shared context (`SKILL.md`, `kit/contracts.md`, `kit/templates.md`, `subroutines/prep/extract-unit-specs.md`). Paths are repo-relative under `.claude/skills/write-content/`. The brief says 18 files; the directory contains 16 — every file was read end to end.

Row fields per plan D3: id, both sides verbatim with file:line, provenance, class, kind, same-situation rationale. Provenance values: same-file / cross-file / excluded-surface. "Context-only" flags rows where neither side is a unit file (kept so the merge does not lose them; likely owned by sibling slices).

---

## C1 — core-pricing output directory

- Side A: `Write to `[output_path]/core-pages/pricing.md`` — subroutines/units/core-pricing.md:366 (also :374 `Page file at `[output_path]/core-pages/pricing.md``; SKILL.md:243 `Page file at `[output_path]/core-pages/pricing.md` - Updated manifest entry`)
- Side B: `When writing `output_relpath`, use the canonical output directory for the selected `unit_type`: ... `pricing-pages/` for `core-pricing` ...` — subroutines/prep/extract-unit-specs.md:623; `├── pricing-pages/[slug].md        # National` — kit/contracts.md:639
- provenance: cross-file | class: **true** | kind: contradiction
- Same situation: the writer writes core-pricing to core-pages/ while prep emits `output_relpath: pricing-pages/pricing.md` and the contract names pricing-pages/ as canonical; manifest/sync (batch-lane sync marks complete when the page file exists at its recorded path) resolves against the spec/manifest path, so the page is written to the wrong location.

## C2 — buying-guide output directory vs SKILL output tree

- Side A: `Write to `[output_path]/buying-guides/[unit_id].md`` — subroutines/units/buying-guide.md:423; `├── buying-guides/[slug].md        # Ecommerce` — kit/contracts.md:642
- Side B: `|-- guide-pages/[slug].md      # E-commerce` — SKILL.md:426
- provenance: cross-file | class: **true** | kind: contradiction
- Same situation: both name the canonical output directory for buying-guide units; the files disagree (buying-guides/ vs guide-pages/). SKILL.md's own subroutine table at :235 agrees with side A.

## C3 — commerce-functional output directory vs SKILL output tree

- Side A: `Write to `[output_path]/commerce-functional/[unit_id].md`` — subroutines/units/commerce-functional.md:408; `└── commerce-functional/[slug].md  # Ecommerce` — kit/contracts.md:644
- Side B: `|-- functional-pages/[slug].md # E-commerce` — SKILL.md:428
- provenance: cross-file | class: **true** | kind: contradiction
- Same situation: both name the canonical output directory for commerce-functional units (commerce-functional/ vs functional-pages/). SKILL.md's subroutine table at :238 agrees with side A.

## C4 — page_function enum: `order` vs `order-tracking`

- Side A: `  page_function: string      # cart|checkout|account|wishlist|order` — kit/contracts.md:202
- Side B: `- `inputs.page_function`: The functional page type (cart | checkout | account | wishlist | order-tracking)` — subroutines/units/commerce-functional.md:116; `3. `inputs.page_function` is one of: cart, checkout, account, wishlist, order-tracking` — :135
- provenance: cross-file | class: **true** | kind: contradiction
- Same situation: a spec authored to the contract (`order`) fails the unit's enum check ("Unknown page_function: order"), while a spec authored to the unit (`order-tracking`) violates the contract enum. Related: extract-unit-specs.md:620 maps IA `order-*` to commerce-functional but never defines the page_function value.

## C5 — manifest reads/writes: required vs never

- Side A: `| Run manifest | Status tracking | Yes |` — kit/contracts.md:36 (allowed-reads table, no dispatch qualifier); `3. **DO** set `status: failed` + `reason: "Missing [field]"` in manifest` — kit/contracts.md:57
- Side B: `| Run manifest (direct dispatch only) | Status tracking |` — e.g. subroutines/units/service-page.md:77; `- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)` — units/*.md (16 occurrences, e.g. buying-guide.md:448); `The writer never touches the manifest. After the round the orchestrator runs `bun .claude/skills/_shared/scripts/batch-lane.ts sync <manifest_path>`` — SKILL.md:351; `| (manifest) | 0 | Orchestrator syncs from disk after the round |` — kit/contracts.md:235
- provenance: cross-file | class: **true** | kind: contradiction
- Same situation: for a batch-dispatched unit the contract lists the run manifest as a required read and failure mode requires writing status to it, while every unit file and SKILL.md forbid batch workers touching it and the same file's own budget table allocates 0 manifest ops. Also same-file within contracts.md (:36 says required read; :235 budgets 0 manifest ops).

## C6 — resource-page required fields never produced

- Side A: `  - inputs.resource_type`, `  - inputs.topic`, `  - inputs.key_takeaways` — subroutines/units/resource-page.md:146-148 (required check; `inputs.resource_type` is either "pillar" or "spoke"` — :135)
- Side B: `  resource_topic: "[render-ready display label]"` — subroutines/prep/extract-unit-specs.md:465 (only resource input emitted); `  resource_topic: string     # Render-ready display label` — kit/contracts.md:148
- provenance: cross-file | class: **true** | kind: contradiction
- Same situation: prep emits only `resource_topic` for resource units; the unit fails every generated spec with "Missing inputs.resource_type" (also missing `topic`, `key_takeaways`, `pillar_ref`/`spoke_refs`). Prep-produced specs are the only intended input to units.

## C7 — core-contact required fields never produced

- Side A: `- `inputs.phone`: Phone number`, `- `inputs.hours`: Business hours`, `- `inputs.service_area`: Service area description` — subroutines/units/core-contact.md:94,97,98
- Side B: no phone/email/hours/service_area field exists anywhere in kit/contracts.md spec fields or the extract-unit-specs templates (nearest: `contact_email` legal-only at kit/contracts.md:209,218; `location_details.phone` location-page-only at kit/contracts.md:113)
- provenance: cross-file | class: **true** | kind: contradiction
- Same situation: core-contact requires fields the prep producer cannot emit; every generated contact spec fails the unit's missing-field check. (Contact pages get them from nowhere — no shared read is permitted.)

## C8 — core-about required fields never produced

- Side A: `- `inputs.company_history`: Founding story, years in business`, `- `inputs.team_info`: Owner/team background` — subroutines/units/core-about.md:97-98 (required inputs, `:89-99`)
- Side B: neither field exists in kit/contracts.md spec fields or extract-unit-specs templates (nearest: `team.people` emitted at extract-unit-specs.md:305-312)
- provenance: cross-file | class: **true** | kind: contradiction
- Same situation: prep has no field to populate company_history/team_info, so the unit's required-input check cannot pass on generated specs. core-about also requires `inputs.business.name` (:93); whether national/ecommerce projects' specs carry inputs.business is unresolved (see C27).

## C9 — core-homepage required field never produced

- Side A: `- `inputs.services`: All services offered` — subroutines/units/core-homepage.md:99
- Side B: no `services` field exists in kit/contracts.md spec fields or extract templates (`location_details.services` is location-page-only, kit/contracts.md:119; spec emits `business`/`brand` blocks only)
- provenance: cross-file | class: **true** | kind: contradiction
- Same situation: `inputs.services` is prose-required for the homepage writer but unproducible by prep.

## C10 — inputs.seo.keywords shape: flat list vs {primary, secondary} map

- Side A: `    keywords: [string]       # Target keywords` — kit/contracts.md:74
- Side B: `    keywords:
      primary: "[primary keyword]"
      secondary: ["[kw1]", "[kw2]"]` — subroutines/prep/extract-unit-specs.md:300-302 (repeated :393-395, :505-507)
- provenance: cross-file | class: **true** | kind: contradiction
- Same situation: the contract declares a flat list; every emitted spec carries a map. Any consumer reading `seo.keywords` as a list (e.g. a unit expecting target keywords) gets a different type than specified. Unit files only claim "Target keywords" so they do not pick a side.

## C11 — inputs.sections provenance: "IA + content research" vs wireframes-only

- Side A: `- `inputs.sections`: Required sections list (from IA + content research)` — 11 unit files, e.g. subroutines/units/service-page.md:119; `  sections: [string] | null   # Required: from IA + content research (null for core-homepage)` — kit/contracts.md:83
- Side B: `# Wireframes are the SINGLE authoritative source for section names and order` — subroutines/prep/extract-unit-specs.md:162; `If `wireframes_path` is absent, **HALT** with `MISSING_INPUT: wireframes_path` — section definitions require wireframes as the single structural authority.` — :175; `**Section lists come from the wireframe deliverable**, not from this file.` — kit/contracts.md:584
- provenance: cross-file | class: **true** | kind: contradiction
- Same situation: the field's declared source is "IA + content research" in contracts.md:83 and every unit Input section, but prep declares wireframes the single authority for the same data (section names and order). Also same-file inside contracts.md (:83 vs :584).

## C12 — brand re-anchoring cadence: every 3 sentences vs every 3 sections

- Side A: `**Strong content:** Location in first 100 words, vectorized CTAs, brand re-anchoring every 3 sentences, humanizer compliant, evidence table complete.` — SKILL.md:484; `- [ ] Brand re-anchored every 3 sentences` — subroutines/units/service-page.md:354
- Side B: `- [ ] Brand re-anchored every 3 sections` — subroutines/units/industry-page.md:392 and subroutines/units/solution-page.md:421; `- [ ] Brand re-anchored in each major section` — subroutines/units/case-study-page.md:382
- provenance: cross-file | class: **true** | kind: contradiction
- Same situation: SKILL's quality bar is stated unconditionally for all pages ("Strong content:") yet the per-type checklists enforce looser cadences for the same dimension — a solution page satisfying its own checklist can fail the skill's stated bar. If the merge judges SKILL's line applies only to local pages, reclass look-alike.

## C13 — legal-page unit_id "disclaimer" has no producer mapping

- Side A: `- `unit_id`: "privacy" | "terms" | "disclaimer"` — subroutines/units/legal-page.md:88; `- `disclaimer`: General disclaimer, liability limitations` — :129
- Side B: `| privacy, terms | legal-page | units/legal-page | All |` — subroutines/prep/extract-unit-specs.md:611 (mapping table row; disclaimer absent from every row)
- provenance: excluded-surface | class: **unsure** | kind: contradiction
- Same situation: the unit accepts and branches on a "disclaimer" unit_id that Step 4 can never emit; could be intended forward coverage or a dead branch (dead text stays per D8). Mapping-table side is the sibling leaf's excluded surface (pagetype-forms) — recorded per brief section 5.

## C14 — required-field list vs required-check drift (per file)

The Input section declares "all required unless noted" (e.g. subroutines/units/service-page.md:109) but the Step 1 required check omits fields the prose marks required. Same-file contradictions:

| file | prose-required but unchecked | check list location |
|---|---|---|
| subroutines/units/service-page.md | seo.keywords (:115), business.type (:116), business.usps (:117), team.people (:118) | :141-149 |
| subroutines/units/case-study-page.md | seo.keywords (:111), customer_description (:119), customer_industry checked, team.people (:114, conditional wording) | :143-154 |
| subroutines/units/core-pricing.md | seo.keywords (:111) | :138-147 |
| subroutines/units/industry-page.md | brand.usps (:113) | :139-150 |
| subroutines/units/solution-page.md | brand.usps (:116) | :142-153 |

- provenance: same-file | class: **true** | kind: contradiction
- Same situation: within one file the prose declares the field required for the unit while the enforcement list silently drops it — a missing field either fails the unit or it does not; the file asserts both. (Fields are emitted by prep, so no runtime failure today; the documents disagree on the unit's contract.)

## C15 — inputs.sections values: display names vs kebab section IDs

- Side A: `  sections:
    - "Hero Section"
    - "Service Intro Section"` — subroutines/prep/extract-unit-specs.md:332-334 (also :417-419, :517-519)
- Side B: `Use `<!-- section: {id} -->` metadata markers to delimit sections. The `{id}` is the kebab-case section identifier from the wireframe.` — kit/contracts.md:297; units hardcode kebab markers (e.g. `<!-- section: hero -->` service-page.md:190)
- provenance: cross-file | class: **unsure** | kind: contradiction
- Same situation: the emitted `inputs.sections` values are Title-Case display names while contracts bind sections to kebab-case wireframe IDs; if `inputs.sections` values are meant to drive the markers or the "All required sections present" check, they mismatch. May be two different uses of "sections" (list of names vs marker ids) — reclass look-alike if they name different artifacts.

## C16 — total_batches formula

- Side A: `  total_batches: number      # Computed: min(total_units, parallel_max)` — kit/contracts.md:366,417; `1. **Compute batch count:** `min(total_units, parallel_max)`` — :433
- Side B: `total_batches = ceil(total_units / units_per_agent_per_round)` — subroutines/prep/extract-unit-specs.md:740 (`# Batch count from units and batch size only (no pool-size cap)` — :739)
- provenance: cross-file | class: **true** | kind: contradiction | **context-only** (no unit-file side; likely prep-slice-owned, recorded here so it is not lost)
- Same situation: both compute total_batches for the same batch-assignment artifact and diverge (e.g. 50 units, parallel_max 5, batch size 8 → 5 vs 7).

## C17 — units_per_agent_per_round 5 vs 8

- Side A: `  units_per_agent_per_round: 5  # Context window safety limit` — subroutines/prep/extract-unit-specs.md:729; `units_per_agent_per_round = config.units_per_agent_per_round  # 5` — :737
- Side B: `    units_per_agent_per_round: 8  # Context window safety limit per round` — SKILL.md:175; `  units_per_agent_per_round: 8  # Context window safety limit` — kit/contracts.md:415; `  units_per_agent_per_round: 8` — extract-unit-specs.md:789
- provenance: cross-file | class: **true** | kind: contradiction | **context-only**
- Same situation: the same batching config key carries 5 in extract's Step 8.1 and 8 everywhere else including extract's own emitted candidate (:789). This is the leaf's known seed row (brief example).

## C18 — commerce-functional seo.keywords not required

- Side A: common spec requires `keywords: [string]` inside `seo` marked `# Required: from meta-mapping.md` — kit/contracts.md:71-74
- Side B: commerce-functional Input list and required check contain only seo.title/description — subroutines/units/commerce-functional.md:110-147; legal-page likewise requires only seo.title — legal-page.md:88-97
- provenance: cross-file | class: **unsure** | kind: contradiction
- Same situation: the contract's common block makes keywords required for every unit type; two units never require it. May be a deliberate per-type relaxation ("noindex or thin SEO", commerce-functional.md:433) — reclass look-alike if a per-type override is accepted.

## C19 — legal-page and commerce-functional evidence requirements relaxed vs contract "ALL 12"

- Side A: `- ALL 12 principles MUST have evidence` — kit/contracts.md:500 (with `## SEO Principles Applied` required in every page, contracts.md:292; SKILL.md page-format list)
- Side B: `### Step 4: Generate SEO Evidence
Apply principles where applicable (entity anchoring, technical hygiene).` — subroutines/units/legal-page.md:164-166; `**Note:** Not all 12 principles apply equally to functional pages. Mark inapplicable principles as "N/A -- functional page". Principles 3, 5, 10, 11, and 12 should always have evidence.` — subroutines/units/commerce-functional.md:381
- provenance: cross-file | class: **true** | kind: contradiction
- Same situation: the skill's contract requires the full 12-row evidence table on every page; two unit files permit partial tables for pages they produce. The commerce-functional table also changes the table shape (adds an `Applicable?` column, :361-379) versus the fixed contract template (kit/contracts.md:473-497).

## C20 — H1 canonical-source map does not cover 8 unit types

- Side A: `Hero H1 canonical sources: `service-page` -> `inputs.primary_service`; `location-page` -> `inputs.primary_location`; `solution-page` -> `solution_name`; `industry-page` -> `industry_name`; `resource-page` -> `resource_topic`; `core-homepage` -> `inputs.business.name`; `core-about` -> `inputs.business.name`; `core-contact` -> `inputs.business.name`.` — kit/contracts.md:254
- Side B: units whose render-ready rules defer to "the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract" but have no H1 mapping: core-pricing (:188), buying-guide (:200), comparison-page, category-page, product-page, case-study-page, commerce-functional, legal-page
- provenance: cross-file | class: **unsure** | kind: contradiction
- Same situation: each unit defers its hero H1 source to a contract lookup that lacks an entry for 8 of 16 unit types (e.g. core-pricing's hero is "[Value Proposition Headline]" but no canonical source is defined). Gap vs contradiction is unclear — recorded as a candidate.

## C21 — service-page failure reason fixed to "Missing inputs.seo.title"

- Side A: `2. **DO** update manifest (direct dispatch only): `status: failed`, `reason: "Missing inputs.seo.title"`` — subroutines/units/service-page.md:95
- Side B: `1. Update manifest (direct dispatch only): `status: failed`, `reason: "Missing [field]"`` — subroutines/units/service-page.md:152
- provenance: same-file | class: **true** | kind: wrong-fact
- Same situation: the file's own failure mode hardcodes the seo.title reason for any missing field, so a missing primary_service reports the wrong field name; the step's generic wording ("Missing [field]") is correct — the contract template (kit/contracts.md:57) also uses "Missing [field]".

## C22 — internal_links required in spec but absent from core/legal units

- Side A: `  internal_links:            # Required: from IA` — kit/contracts.md:84 (common fields, all unit types)
- Side B: units/core-about.md and units/legal-page.md never list or use `inputs.internal_links` (no occurrence in either file; core-contact.md:99 and core-homepage.md:100 do list it)
- provenance: cross-file | class: **unsure** | kind: contradiction
- Same situation: the common spec schema makes internal_links mandatory for every unit type; two unit files neither consume nor require it. Could be a spec-schema over-reach (links not needed on those pages) or a unit gap — unclear which side is intended.

## C23 — extract spec-section examples are display names while unit validation expects section presence

- Side A: `  sections:
    - "Hero Section"
    - "Service Intro Section"
    - "Process Section"
    - "Benefits Section"
    - "FAQ Section"` — subroutines/prep/extract-unit-specs.md:332-336
- Side B: units validate "All required sections present" (e.g. service-page.md:376) against kebab markers they hardcode (e.g. `<!-- section: process-steps -->` :224)
- provenance: cross-file | class: **unsure** | kind: stale-fact-adjacent (recorded as contradiction candidate)
- Same situation: sibling of C15 — whether the check compares spec display names to emitted kebab ids is undecidable from these files alone.

## C24 — commerce-functional unit_id list vs IA slug space

- Side A: `- `unit_id`: Functional page identifier -- one of: "cart", "checkout", "account", "wishlist", "order-tracking"` — subroutines/units/commerce-functional.md:109
- Side B: `| cart, checkout, account, wishlist, order-* | commerce-functional | units/commerce-functional | Ecommerce |` — subroutines/prep/extract-unit-specs.md:620
- provenance: excluded-surface | class: **unsure** | kind: contradiction
- Same situation: prep can map slugs like `order-history` to the unit, and the unit's own docstring restricts unit_id to five fixed ids — specs for "order-*" pages produce unit_ids the unit's doc calls invalid (though only page_function is actually validated). Mapping-table side is the sibling leaf's excluded surface.

## C25 — unit frontmatter omits unit_id/manifest variant inputs vs SKILL variants (informational)

- Side A: SKILL.md inputs.variants add `manifest_path`, `unit_id`, `unit_spec_path` for six units (e.g. service-page, core-homepage) — SKILL.md:58-132
- Side B: unit frontmatter `inputs.required` lists output_path, ia_path, wireframes_path, unit_spec_path, manifest_path but never unit_id — e.g. units/service-page.md:9-30
- provenance: cross-file | class: **unsure** | kind: contradiction
- Same situation: SKILL advertises unit_id as a required dispatch input for these subroutines; the unit file never declares it (it reads unit_id from the spec). Could be an aggregator-level input the unit does not consume.

## C26 — noindex claim for functional pages

- Side A: `these pages are noindex or thin SEO` — subroutines/units/commerce-functional.md:166,433
- Side B: no statement anywhere assigning noindex to these routes (no corresponding claim found in contracts/templates/SKILL)
- provenance: cross-file | class: **unsure** | kind: stale-fact
- Same situation: the unit asserts an SEO deployment fact (noindex) that no other surface confirms or supplies; unverifiable from the repo — recorded as an unsupported-fact candidate.

## C27 — business.* vs brand.* for all-scope unit types

- Side A: core-about/core-contact/legal-page all require `inputs.business.name` (core-about.md:93, core-contact.md:92, legal-page.md:90; contracts.md legal block :214-216 also uses business.name)
- Side B: national/ecommerce spec templates emit `inputs.brand.*` (`# note: brand.*, not business.*` — extract-unit-specs.md:378,486); `business.type` is PLB|SAB (kit/contracts.md:109) while national scope uses B2B/B2C/B2B2C/D2C (extract:122-123)
- provenance: cross-file | class: **unsure** | kind: contradiction
- Same situation: about/contact/legal pages exist in all scopes, but only the local template emits `inputs.business`; on a national or ecommerce project the generated spec may lack the fields these units require. Whether prep also emits business.* for core units in national/ecommerce projects is not stated anywhere — the templates are scope-keyed.

## Look-alike / non-rows recorded (explicit rejects)

| candidate | sides | class | reason |
|---|---|---|---|
| "first N words" thresholds (50 vs 100) | category-page.md:362 (50), location-page.md:280 (50), product-page.md:441 (50) vs service-page.md:353 (100) etc.; SKILL.md:484 / contracts.md:591 (100) | look-alike | different entities per page type (category name vs product name vs location); per-type stricter rule vs general default — not the same case |
| internal-link minimums (2/3/4) | service :292 (≥2), location :245 (≥3), buying-guide :351 (≥4), resource :312 (3/5+) | look-alike | per-type stricter rules vs contract minimums (≥2 local, contracts.md:593); all satisfy the floor |
| legal "Apply principles where applicable" folded into C19 | legal-page.md:166 | — | same proposition as C19 |
| templates.md missing <!-- section --> markers | templates.md uses "### X Section" headings (e.g. :30-41) vs contracts.md:283 | context-only (kit slice) | recorded so merge does not re-discover |
| buying-guide template shows 2 picks vs unit requires 3 | templates.md:808-809 vs buying-guide.md:137 | look-alike | skeleton is illustrative; the contract (top_picks Min 3, contracts.md:182) and unit agree |
| product-page step numbering (14→16) | product-page.md:421-427 | non-candidate | numbering gap is stylistic, not a fact conflict |

---

## Coverage statement

All 16 unit files read end to end; SKILL.md, kit/contracts.md, kit/templates.md, prep/extract-unit-specs.md, and prep/init-manifest.md (grep-verified directory list at :129-144 confirming pricing-pages/, buying-guides/, commerce-functional/) read as shared context. Every row's quoted lines were re-verified by grep before writing. No worktree file was modified.
