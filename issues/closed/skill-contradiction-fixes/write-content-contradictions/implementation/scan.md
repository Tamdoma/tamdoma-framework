# scan.md — unified candidate table (merged slices A + B + C)

Leaf: write-content-contradictions. Base: e612d10ee. Path root: `.claude/skills/write-content/`.
Rows renumbered R1..Rn. Dedup applied: same proposition across slices merges to one row carrying every occurrence's `file:line`. `slices:` lists source row ids (e.g. A1, B1); `slices: cross` marks conflicts the claims diff found that no slice reported.
Quotes re-verified against live text at the cited file:line on e612d10ee during this merge. Where a slice cite drifted a line or two the canonical line is used below; all quoted tokens below were confirmed live.

## Summary

| class | count |
|---|---|
| true | 36 |
| unsure | 21 |
| look-alike | 8 |
| **total** | **65** |

Sources: A1-A34, B1-B27, C1-C27 + 4 non-numbered C look-alike/record entries. Merged to 65 rows R1-R65 (two new cross-slice rows R50, R56; several multi-slice merges).

---

## R1 — units_per_agent_per_round: 5 vs 8

- kind: contradiction | class: **true** | provenance: same-file (inside extract-unit-specs) + cross-file | slices: A1, B1, C17
- Side 5: `extract-unit-specs.md:729` — `  units_per_agent_per_round: 5  # Context window safety limit` (and :737 `units_per_agent_per_round = config.units_per_agent_per_round  # 5`); step 8.1 declared default `parallel_max: 5` + `units_per_agent_per_round: 5` (:727-729).
- Side 8: `SKILL.md:175` — `    units_per_agent_per_round: 8  # Context window safety limit per round`; `kit/contracts.md:415` — `  units_per_agent_per_round: 8  # Context window safety limit`; `extract-unit-specs.md:789` — `  units_per_agent_per_round: 8` (candidate YAML example).
- Same case: one config key, the context-window cap on units per agent per round, applied in the same Step 8 batching flow.
- Outside evidence (read-only, seed): `.claude/skills/_shared/scripts/repairs-envelope.ts:42-50` — `resolveUnitsPerBatch` = units_per_batch, else config.units_per_agent_per_round, else 8.

## R2 — total_batches formula: min(total_units, parallel_max) vs ceil(total_units / units_per_agent_per_round)

- kind: contradiction | class: **true** | provenance: cross-file | slices: A2, B2, C16
- Side min: `kit/contracts.md:366` — `  total_batches: number      # Computed: min(total_units, parallel_max)`; same at `:417`; `kit/contracts.md:433` — `1. **Compute batch count:** `min(total_units, parallel_max)``; `subroutines/prep/init-manifest.md:79` — `  total_batches: [M]           # min(total_units, parallel_max)`.
- Side ceil: `extract-unit-specs.md:740` — `total_batches = ceil(total_units / units_per_agent_per_round)` (:739 `# Batch count from units and batch size only (no pool-size cap)`); exercised example `extract-unit-specs.md:791` `  total_batches: 7` for `total_units: 50` (:790).
- Same case: the total_batches value written into the same manifest/_batch-assignments batching block. 50 units → min gives 5, ceil gives 7.
- Evidence: `batch-lane.ts` `loadDeclaredBatches` caps each batch at `resolveUnitsPerBatch` (per-worker chunk), not lane count; ceil semantics match the code.

## R3 — _batch-assignments.yaml carries a `rounds:` block the schema does not declare

- kind: contradiction | class: **true** | provenance: cross-file | slices: A3
- Side A (schema has no `rounds` key): `kit/contracts.md:411-428` schema carries only `config:` and `batches:`.
- Side B: `extract-unit-specs.md:812-815` emits `rounds:\n  - round_number: 1\n    batch_ids: [1, 2, 3, 4, 5, 6, 7]\n    units_in_round: 50` — internally inconsistent too: 7 batch_ids under `parallel_max: 5` (:788), `units_in_round: 50` exceeds the implied per-round capacity (5 agents × 8 = 40).
- Same case: schema vs emitted content of the same _batch-assignments(.candidate).yaml. Code: `batch-lane.ts` consumes only `assignments.batches`; no reader for `rounds` found in _shared scripts.

## R4 — who writes per-unit status to manifest.yaml

- kind: contradiction | class: **true** | provenance: cross-file (and same-file inside contracts.md) | slices: A4, B3, B4, C5
- Side A (writer touches manifest): `kit/contracts.md:57` — `3. **DO** set `status: failed` + `reason: "Missing [field]"` in manifest`; `kit/contracts.md:36` — `| Run manifest | Status tracking | Yes |` (allowed-reads table, no dispatch qualifier); `subroutines/prep/init-manifest.md:219` — `- Unit writers update manifest after completing each page`; `SKILL.md:235-250` catalog tail "Updated manifest entry" on every units/* row (e.g. :235, :238, :243).
- Side B (writer never touches manifest; orchestrator syncs): `SKILL.md:351` — `- The writer never touches the manifest. After the round the orchestrator runs `bun .claude/skills/_shared/scripts/batch-lane.ts sync <manifest_path>`, which marks a unit complete when its page file exists and pending otherwise`; `kit/contracts.md:235` — `| (manifest) | 0 | Orchestrator syncs from disk after the round |` (same file's own budget table); every units/*.md — `Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)` (e.g. `units/buying-guide.md:448`), allowed-reads row `| Run manifest (direct dispatch only) | Status tracking |` (e.g. `units/service-page.md:77`), failure-mode `status: failed` writes qualified "direct dispatch only" (e.g. `units/service-page.md:95`, `core-pricing.md:368-370`).
- Same case: for a batch-dispatched unit the contract lists the run manifest as a required read and mandates `status: failed` writes to it, while SKILL.md, the same contract's own budget table, and all 16 unit files forbid batch workers touching it. "Direct dispatch only" qualifies writes in the unit files; contracts.md:36's required read has no qualifier while :235 budgets zero manifest ops — the contradiction holds for batch workers even if "direct dispatch" is a separate mode.

## R5 — subroutine-table step numbers vs actual Process steps (stale)

- kind: stale-fact | class: **true** | provenance: cross-file (catalog cites subroutine files' own claims) | slices: A5, B17
- Side A (invoke at named Step N): `subroutines/conversion/cta-vectorization.md:9` `Invoke during Step 8 of write-content`; `subroutines/research/competitor-analysis.md:9` `Invoke during Step 4 of write-content`; `subroutines/research/entity-extraction.md:55` `Invoke during Steps 5-6 of write-content`; `subroutines/seo/blueprint-application.md:9` `Invoke during Step 7 of write-content`; echoed into SKILL.md catalog — `SKILL.md:223` (Step 8), `:227` (Step 4), `:228` (Steps 5-6), `:230` (Step 7), `:231` `Invoke during the Paragraph Validation Pass step (Step Na) of each unit writer subroutine` ("Step Na" placeholder never filled); `subroutines/structure/paragraph-validation.md:9` repeats the `Step Na` line verbatim.
- Side B: `SKILL.md:296-390` defines only Step 0, 0.5, 0.7, and Steps 1-5 (Input Validation, Load Kit Context, Dispatch, Apply Draft-Time Writing Contracts, Write Execution Log). Step 4 exists but denotes a different phase; Steps 5-8 do not exist; `Step 0.7` (SKILL.md:229, page-section-intelligence) survives because Process still names it.
- Same case: each cite claims the same subroutine's dispatch point inside the same skill's Process.

## R6 — commerce-functional output directory: commerce-functional/ vs functional-pages/

- kind: contradiction | class: **true** | provenance: cross-file (also inside SKILL.md) | slices: A6, B7, C3
- Side functional-pages: `SKILL.md:428` — `|-- functional-pages/[slug].md # E-commerce`.
- Side commerce-functional: `SKILL.md:238` — `Page file at `[output_path]/commerce-functional/[unit_id].md``; `kit/contracts.md:644` — `└── commerce-functional/[slug].md  # Ecommerce`; `extract-unit-specs.md:623` — `commerce-functional/` in the canonical-dir list; `subroutines/prep/init-manifest.md:136` — `- `[output_path]/commerce-functional/``; `subroutines/units/commerce-functional.md:408` — `Write to `[output_path]/commerce-functional/[unit_id].md`` (also :416).
- Same case: directory holding commerce-functional pages under [output_path]. Also incompatible with SKILL.md:185 `output_path_pattern` under any reading (R9).

## R7 — buying-guide output directory: buying-guides/ vs guide-pages/

- kind: contradiction | class: **true** | provenance: cross-file | slices: A7, B6, C2
- Side guide-pages: `SKILL.md:426` — `|-- guide-pages/[slug].md      # E-commerce`.
- Side buying-guides: `SKILL.md:235` — `Page file at `[output_path]/buying-guides/[unit_id].md``; `kit/contracts.md:642` — `├── buying-guides/[slug].md        # Ecommerce`; `extract-unit-specs.md:623` — `buying-guides/`; `subroutines/prep/init-manifest.md:134` — `- `[output_path]/buying-guides/``; `subroutines/units/buying-guide.md:423` — `Write to `[output_path]/buying-guides/[unit_id].md`` (also :431).
- Same case: directory receiving buying-guide pages.

## R8 — core-pricing output directory: core-pages/pricing.md vs pricing-pages/

- kind: contradiction | class: **true** | provenance: cross-file | slices: A8, B8, C1
- Side core-pages: `SKILL.md:243` — `Page file at `[output_path]/core-pages/pricing.md` - Updated manifest entry`; `subroutines/units/core-pricing.md:366` — `Write to `[output_path]/core-pages/pricing.md`` (also :374).
- Side pricing-pages: `kit/contracts.md:639` — `├── pricing-pages/[slug].md        # National`; `extract-unit-specs.md:623` — `pricing-pages/` for `core-pricing`; `subroutines/prep/init-manifest.md:129` — `- `[output_path]/pricing-pages/``.
- Same case: where the pricing page file lands. `SKILL.md:429` `|-- core-pages/[slug].md       # All scopes` could host pricing.md (consistent with side A); the SKILL output tree names no pricing-pages dir. Functional impact: manifest/sync resolves `output_dir` + unit `path`; a writer emitting to the wrong directory leaves the manifest unit pending.

## R9 — output_path_pattern cannot generate real dirs

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: A9
- Side A: `SKILL.md:185` — `output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/[content-type]-pages/[slug].md"`.
- Side B: actual dirs `contracts.md:630-644`, `extract-unit-specs.md:623` include `buying-guides/` and `commerce-functional/` — not `[content-type]-pages` for any token; `pricing-pages` for unit_type core-pricing matches only if the token is the page type, not the unit_type.
- Same case: shape of the deliverable path. Unsure: the pattern may intend "page-type segment" loosely; it cannot generate at least two real directories.

## R10 — page_type frontmatter enum vs template values

- kind: contradiction | class: **true** | provenance: cross-file | slices: A10
- Side enum: `kit/contracts.md:273` — `page_type: "[type]"          # Required: service | location | core | legal`.
- Side emitted values: `templates.md` `page_type: solution` (:438), `page_type: industry` (:531), `page_type: resource` (:599), `page_type: product` (:669), `page_type: category` (:744), `page_type: buying-guide` (:784), `page_type: comparison` (:849) — seven values outside the four-value enum. Shared-context comment `extract-unit-specs.md:101` lists `(service, location, core, legal)` — same four-value vocabulary.
- Same case: legal values of the artifact's frontmatter page_type field.

## R11 — principle 2 name: Vector Space & Semantic Clustering vs Embeddings

- kind: contradiction | class: **true** | provenance: cross-file | slices: A11
- Side Clustering: `SKILL.md:361` — `2. Vector Space & Semantic Clustering`; canonical `libraries/seo-conversion-blueprint.md:48` — `## 2. Vector Space & Semantic Clustering` and summary :543.
- Side Embeddings: `kit/contracts.md:483` — `| 2. Vector Space & Semantic Embeddings | "[Quoted example]" |` (required evidence table); `kit/quickref.md:81` — `### 2. Vector Space & Semantic Embeddings`; `kit/templates.md:102` — `| 2. Vector Space & Semantic Embeddings | "[quote]" |`; `subroutines/seo/blueprint-application.md:29` — `| 2 | **Vector Space & Semantic Embeddings** | Use semantic neighbors plus 1 "Bursty" entity per 5 standard keywords |` (merge-added occurrence).
- Same case: required label of principle 2 in the mandatory 12-row SEO evidence table vs the principle list/blueprint.

## R12 — principle 8 name: Definition Nugget vs Citation Nugget

- kind: contradiction | class: **true** | provenance: cross-file | slices: A12, B14
- Side Definition Nugget: `SKILL.md:367` — `8. Definition Nugget`; `libraries/seo-conversion-blueprint.md:249` — `## 8. Definition Nugget (For AI Overviews)` and summary :549.
- Side Citation Nugget: `kit/contracts.md:489` — `| 8. Citation Nugget | "[Quoted example]" |`; `kit/quickref.md:111` — `### 8. Citation Nugget (One Per Page)`; `kit/templates.md:108` — `| 8. Citation Nugget | "[quote]" |`; `subroutines/seo/blueprint-application.md:32` — `| 8 | **Citation Nugget** | ONE per page for primary term only (40-60 words, factual) |`; unit checklists `Exactly 1 Citation Nugget` (`service-page.md:355`, `industry-page.md:392`, `solution-page.md:421`, `case-study-page.md:382`); `SKILL.md:486` `citation nuggets on every H2` uses the same label.
- Same case: name of principle 8 as it appears in the mandatory evidence table and principle lists.

## R13 — minor label drift: principles 4, 6, 9, 12

- kind: contradiction | class: **true** | provenance: cross-file | slices: A13
- Side full names: `SKILL.md:363,365,368,371` — `4. Trojan Horse Strategy`, `6. Russian Doll Logic`, `9. Double Duty Rule`, `12. Paragraph Structure & Readability`; blueprint headings `:117` `## 4. The "Trojan Horse" Strategy`, `:201` `## 6. Russian Doll Logic`, `:289` `## 9. The Double Duty Rule`, `:386` `## 12. Paragraph Structure & Readability`; summary table :547-553.
- Side short names in the required evidence-table rows: `kit/contracts.md:485,487,490,493` — `4. Trojan Horse`, `6. Russian Doll`, `9. Double Duty`, `12. Paragraph Structure`; `kit/templates.md:104,106,109,112` same; `kit/quickref.md` mixes — 4 keeps `Strategy` (:91), 6 keeps `Logic` (:101), 9 drops `Rule` (:116 `### 9. Double Duty`), 12 keeps full (:131).
- Same case: same numbered rows of the same 12-principle table carry different labels. Suffix drops, not vocabulary clashes — recorded separately per slice A; the judge may still weigh byte-stable evidence-table impact.

## R14 — inputs.seo.keywords shape: flat list vs {primary, secondary} map

- kind: contradiction | class: **true** | provenance: cross-file (and same-file inside extract-unit-specs) | slices: A14, B9, C10
- Side flat: `kit/contracts.md:74` — `    keywords: [string]       # Target keywords`; `extract-unit-specs.md:152` builds it flat `"keywords": [row.primary_kw] + row.secondary_kws` — the same file's own pipeline disagrees with its templates.
- Side map: `extract-unit-specs.md:300-302` — `    keywords:\n      primary: "[primary keyword]"\n      secondary: ["[kw1]", "[kw2]"]` (identical at :393-395, :504-507 in all three scope templates).
- Same case: type of the same field inputs.seo.keywords every unit writer consumes.

## R15 — inputs.sections values: kebab-case wireframe IDs vs Title-Case display strings

- kind: contradiction | class: **true** | provenance: same-file (inside extract-unit-specs) + cross-file | slices: A15, B12, C15, C23
- Side kebab: `extract-unit-specs.md:166` — `sections = wireframe_file.parse_sections_list()  # Ordered list of kebab-case IDs` (example :170-172 `["hero", "service-intro", "process-steps", "benefits", "faq", "cta-banner"]`); wireframes "the SINGLE authoritative source for section names and order" (:162); `kit/contracts.md:294` — `{id}` is `the kebab-case section identifier from the wireframe`; units hardcode kebab markers (`service-page.md:190` `<!-- section: hero -->`, `:224` `<!-- section: process-steps -->`) and validate "All required sections present" (`service-page.md:376`).
- Side Title-Case: `extract-unit-specs.md:332-337` — `  sections:\n    - "Hero Section"\n    - "Service Intro Section"\n    - "Process Section"\n    - "Benefits Section"\n    - "FAQ Section"`; :417-420 `"Hero Section"/"Solution Overview Section"/"Features Section"`; :517-520 `"Product Title"/"Product Description Section"/"Specifications Table Section"`.
- Same case: what strings populate inputs.sections[] in generated specs. Title-Case display strings cannot serve as `<!-- section: {id} -->` values.
- note: B12/C15/C23 classed unsure (templates may be illustrative placeholders; two uses of "sections" possible); A15 classed true — disagreement carried for the judge/evidence pass. Related row: R21 (templates' `### X Section` headings vs marker contract).

## R16 — extract Step 8.6 writes a manifest it says does not exist

- kind: contradiction | class: **true** | provenance: same-file | slices: A16
- Side A: `extract-unit-specs.md:820` — `Update the manifest at `[output_path]/manifest.yaml` to include batching metadata:` (Step 8.6, writes batching block + per-unit batch fields :822-832).
- Side B: `extract-unit-specs.md:873` — `_batch-assignments.candidate.yaml` left for the `prep/init-manifest` `batch-lane.ts fit` check (not run here — the manifest does not exist yet)`; :784 — `prep/init-manifest` runs the `batch-lane.ts fit` check on it after the manifest is written`; `SKILL.md:347-348` order: init-manifest creates the manifest after extract.
- Same case: Step 8.6 mutates a manifest the same file says is not created until prep/init-manifest runs after it.

## R17 — citation nugget required on every page vs blueprint's skip-on-about/hero

- kind: contradiction | class: **true** | provenance: cross-file | slices: A17 (+ claims-diff occurrences)
- Side every page: `kit/quickref.md:146` — `| Citation Nugget | Exactly 1 per page | Add or remove as needed |` under "Quick Checks (Run Always)"; `quickref.md:179` — `ONE citation nugget for primary term only.`; `subroutines/seo/blueprint-application.md:32` — `| 8 | **Citation Nugget** | ONE per page for primary term only (40-60 words, factual) |` and its own check :77 `Citation Nugget appears exactly once (40-60 words)`; unit checklists `Exactly 1 Citation Nugget` (`service-page.md:355`, `industry-page.md:392`, `solution-page.md:421`, `case-study-page.md:382`).
- Side scoped: `libraries/seo-conversion-blueprint.md:549` — `Write one 40-60 word factual definition for the primary term after the main H2. Use on service/location pages; skip on about pages and hero sections.` — explicitly skips about pages, yet core-about's evidence step requires all 12 principles (`core-about.md:165-167`, which includes principle 8 nugget evidence under side A of R12).
- Same case: whether the nugget is mandatory on every page (e.g. an about page). Cross-slice note: the blueprint scope claim was captured in slice-B claims (C-L3) and the unit evidence requirement in slice-C claims (CL-51/CL-8) — merged here; no slice reported the cross-file conflict between them.

## R18 — location in first 100 words: unconditional vs local/relevant scope

- kind: contradiction | class: **true** | provenance: cross-file | slices: A18
- Side unconditional: `kit/quickref.md:144` — `| Geo in first 100 words | Location mentioned | Add location reference |` under "Quick Checks (Run Always)"; `SKILL.md:484` — `Strong content: Location in first 100 words, ...` (unconditional quality bar).
- Side scoped: `kit/contracts.md:591` — `- Location in first 100 words of relevant pages` under "#### Local Scope" — local scope only, softened to relevant pages.
- Same case: a national or ecommerce page gets opposite verdicts under the two rules.

## R19 — seo-conversion-blueprint: injected at spawn vs conditional on-demand load

- kind: contradiction | class: **true** | provenance: cross-file (and same-file inside quickref) | slices: A19
- Side injected: `SKILL.md:337-339` — `Required write-time libraries are injected at spawn time: - `libraries/seo-conversion-blueprint.md``; frontmatter `context_loading` units/* targets all list the blueprint (:153-168); `kit/contracts.md:25` — `Libraries are injected automatically by `context_loading``; `quickref.md:18` — `Libraries are injected at spawn time per the `context_loading` bindings`.
- Side on-demand: `quickref.md:63-68` — `Load `libraries/seo-conversion-blueprint.md` when: ... Otherwise, use quickref principles below (no full load needed).`; `quickref.md:274` — `**Default behavior:** Use quickref only. Full library is on-demand.`
- Same case: whether the unit writer must Read the blueprint or receives it injected — quickref:18 and :274 contradict within one file.

## R20 — quickref mini-templates violate the page contract

- kind: contradiction | class: **true** | provenance: cross-file | slices: A20
- Side contract: `contracts.md:284-288` requires `<!-- section: {id} -->` markers + `<!-- METADATA -->`; `contracts.md:269-277` requires frontmatter fields `created, skill, status, business, page_type, slug, route, target_location (service/location)`; `templates.md:10-20` shows the full conformant frontmatter for the same page type.
- Side quickref sketches: `quickref.md:198-202` frontmatter = `page_type: service / slug: [service-slug] / route: /services/[service-slug]/` only; `quickref.md:197-232` and `:236-262` contain zero `<!-- section: -->` markers and zero `<!-- METADATA -->` delimiters.
- Same case: required shape of an emitted page file. note (contract-over-example, D4): quickref mini-templates are abbreviated sketches — recorded for the judge.

## R21 — `### X Section` heading labels vs marker contract (templates.md)

- kind: contradiction | class: **true** | provenance: cross-file + same-file (templates.md mixes both forms) | slices: A21 (C slice recorded the same proposition as a context-only look-alike-table line)
- Side markers: `contracts.md:284` — `**Section markers** — `<!-- section: {id} -->` before each section`; `contracts.md:294` marker on own line before the hero H1 or the section's H2; `contracts.md:323` H2 = `Section headings (one per `<!-- section: -->` block)`; `templates.md:399` repeats the marker rule.
- Side literal H3 labels (templates.md emitted text, no markers): `:140` `### Hero Section`, `:150` `### Location Intro Section`, `:162` `### Services Available Section`, `:176` `### Why [Location] Trusts Us Section`, `:226` `### Hero Section`, `:236` `### Services Overview Section`, `:250` `### Why Choose Us Section`, `:260` `### Service Area Section`, plus the same pattern at `:445,453,465,475,483,493,502,538,546,554,562,570,606,612,620,628,636,676,684,695,704,713,751,791,797,805,817,856,862,873,885`, and `:67` `### Benefits Section`, `:81` `### FAQ Section` inside the service template that otherwise uses markers (:24,:34,:49).
- Same case: how a section boundary is expressed in emitted markdown — either the markers are missing or the H3s are literal rendered labels; both violate contracts.md.

## R22 — inputs.sections null for core-homepage vs wireframes-only authority

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: A22
- Side A: `contracts.md:83` — `  sections: [string] | null   # Required: from IA + content research (null for core-homepage)` — null expected for homepage (matches `core-homepage.md:97` `inputs.sections`: Sections list (null — homepage uses hardcoded structure below)).
- Side B: `extract-unit-specs.md:162` wireframes are `the SINGLE authoritative source for section names and order` and :175 prep HALTs `MISSING_INPUT: wireframes_path` if absent — no homepage exception.
- Same case: whether sections are sourced per-wireframe unconditionally or nulled for core-homepage. Either direction needs evidence (whether homepage wireframes exist) → unsure. Related: R23 (sections provenance) and R15 (sections value shape).

## R23 — inputs.sections provenance: "IA + content research" vs wireframes-only

- kind: contradiction | class: **true** | provenance: cross-file (and same-file contracts.md :83 vs :584) | slices: C11
- Side A: `kit/contracts.md:83` — `  sections: [string] | null   # Required: from IA + content research (null for core-homepage)`; 11 unit files repeat `inputs.sections`: Required sections list (from IA + content research) (e.g. `service-page.md:119`, `commerce-functional.md:115`, `resource-page.md:113`).
- Side B: `extract-unit-specs.md:162` — `# Wireframes are the SINGLE authoritative source for section names and order`; :175 halt on missing wireframes; `kit/contracts.md:584` — `**Section lists come from the wireframe deliverable**, not from this file.`
- Same case: the declared source of the same inputs.sections field — contracts:83 contradicts contracts:584 within the same file, and the 11-unit repetition disagrees with prep's single-authority rule. The null-for-homepage nuance is R22.

## R24 — business.* vs brand.* for all-scope and national/ecommerce units

- kind: contradiction | class: **true** | provenance: cross-file | slices: A23 (unsure), B10 (true), C27 (unsure)
- Side A (business.* required): `contracts.md:209` legal-page required inputs `seo.title`, `business.name`, `business_address`, `contact_email`, `effective_date` (all scopes); `contracts.md:254` hero H1 map core-homepage/about/contact -> `inputs.business.name`; unit required lists `core-about.md:93` `inputs.business.name`, `core-contact.md:92`, `legal-page.md:90`; `contracts.md:104` pins `business.type: PLB | SAB` inside the local block.
- Side B (brand.* emitted): `extract-unit-specs.md:379` — `For national pages (solution, industry, resource, case-study, pricing), use `inputs.brand.*` (not `inputs.business.*`)` — the parenthetical excludes core-*, leaving national core specs unconstrained; national template emits `brand:` `name: "[Brand Name]"` (:399), ecommerce template `name: "[Store/Brand Name]"` (:511), neither emits `business:`; :597 says all three scope templates get the legal fields added to the same shape.
- Same case: which inputs block a national/ecommerce legal-page or core-* spec carries. A national/ecommerce legal-page or about/contact/homepage spec cannot satisfy side A because side B's templates emit no `business:` block.
- note: A23 and C27 classed unsure (templates scope-keyed; whether prep also emits business.* for core units in national/ecommerce projects is not stated anywhere); B10 classed true on the legal-page instance — kept true per merge rule; disagreement noted for the judge. Folded in: extract emits `team.people`/`business.usps` only inside the local template (:305-312) — core-about/core-homepage require them at every scope (see R56).

## R25 — target_word_count: nullable vs optional

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: A24
- Side A: `contracts.md:277` — `target_word_count: [number]  # Optional: from competitor analysis` — Optional means omit.
- Side B: every templates.md frontmatter `target_word_count: [number|null]` (:19, :135, :221); extract templates emit `target_word_count: [number|null]` (:357, :478, :581).
- Same case: a consumer distinguishing absent vs null sees different documents. note: three emit occurrences vs one contract line.

## R26 — business_type vocabulary: SKILL enum vs extract's source vocabulary

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: A25 (unsure), B24 (look-alike)
- Side A: `SKILL.md:35` — `values: [PLB, SAB, B2B, B2C, ECOMMERCE]` for input business_type.
- Side B: `extract-unit-specs.md:122-129` — source business types `(B2B/B2C/B2B2C/D2C)` national, `(B2C/DTC/Marketplace/B2B Commerce)` ecommerce — six labels the handoff enum cannot express.
- Same case: if extract's type list feeds the spec's `business.type` field, its values exceed the input contract.
- note: B24's look-alike argument (A is the handoff enum; B enumerates raw source values before mapping onto the enum — a mapping layer could exist) is recorded; kept unsure since no mapping rule is evidenced.

## R27 — process-steps template is not an ordered list

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: A26
- Side A: `contracts.md:341` and `templates.md:301` — `H3 plus numbered ordered list -> `process-steps``; `contracts.md:342` — `The extractor verifies the emitted pattern against the composition role`.
- Side B: `templates.md:53-63` service-template process-steps section — `### [Step Name]` for step 1 then `**2. [Step Name]**` / `**3. [Step Name]**` — bold paragraphs, not a markdown ordered list; internally non-uniform.
- Same case: required emitted pattern for the process-steps role. Unsure: whether the extractor's check accepts bold-numbered steps needs verifier evidence.

## R28 — SKILL variants declare unit inputs for 6 of 16 unit types

- kind: contradiction | class: **unsure** | provenance: same-file | slices: A27
- Side A: `SKILL.md:51-123` `variants:` declare unit_spec_path/manifest_path/unit_id only for `units/service-page`, `units/location-page`, `units/core-homepage`, `units/core-about`, `units/core-contact`, `units/legal-page`.
- Side B: the subroutine table advertises 10 more unit subroutines (:235-250) all keyed on `unit_spec_path, output_path, manifest_path, unit_id, route`; `contracts.md:370` 16-value unit_type enum.
- Same case: read as exhaustive, the variants leave 10 dispatched unit types without declared required inputs; read as illustrative, no contradiction → unsure.

## R29 — quickref "Unit Type" middle column matches no enum

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: A28
- Side A: `quickref.md:26-58` header `Page Type → Unit Type → Subroutine` with values `core, service, location, legal, solution, industry, resource, case-study, pricing, product, category, guide, comparison, functional`.
- Side B: `contracts.md:370` unit_type enum (`core-homepage … commerce-functional`) — `pricing`, `guide`, `functional`, `core` are not unit_types; `contracts.md:273` page_type enum (service|location|core|legal) — the listed left-column values aren't all page_types either.
- Same case: the middle column matches no declared vocabulary; "family" is a plausible intent → unsure.

## R30 — quickref decision tree omits aliases the mapping table maps (excluded-surface)

- kind: contradiction | class: **unsure** | provenance: excluded-surface | slices: A29
- Side A: `quickref.md:30-58` decision tree maps only `resource-*`, `comparison-*`, `buying-guide-*`, `cart/checkout/*`.
- Side B (excluded surface, quoted for record): `extract-unit-specs.md:614,619-621` — `| resource-*, blog-* | resource-page`, `| buying-guide-*, guide-* | buying-guide`, `| comparison-*, vs-* | comparison-page`, `| cart, checkout, account, wishlist, order-* | commerce-functional`.
- Same case: a `blog-*`, `guide-*`, `vs-*`, `account`, `wishlist`, or `order-*` page has a defined subroutine in the table and no branch in quickref. "80/20 guidance" (quickref.md:10) makes omissions plausibly intentional → unsure.

## R31 — manifest status transitions vs sync behavior

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: B5
- Side A: `contracts.md:380-385` transitions — `pending→in_progress (unit writer starts)`, `in_progress→complete (writer succeeds)`, `in_progress→failed (writer fails)`, `failed→in_progress (retry)`.
- Side B: `subroutines/finalize/sync-manifest.md:40` — `The script ... sets each unit's `status:` to `complete` when its `<output_dir>/<path>` file exists and `pending` otherwise` — performs pending→complete and failed→pending, neither in the table; the table's writer-driven transitions presuppose a writer that touches the manifest (R4).
- Same case: which status changes may occur on a manifest unit during execution. Unsure: the table's actor scope ("unit writer") may intentionally exclude orchestrator-driven sync.

## R32 — CTA location requirement: unconditional vs local-only

- kind: contradiction | class: **true** | provenance: cross-file | slices: B15
- Side A: `subroutines/conversion/cta-vectorization.md:17` — `| `location` | string | Yes | Primary location for this page |` and :81 `- [ ] All CTAs include location reference`; invoked "for every CTA in the content" (:9); `quickref.md:148` `CTA vectorized | Contains service + location` (merge-added occurrence).
- Side B: `contracts.md:537` — `- MUST include location keyword for local pages` (scoped to local, with separate national/ecommerce requirements at :539-540).
- Same case: the subroutine runs for every CTA on every page type; on a national or ecommerce page side A demands a location input and a location reference side B does not require and may not exist.

## R33 — default route places page-section-intelligence after extract-unit-specs, which optionally consumes its output

- kind: contradiction | class: **true** | provenance: cross-file | slices: B16
- Side A: `SKILL.md:200` — default route `[prep/extract-unit-specs, prep/init-manifest, research/competitor-analysis, research/entity-extraction, research/page-section-intelligence, seo/blueprint-application, structure/paragraph-validation, conversion/cta-vectorization]` — psi fifth, executed after extract-unit-specs.
- Side B: `SKILL.md:322-324` — Step 0.7 page-section-intelligence runs before Input Validation (Step 1); `page-section-intelligence.md:57` — `Invoke during Step 0.7 of write-content, after Business Data Discovery (Step 0.5) and before Input Validation (Step 1).`; extract consumes its output via optional input `content_research_path` (:31-32, :77).
- Same case: position of the same subroutine in the default/whole-skill execution order relative to extract-unit-specs and input validation. Under the declared order, content_research_path can never be populated when specs are generated.

## R34 — press-release units do not exist in the unit model

- kind: stale-fact | class: **true** | provenance: same-file | slices: B18
- Side A: `SKILL.md:341` — `- Press-release units also load `libraries/press-release/INDEX.md``; frontmatter `libraries.optional: - libraries/press-release/INDEX.md` (:134).
- Side B (in-skill fact): `contracts.md:370` unit_type enum has no press-release type; the subroutine catalog lists no units/press-* entry (:235-250); no context_loading target loads press-release/INDEX.md for any unit (SKILL.md:141-167).
- Same case: the sentence asserts a unit class that loads the library; nothing in-skill instantiates it. Library file itself exists and is kept per D8 — only the "units load it" claim is stale.

## R35 — business_data_path required for all units vs mandatory only for 8 content types

- kind: contradiction | class: **true** | provenance: cross-file | slices: B19
- Side A: `extract-unit-specs.md:13-14` — `business_data_path` is a required input (unconditional), restated :69.
- Side B: `SKILL.md:312` — `For in-scope content types (`homepage`, `about`, `service-page`, `location-page`, `solution-page`, `industry-page`, `case-study-page`, `resource-page`), `business_data_path` is mandatory.` — implies non-mandatory for the remaining unit types (contact, legal-page, core-pricing, all ecommerce types).
- Same case: for a unit whose type is outside B's list (legal-page, product-page, …), A requires the input and B does not; the prep step cannot both halt for it missing and accept its absence.

## R36 — entity-extraction frontmatter inputs vs body inputs

- kind: contradiction | class: **unsure** | provenance: same-file | slices: B20
- Side A: `subroutines/research/entity-extraction.md:6-14` frontmatter required: output_path, ia_path, wireframes_path.
- Side B: `entity-extraction.md:61-64` body input table: `locations` (required), `services` (required), `user_files_path` (optional); the frontmatter-required trio does not appear.
- Same case: two declarations of the required input set for one subroutine. Unsure: no confirmed consumer reads subroutine frontmatter inputs (inject-context/context-build consume routes and context_loading only; the shape scanner validates field shape, not body agreement).

## R37 — page-section-intelligence frontmatter inputs vs body inputs

- kind: contradiction | class: **unsure** | provenance: same-file | slices: B21
- Side A: `subroutines/research/page-section-intelligence.md:6-14` frontmatter required: output_path, ia_path, wireframes_path.
- Side B: `page-section-intelligence.md:61-70` body requires `business_type`, `page_types`, `ia_pages`; the frontmatter-required trio does not appear.
- Same case: same as R36.

## R38 — missing-sections/violations frontmatter vs body and catalog inputs

- kind: contradiction | class: **unsure** | provenance: same-file (catalog mirror cross-file) | slices: B22
- Side A: `targeted/missing-sections.md:6-20` and `targeted/violations.md:6-20` frontmatter requires output_path, ia_path, wireframes_path, path, spec_path.
- Side B: same files' bodies (:50-55) operate on `path`, `spec_path`, `output_path`, `repair` — `repair` is absent from frontmatter and ia_path/wireframes_path are unused; `SKILL.md:233-234` catalog lists `path, spec_path, output_path, repair`.
- Same case: two declarations of each repair subroutine's input contract. Unsure on the same no-confirmed-consumer ground as R36.

## R39 — manifest schema omissions and the output_dir key

- kind: stale-fact / contradiction (schema drift) | class: **unsure** | provenance: cross-file | slices: B23
- Side A: `kit/contracts.md:355-377` manifest schema lists top-level fields project, created, skill, status, total_units, updated, batching; unit entry fields unit_id, unit_type, path, route, status, batch_id, batch_sequence.
- Side B: `subroutines/prep/init-manifest.md:66` — `blueprint: "[blueprint name from handoff.blueprint]"` (validated required at :206); unit entries carry `spec_path` (:83) and `title` (:85); `subroutines/finalize/sync-manifest.md:40` — script "resolves the output directory from the manifest's `output_dir:` key", a key neither schema nor init-manifest writes.
- Same case: one document defines the manifest schema; others emit or consume fields it does not name. Unsure: the schema does not declare itself closed — extra fields may be tolerated extensions.

## R40 — humanizer rules cited by number vs contract's named rule_ids

- kind: wrong-fact | class: **true** | provenance: cross-file (outside side evidence only) | slices: B13
- Side A: `libraries/humanizer-seo-reconciliation.md` — :17 "Humanizer rule 10", :23 "Humanizer rules 1 and 7", :29 "Humanizer rule 28", :35 "Humanizer rule 8", :41 "Humanizer rule 26", :47 "Humanizer rule 14". File declares it binds `humanizer-contract@2.5.1` (:3).
- Side B (outside fact): `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md:5-17` — the bound contract's rule table is keyed by string `rule_id` (chatbot-artifacts, knowledge-cutoff, em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, formatting-tells, filler-substitutions, voice-and-rhythm); 11 rules, no numbering.
- Same case: both name the rule set of the same bound contract. Even under sequential numbering the cited numbers mis-map (position 10 = filler-substitutions, not rule-of-three phrasing; there is no 14th, 26th or 28th rule).

## R41 — resource-page required fields never produced by prep

- kind: contradiction | class: **true** | provenance: cross-file | slices: C6
- Side A: `units/resource-page.md:146-148` required `inputs.resource_type`, `inputs.topic`, `inputs.key_takeaways` (:135 `inputs.resource_type` is either "pillar" or "spoke"; also `pillar_ref`/`spoke_refs` conditional).
- Side B: `extract-unit-specs.md:465` emits only `resource_topic: "[render-ready display label]"` for resource units; `contracts.md:148` spec field is `resource_topic: string`. grep verified: no `resource_type`, `key_takeaways`, `pillar_ref`, `spoke_refs` in extract-unit-specs.md.
- Same case: prep emits only resource_topic; the unit fails every generated spec with "Missing inputs.resource_type". Prep-produced specs are the only intended input to units.

## R42 — core-contact required fields never produced

- kind: contradiction | class: **true** | provenance: cross-file | slices: C7
- Side A: `units/core-contact.md:94,97,98` required `inputs.phone`, `inputs.hours`, `inputs.service_area` (and `inputs.email` :95).
- Side B: no phone/email/hours/service_area field exists in contracts.md spec fields or extract templates (nearest: `contact_email` legal-only `contracts.md:209,218`; `location_details.phone` location-page-only `contracts.md:113`). grep verified.
- Same case: prep cannot emit the fields; every generated contact spec fails the unit's missing-field check. Contact pages get them from nowhere — no shared read is permitted.

## R43 — core-about required fields never produced

- kind: contradiction | class: **true** | provenance: cross-file | slices: C8
- Side A: `units/core-about.md:97-98` required `inputs.company_history`, `inputs.team_info` (required inputs :89-99).
- Side B: neither field exists in contracts.md spec fields or extract templates (nearest: `team.people` emitted at extract :305-312). grep verified: no `company_history`/`team_info` in extract.
- Same case: prep has no field to populate them; the unit's required-input check cannot pass on generated specs. core-about also requires `inputs.business.name` (:93) — the scope problem is R24.

## R44 — core-homepage required field never produced

- kind: contradiction | class: **true** | provenance: cross-file | slices: C9
- Side A: `units/core-homepage.md:99` `inputs.services`: All services offered (required).
- Side B: no `services` field exists in contracts.md spec fields or extract templates (`location_details.services` is location-page-only, `contracts.md:119`; spec emits business/brand blocks only). grep verified: `services` in extract appears only inside `location_details` (:362-366) and comments.
- Same case: prose-required for the homepage writer but unproducible by prep.

## R45 — brand re-anchoring cadence: every 3 sentences vs every 3 sections

- kind: contradiction | class: **true** | provenance: cross-file | slices: C12
- Side A: `SKILL.md:484` — `brand re-anchoring every 3 sentences` (unconditional "Strong content" bar); `service-page.md:354` — `- [ ] Brand re-anchored every 3 sentences`; `blueprint-application.md:29` — `Re-anchor to brand every 3 sentences using Synonym Ladder` (merge-added occurrence).
- Side B: `industry-page.md:392` and `solution-page.md:421` — `- [ ] Brand re-anchored every 3 sections`; `case-study-page.md:382` — `- [ ] Brand re-anchored in each major section`.
- Same case: SKILL's quality bar is stated unconditionally for all pages yet per-type checklists enforce looser cadences for the same dimension — a solution page satisfying its own checklist can fail the skill's stated bar. note (C12): if SKILL's line is read as local-pages-only, reclass look-alike.
- Related look-alike family: blueprint `:189` `RESET to a Hard Anchor after any emotional sequence of 3+ sentences` is a conditional trigger compatible with the stricter cadence — not a separate row (B25 reasoning folded in).

## R46 — legal-page unit_id "disclaimer" has no producer mapping (excluded-surface)

- kind: contradiction | class: **unsure** | provenance: excluded-surface | slices: C13
- Side A: `units/legal-page.md:88` — `- `unit_id`: "privacy" | "terms" | "disclaimer"`; :129 `- `disclaimer`: General disclaimer, liability limitations`.
- Side B (excluded surface): `extract-unit-specs.md:611` — `| privacy, terms | legal-page | units/legal-page | All |` — disclaimer absent from every row of the mapping table.
- Same case: the unit accepts and branches on a "disclaimer" unit_id that Step 4 can never emit — intended forward coverage or dead branch; dead text stays per D8. Mapping-table side is the sibling leaf's excluded surface (pagetype-forms).

## R47 — required-field list vs required-check drift (per file)

- kind: contradiction | class: **true** | provenance: same-file | slices: C14
- The Input section declares "all required unless noted" while the Step 1 required check omits fields the prose marks required:
  - `service-page.md`: seo.keywords (:115), business.type (:116), business.usps (:117), team.people (:118) prose-required vs check :141-149.
  - `case-study-page.md`: seo.keywords (:111), customer_description (:119) prose-required vs check :143-154.
  - `core-pricing.md`: seo.keywords (:111) prose-required vs check :138-147.
  - `industry-page.md`: brand.usps (:113) prose-required vs check :139-150.
  - `solution-page.md`: brand.usps (:116) prose-required vs check :142-153.
- Same case: within one file the prose declares the field required while the enforcement list silently drops it — a missing field either fails the unit or it does not; the file asserts both. Fields are emitted by prep, so no runtime failure today; the documents disagree on the unit's contract.

## R48 — commerce-functional seo.keywords not required vs common-spec requirement

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: C18
- Side A: `contracts.md:71-74` common spec requires `keywords: [string]` inside `seo` marked `# Required: from meta-mapping.md`.
- Side B: `commerce-functional.md:110-147` Input list and required check contain only seo.title/description; `legal-page.md:88-97` likewise requires only seo.title (no keywords).
- Same case: the contract's common block makes keywords required for every unit type; two units never require it. May be deliberate per-type relaxation ("noindex or thin SEO", commerce-functional.md:433) — reclass look-alike if a per-type override is accepted.

## R49 — legal-page + commerce-functional evidence requirements relaxed vs contract "ALL 12"

- kind: contradiction | class: **true** | provenance: cross-file | slices: C19
- Side A: `contracts.md:500` — `- ALL 12 principles MUST have evidence` with `## SEO Principles Applied` required in every page (`contracts.md:292`, SKILL page-format list); fixed 2-column table `contracts.md:473-497`.
- Side B: `legal-page.md:164-166` — `Apply principles where applicable (entity anchoring, technical hygiene).` — no 12-row mandate; `commerce-functional.md:381` — `**Note:** Not all 12 principles apply equally to functional pages. Mark inapplicable principles as "N/A -- functional page". Principles 3, 5, 10, 11, and 12 should always have evidence.` — and the commerce-functional table adds an `Applicable?` column (:361-379) vs the fixed contract template.
- Same case: the skill's contract requires the full 12-row evidence table on every page; two unit files permit partial tables / different table shape for pages they produce.

## R50 — legal-page required inputs never produced (business_address / contact_email / effective_date)

- kind: contradiction | class: **true** | provenance: cross-file | slices: **cross** (no slice reported it; claims diff between extract/contracts claims (B) and unit claims (C))
- Side A: `contracts.md:209,214-218` legal-page required inputs `seo.title`, `business.name`, `business_address`, `contact_email`, `effective_date` (all scopes); `legal-page.md:90-94` same required list.
- Side B: no extract template emits any of `business_address`, `contact_email`, `effective_date` — grep over extract-unit-specs.md returns 0 occurrences; extract adds only `legal_source`/`legal_source_path` for legal-page units (:597), and `business.name` only inside the local template (:306).
- Same case: a generated legal-page spec can never satisfy the unit's/contract's required fields — every legal-page unit fails its Step 1 check. Sibling of R41-R44 but for the all-scopes legal unit; recorded separately because the fields are absent in all three scope templates, not just the national/ecommerce brand block.

## R51 — H1 canonical-source map does not cover 8 unit types

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: C20
- Side A: `contracts.md:254` — `Hero H1 canonical sources: `service-page` -> `inputs.primary_service`; `location-page` -> `inputs.primary_location`; `solution-page` -> `solution_name`; `industry-page` -> `industry_name`; `resource-page` -> `resource_topic`; `core-homepage` -> `inputs.business.name`; `core-about` -> `inputs.business.name`; `core-contact` -> `inputs.business.name`.`
- Side B: units whose render-ready rules defer to "the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract" but have no H1 mapping: core-pricing (:188), buying-guide (:200), comparison-page, category-page, product-page, case-study-page, commerce-functional, legal-page.
- Same case: each unit defers its hero H1 source to a contract lookup that lacks an entry for 8 of 16 unit types (e.g. core-pricing's hero is "[Value Proposition Headline]" but no canonical source is defined). Gap vs contradiction unclear → unsure.

## R52 — service-page failure reason hardcodes "Missing inputs.seo.title"

- kind: wrong-fact | class: **true** | provenance: same-file | slices: C21
- Side A: `service-page.md:95` — `2. **DO** update manifest (direct dispatch only): `status: failed`, `reason: "Missing inputs.seo.title"`` — hardcodes the seo.title reason for any missing field.
- Side B: `service-page.md:152` — `1. Update manifest (direct dispatch only): `status: failed`, `reason: "Missing [field]"`` — generic wording; the contract template (`contracts.md:57`) also uses "Missing [field]".
- Same case: a missing primary_service reports the wrong field name; the file's two rules give different reason strings for the same failure.

## R53 — internal_links required in spec but absent from core-about and legal-page units

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: C22
- Side A: `contracts.md:84` — `  internal_links:            # Required: from IA` (common fields, all unit types); extract emits internal_links in all three templates (:345, :423, :523).
- Side B: `units/core-about.md` and `units/legal-page.md` never list or use `inputs.internal_links` (no occurrence in either file; core-contact.md:99 and core-homepage.md:100 do list it).
- Same case: the common spec schema makes internal_links mandatory for every unit type; two unit files neither consume nor require it — spec-schema over-reach or unit gap → unsure.

## R54 — commerce-functional unit_id list vs IA slug space (excluded-surface)

- kind: contradiction | class: **unsure** | provenance: excluded-surface | slices: C24
- Side A: `units/commerce-functional.md:109` — `- `unit_id`: Functional page identifier -- one of: "cart", "checkout", "account", "wishlist", "order-tracking"`.
- Side B (excluded surface): `extract-unit-specs.md:620` — `| cart, checkout, account, wishlist, order-* | commerce-functional | units/commerce-functional | Ecommerce |`.
- Same case: prep can map slugs like `order-history` to the unit; the unit's own doc restricts unit_id to five fixed ids — specs for "order-*" pages produce unit_ids the unit's doc calls invalid (though only page_function is actually validated). Mapping-table side is the sibling leaf's excluded surface.

## R55 — unit frontmatter omits unit_id vs SKILL variants (informational)

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: C25
- Side A: `SKILL.md:58-132` inputs.variants add `manifest_path`, `unit_id`, `unit_spec_path` for six units (service-page, location-page, core-homepage, core-about, core-contact, legal-page).
- Side B: unit frontmatter `inputs.required` lists output_path, ia_path, wireframes_path, unit_spec_path, manifest_path but never unit_id (e.g. `service-page.md:9-30`; the unit reads unit_id from the spec).
- Same case: SKILL advertises unit_id as a required dispatch input; the unit file never declares it — could be an aggregator-level input the unit does not consume → unsure.

## R56 — SKILL catalog input pins for core-*/legal units disagree with unit-file inputs

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: **cross** (claims diff: SKILL.md catalog rows vs unit-file input claims — no slice reported it)
- Side A: `SKILL.md:240-242` catalog input pins — core-about: `unit_id, inputs.seo.title, inputs.seo.description, inputs.business.name, inputs.business.usps`; core-contact: `unit_id, inputs.seo.title, inputs.seo.description, inputs.business.name, inputs.sections`; core-homepage: `unit_id, inputs.seo.title, inputs.seo.description, inputs.business.name, inputs.business.usps`; legal-page: `unit_id, inputs.seo.title, inputs.business.name, inputs.business_address, inputs.contact_email`.
- Side B: unit-file required lists differ — core-about also requires team.people, sections, company_history, team_info (:89-99); core-contact also requires phone, email, hours, service_area, internal_links (:89-99); core-homepage also requires team.people, sections, primary_location, services, internal_links (:91-102); legal-page also requires effective_date (:90-94) — the catalog pins are a strict subset and, for core-about/core-homepage, omit team.people/sections/internal_links the units require; the catalog also uses a different input convention than every other units/* row (dispatch inputs `unit_spec_path, output_path, manifest_path, unit_id, route`).
- Same case: two declarations of what each unit consumes. Unsure: the catalog column may be a dispatch-input summary rather than a full contract — but the convention mismatch itself is the drift.

## R57 — commerce-functional noindex claim unsupported

- kind: stale-fact | class: **unsure** | provenance: cross-file | slices: C26
- Side A: `units/commerce-functional.md:166` — `these pages are noindex or thin SEO -- focus on conversion and trust, not keyword density`; :433 — `These pages are noindex or thin SEO`.
- Side B: no statement anywhere assigns noindex to these routes (no claim found in contracts/templates/SKILL).
- Same case: the unit asserts an SEO deployment fact no other surface confirms or supplies; unverifiable from the repo → unsure.

## R58 — 5 pages per wave vs units_per_agent_per_round 8 — look-alike

- kind: — | class: **look-alike** | provenance: same-file | slices: A30
- `SKILL.md:198` `Recommended: 5 pages per wave for optimal performance.` vs `SKILL.md:175` `units_per_agent_per_round: 8`. Different quantities: 5/wave is the concurrent-agent recommendation (matches `parallel_max: 5`, :183); units_per_agent_per_round is the per-agent chunk cap inside a wave.

## R59 — paragraph-validation in default route vs per-unit pass — look-alike

- kind: — | class: **look-alike** | provenance: cross-file | slices: A31
- `SKILL.md:200` default route includes `structure/paragraph-validation`; `contracts.md:463` every unit subroutine MUST apply it with `fix_mode: true`. Whole-skill route execution vs unit-writer inline execution are different invocation modes; :469 `The batch writer inherits it through inline execution` reconciles the two.

## R60 — paragraph word limit 45 vs ~45 — look-alike

- kind: — | class: **look-alike** | provenance: cross-file | slices: A32 (+ claims-diff occurrences)
- `contracts.md:454` `Hard limits (45 words, max 1 long sentence, max 3 sentences)` vs `quickref.md:133,156` `Max ~45 words per paragraph` and units' `No paragraph > 45 words` (e.g. `buying-guide.md:417`, `commerce-functional.md:433`, `core-pricing.md:360`). The authoritative source blueprint §12.1 (:399) itself says `~45 words`; contracts drops the tilde. Cosmetic normalization only.

## R61 — spec field `batch.sequence` vs manifest `batch_sequence` — look-alike

- kind: — | class: **look-alike** | provenance: cross-file | slices: A33
- `contracts.md:375` `    batch_sequence: number   # Required: sequence within batch (0-based)` (manifest schema) vs `extract-unit-specs.md:760-763,776-777` spec `batch: { batch_id, sequence }` 0-based. Different containers (spec batch.sequence vs manifest batch_sequence), both 0-based; names differ by container convention.

## R62 — SKILL "Every page includes" short list vs full contract — look-alike

- kind: — | class: **look-alike** | provenance: cross-file | slices: A34
- `SKILL.md:439-444` "Every page includes: frontmatter page_type/slug/route, required sections, METADATA, SEO table, Handoff Notes" vs `contracts.md:269-288` fuller contract. "Includes" is non-exhaustive; SKILL delegates detail to templates (:439 `See `kit/templates.md` for skeletons.`).

## R63 — "first N words" thresholds (50 vs 100) — look-alike

- kind: — | class: **look-alike** | provenance: cross-file | slices: C-lookalike-table row 1
- category-page.md:362 (50), location-page.md:280 (50), product-page.md:441 (50) vs service-page.md:353 (100) etc.; SKILL.md:484 / contracts.md:591 (100). Different entities per page type (category name vs product name vs location); per-type stricter rule vs general default — not the same case.

## R64 — internal-link minimums (2/3/4/5+) — look-alike

- kind: — | class: **look-alike** | provenance: cross-file | slices: C-lookalike-table row 2
- service-page.md:292 (≥2), location-page.md:245 (≥3), buying-guide.md:351 (≥4), resource-page.md:312 (min 3 spoke / 5+ pillar) vs contract minimums (≥2 local, contracts.md:593; ≥2 national, :598; ≥3 product links in buying guides, :607). Per-type stricter rules satisfying the floor.

## R65 — buying-guide template shows 2 picks vs unit requires 3 — look-alike

- kind: — | class: **look-alike** | provenance: cross-file | slices: C-lookalike-table row 5
- templates.md:808-809 vs buying-guide.md:137. Skeleton is illustrative; the contract (top_picks Min 3, contracts.md:182) and unit agree.

---

## Non-rows recorded (folded or consistent, not numbered)

- `extract-unit-specs.md:465` resource_topic is the only resource field emitted → folded into R41.
- `output_path_pattern` `[content-type]-pages` mismatch is inside R6-R8 evidence rather than a separate row (the concrete dir names are the real sides).
- contracts.md:235 "(manifest) 0" vs SKILL.md:351 counted inside R4.
- Paragraph-validation "medium 16-20 / long 21+" aligns with blueprint 21+ long-sentence trigger — consistent.
- `legal-page.md:166` "Apply principles where applicable" folded into R49.
- templates.md SEO-table elision (:193-198 "| ... | ... |" rows) — template abbreviation, not a proposition conflict; noted under R49's table-shape side.
- product-page step numbering gap (14→16, :421-427) — stylistic, non-candidate.
- Fallback ranges / caps / defaults (claims-B C-R6..R9, C-P4, C-PR1-6, C-J1-4) have no competing in-skill side — claims only.
- competitor-content-metrics.js output `summary.avgWordCount` (:109-116) matches competitor-analysis.md:56 — consistent.
- section-shape-contract.ts maps markdown table → `card-grid` (:54-58) — contracts.md:338 consistent.
- sync-manifest / init-manifest commands match real batch-lane.ts subcommands fit/sync — consistent.
- competitor-analysis script invocation matches the script's real CLI (--urls flag, --help usage text) — consistent.
- `batch-lane.ts` really does read `envelope.output_dir` (:79) — the sync-manifest claim is code-true; the gap is that nothing writes it (R39).
- extract :133 team halt and SKILL.md:316-318 both halt on team — consistent.
- `meta-jargon-prohibitions.json` path cited in contracts.md:572 exists at `.claude/skills/_shared/constants/meta-jargon-prohibitions.json` — consistent.
- Skill catalog tail "Updated manifest entry" counted inside R4; catalog-input drift on core/legal units is R56.
- `humanizer-seo-reconciliation.md` binds `humanizer-contract@2.5.1` — the bound INDEX carries no version string to compare; the numeric-rule citation problem is R40.
- `press-release/INDEX.md` internal claims (claims-B C-PR1-6) have no in-skill competitor — claims only; the stale "press-release units load it" claim is R34.
- Unit frontmatter business_type/business_scope enums match SKILL's enums (claims-C CL-13/CL-14 vs claims-B C-S1/C-S2) — consistent.

## Verification record

Every quoted line above was re-read at the cited file:line on base e612d10ee during this merge (worktree write-content-contradictions-u1). Corrections applied while merging: A13's quickref cites re-anchored to the exact `### N.` lines (:91, :101, :116, :131 — slice-A cited only :81/:111 for principles 2/8); A21's templates cite list re-grepped (drifted entry normalized — the industry `### Hero Section` is at :538, not :540); R1's contract cite kept at :415 (slices alternated :413/:415 — :415 carries the quote). No quote failed verification; no row was reclassed for drift.
