# Scan A — skill spine candidates

Slice: `.claude/skills/write-content/SKILL.md`, `kit/contracts.md`, `kit/quickref.md`, `kit/templates.md`; shared context `subroutines/prep/extract-unit-specs.md`.
Base commit e612d10ee. Paths below are relative to `.claude/skills/write-content/`. Code cites under `.claude/skills/_shared/` are evidence only, not edit targets.

Excluded surfaces (brief-1 §5): no candidate in this slice has a side inside the IA Page Type mapping table (`extract-unit-specs.md:602-620`) or the local-business trigger (`:198`). The mapping table is quoted below only as comparison text where it contradicts an in-slice claim; such rows are marked `excluded-surface`.

## A1 — units_per_agent_per_round: 5 vs 8 — true

Kind: contradiction. Provenance: cross-file. Same situation: the config key `units_per_agent_per_round` ("Context window safety limit") read from parent SKILL.md batching config — one value, four statements.

Side 5 (extract-unit-specs.md:727-729):
```yaml
parallel_max: 5                  # Max concurrent agents (default: 5)
batching:
  units_per_agent_per_round: 5  # Context window safety limit
```
Same file, `:737`: `units_per_agent_per_round = config.units_per_agent_per_round  # 5`

Side 8:
- SKILL.md:175: `    units_per_agent_per_round: 8  # Context window safety limit per round`
- contracts.md:415: `  units_per_agent_per_round: 8  # Context window safety limit`
- extract-unit-specs.md:789 (candidate YAML example): `  units_per_agent_per_round: 8`

Outside evidence (read-only, per D2): `.claude/skills/_shared/scripts/repairs-envelope.ts:42-50` — `resolveUnitsPerBatch` = units_per_batch, else config.units_per_agent_per_round, else 8.

## A2 — total_batches: min() vs ceil() — true

Kind: contradiction. Provenance: cross-file. Same situation: computing `total_batches` written into manifest.yaml and _batch-assignments.yaml.

contracts.md:365-366 (manifest schema): `parallel_max: 5            # Max concurrent forked workers ...` / `  total_batches: number      # Computed: min(total_units, parallel_max)`
contracts.md:417: `  total_batches: number      # Computed: min(total_units, parallel_max)`
contracts.md:433: `1. **Compute batch count:** `min(total_units, parallel_max)``
SKILL.md:174 (comment): `    # batch_count derives from parallel_max`

extract-unit-specs.md:739-740: `# Batch count from units and batch size only (no pool-size cap)` / `total_batches = ceil(total_units / units_per_agent_per_round)`
extract-unit-specs.md:790-791 (consistent example): `  total_units: 50` / `  total_batches: 7` — 50/8 ceil = 7; min(50,5) = 5 would be wrong here.

Code side (evidence): `batch-lane.ts loadDeclaredBatches` caps each batch at `resolveUnitsPerBatch` (context-window cap), not lane count; batches are per-worker chunks. ceil semantics matches code; min() caps batches at 5 and silently over-packs each batch past the context cap.

## A3 — _batch-assignments.yaml `rounds` block — true

Kind: contradiction. Provenance: cross-file. Same situation: schema/content of _batch-assignments(.candidate).yaml.

contracts.md:411-428 schema carries only `config:` and `batches:` — no `rounds:` key.
extract-unit-specs.md:812-815 emits:
```yaml
rounds:
  - round_number: 1
    batch_ids: [1, 2, 3, 4, 5, 6, 7]
    units_in_round: 50
```
Internally wrong on two counts: `batch_ids` lists 7 batches with `parallel_max: 5` (:788, max concurrent agents), and `units_in_round: 50` exceeds the per-round capacity implied by the field's own name (5 agents × 8 units/agent/round = 40, or at minimum 7 batches > 5 concurrent). Code: batch-lane.ts consumes only `assignments.batches`; no reader for `rounds` found in _shared scripts.

## A4 — who writes the manifest — true

Kind: contradiction. Provenance: cross-file. Same situation: unit writer's effect on manifest.yaml during/after execution.

SKILL.md:351: `The writer never touches the manifest. After the round the orchestrator runs `bun .claude/skills/_shared/scripts/batch-lane.ts sync <manifest_path>`, which marks a unit complete when its page file exists and pending otherwise`
contracts.md:235 (tool budget): `| (manifest) | 0 | Orchestrator syncs from disk after the round |`

vs.

contracts.md:57 (failure mode): `3. **DO** set `status: failed` + `reason: "Missing [field]"` in manifest`
SKILL.md subroutine table, every units/* row e.g. :235: `Page file at `[output_path]/buying-guides/[unit_id].md` - Updated manifest entry` (same "Updated manifest entry" tail on :236-249, incl. :240-242, :245)

## A5 — subroutine-table step numbers vs actual Process steps — true (stale-fact)

Kind: stale-fact. Provenance: same-file. Same situation: when a subroutine runs inside the skill's Process.

Subroutine table cells:
- SKILL.md:223 `Invoke during Step 8 of write-content` (cta-vectorization)
- SKILL.md:227 `Invoke during Step 4 of write-content` (competitor-analysis)
- SKILL.md:228 `Invoke during Steps 5-6 of write-content` (entity-extraction)
- SKILL.md:230 `Invoke during Step 7 of write-content` (blueprint-application)
- SKILL.md:231 `Invoke during the Paragraph Validation Pass step (Step Na) of each unit writer subroutine` ("Step Na" — the placeholder was never filled)

Other side: SKILL.md :296-394 defines only Step 0, 0.5, 0.7, and Steps 1-5 (Input Validation, Load Kit Context, Dispatch, Apply Draft-Time Writing Contracts, Write Execution Log). Steps 4, 5-6, 7, 8 as named writing steps do not exist; route position also differs (blueprint-application is default-route entry 6, paragraph-validation entry 7, cta-vectorization entry 8 — SKILL.md:200). The "Step N" column references a defunct numbering; "Step 0.7" (:229) survives because Process still names it.

## A6 — output dir for commerce-functional — true

Kind: contradiction. Provenance: cross-file (also inside SKILL.md). Same situation: directory holding commerce-functional pages under [output_path].

SKILL.md:428: `|-- functional-pages/[slug].md # E-commerce`
vs.
- SKILL.md:238: `Page file at `[output_path]/commerce-functional/[unit_id].md``
- contracts.md:644: `└── commerce-functional/[slug].md  # Ecommerce`
- extract-unit-specs.md:623: `...` and `commerce-functional/` (verbatim: "use the canonical output directory for the selected `unit_type`: ... and `commerce-functional/`.")

## A7 — output dir for buying-guide — true

Kind: contradiction. Provenance: cross-file (also inside SKILL.md).

SKILL.md:426: `|-- guide-pages/[slug].md      # E-commerce`
vs.
- SKILL.md:235: `Page file at `[output_path]/buying-guides/[unit_id].md``
- contracts.md:642: `├── buying-guides/[slug].md        # Ecommerce`
- extract-unit-specs.md:623: `buying-guides/` in the canonical-dir list.

## A8 — output dir for core-pricing — true

Kind: contradiction. Provenance: cross-file (SKILL internal + extract).

SKILL.md:243 (units/core-pricing row): `Page file at `[output_path]/core-pages/pricing.md``
vs.
- contracts.md:639: `├── pricing-pages/[slug].md        # National`
- extract-unit-specs.md:623: `pricing-pages/` for `core-pricing`
- SKILL.md:429: `|-- core-pages/[slug].md       # All scopes` — would cover `core-pages/pricing.md` (consistent with SKILL:243, contradicting the pricing-pages side); the SKILL tree omits pricing-pages entirely.

## A9 — output_path_pattern vs actual dirs — unsure

Kind: contradiction. Provenance: cross-file. Same situation: shape of the deliverable path.

SKILL.md:185: `output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/[content-type]-pages/[slug].md"`
vs. the actual directory set in contracts.md:630-644 and extract-unit-specs.md:623: `buying-guides/` and `commerce-functional/` are not `[content-type]-pages` for any obvious content-type token, and `pricing-pages` for unit_type `core-pricing` matches only if the token is the page type, not the unit_type. Class unsure: the pattern may intend "page-type segment" loosely; it cannot generate at least two real directories.

## A10 — frontmatter page_type enum vs template values — true

Kind: contradiction. Provenance: cross-file. Same situation: legal values of the artifact's frontmatter `page_type` field.

contracts.md:273: `page_type: "[type]"          # Required: service | location | core | legal`
vs. templates.md emitted values: `page_type: solution` (:438), `page_type: industry` (:531), `page_type: resource` (:599), `page_type: product` (:669), `page_type: category` (:744), `page_type: buying-guide` (:784), `page_type: comparison` (:849). Seven values outside the contract's four-value enum. Shared-context comment extract-unit-specs.md:101 lists IA page types "(service, location, core, legal)" — same four-value vocabulary, also contradicted by the mapping table producing solution/industry/etc. pages.

## A11 — principle 2 name — true

Kind: contradiction. Provenance: cross-file. Same situation: the required label of principle 2 in the 12-row SEO evidence table vs the principle list.

SKILL.md:361: `2. Vector Space & Semantic Clustering`
vs.
- contracts.md:483: `| 2. Vector Space & Semantic Embeddings | "[Quoted example]" |`
- quickref.md:81: `### 2. Vector Space & Semantic Embeddings`
- templates.md:102: `| 2. Vector Space & Semantic Embeddings | "[quote]" |`

Corroborating canonical source (other slice's file, evidence only): libraries/seo-conversion-blueprint.md:48 `## 2. Vector Space & Semantic Clustering` and :543 summary table.

## A12 — principle 8 name — true

Kind: contradiction. Provenance: cross-file.

SKILL.md:367: `8. Definition Nugget`
vs.
- contracts.md:489: `| 8. Citation Nugget | "[Quoted example]" |`
- quickref.md:111: `### 8. Citation Nugget (One Per Page)`
- templates.md:108: `| 8. Citation Nugget | "[quote]" |`

Corroborating: libraries/seo-conversion-blueprint.md:249 `## 8. Definition Nugget (For AI Overviews)`.

## A13 — minor label drift, principles 4/6/9/12 — true

Kind: contradiction (same numbered rows, different labels). Provenance: cross-file.

SKILL.md:363, :365, :368, :371: `4. Trojan Horse Strategy` / `6. Russian Doll Logic` / `9. Double Duty Rule` / `12. Paragraph Structure & Readability`
vs. contracts.md:485, :487, :490, :493 and templates.md:104, :106, :109, :112: `4. Trojan Horse` / `6. Russian Doll` / `9. Double Duty` / `12. Paragraph Structure`.
Blueprint summary (evidence): :547 `Trojan Horse Strategy`, :548 `Russian Doll Logic`, :550 `The Double Duty Rule`, :553 `Paragraph Structure (The Chunking Protocol)`. Recorded separately from A11/A12: these are suffix drops, not vocabulary clashes; the judge may still weigh byte-stable evidence-table impact.

## A14 — inputs.seo.keywords shape — true

Kind: contradiction. Provenance: cross-file. Same situation: shape of the `keywords` field written into generated unit specs and read by unit writers.

contracts.md:74: `    keywords: [string]       # Target keywords` — flat list.
vs. extract-unit-specs.md:300-302:
```yaml
    keywords:
      primary: "[primary keyword]"
      secondary: ["[kw1]", "[kw2]"]
```
(repeated identically at :393-395, :504-507). Same file, :152 builds it flat: `"keywords": [row.primary_kw] + row.secondary_kws` — extract-unit-specs.md also contradicts itself.

## A15 — sections values: kebab ids vs Title strings — true

Kind: contradiction. Provenance: cross-file (and within extract-unit-specs.md). Same situation: what strings populate `inputs.sections[]` in unit specs.

extract-unit-specs.md:166-172: sections come from `wireframe_file.parse_sections_list()  # Ordered list of kebab-case IDs` (example: `["hero", "service-intro", "process-steps", "benefits", "faq", "cta-banner"]`); wireframes are "the SINGLE authoritative source for section names and order" (:162).
contracts.md:294: marker `{id}` is `the kebab-case section identifier from the wireframe`.
vs. extract-unit-specs.md spec bodies: :332-337 `  sections:
    - "Hero Section"
    - "Service Intro Section"
    - "Process Section"
    - "Benefits Section"
    - "FAQ Section"`; :417-420 `"Hero Section"/"Solution Overview Section"/"Features Section"`; :518-520 `"Product Title"/"Product Description Section"/"Specifications Table Section"`. These are Title-case display strings that cannot serve as `<!-- section: {id} -->` values. Same-file conflict between its own Step 2.6 pipeline and its Step 3 examples.

## A16 — extract writes manifest it says does not exist — true

Kind: contradiction. Provenance: same-file.

extract-unit-specs.md:820: `Update the manifest at `[output_path]/manifest.yaml` to include batching metadata:` (Step 8.6)
vs.
- extract-unit-specs.md:784: `prep/init-manifest` runs the `batch-lane.ts fit` check on it after the manifest is written`
- extract-unit-specs.md:873: `_batch-assignments.candidate.yaml` left for the `prep/init-manifest` `batch-lane.ts fit` check (not run here — the manifest does not exist yet)`
- SKILL.md:347 order: `prep/init-manifest` → Initialize manifest with pending units` runs after extract; SKILL.md:226 init-manifest creates the manifest.

## A17 — citation nugget on every page — true

Kind: contradiction. Provenance: cross-file (one side outside slice = seed-candidate per D2). Same situation: whether the nugget is mandatory on every page (e.g. an about page).

quickref.md:146: `| Citation Nugget | Exactly 1 per page | Add or remove as needed |` under "Quick Checks (Run Always)"; quickref.md:179 `ONE citation nugget for primary term only.`
vs. libraries/seo-conversion-blueprint.md:549 (evidence quote, other slice owns the file): `Write one 40-60 word factual definition for the primary term after the main H2. Use on service/location pages; skip on about pages and hero sections.` SKILL.md:484-486 lists nuggets only as a weak-content anti-pattern, no requirement either way.

## A18 — geo-in-first-100-words scope — true

Kind: contradiction. Provenance: cross-file. Same situation: whether a location mention in the first 100 words is required on every page or only relevant (local) pages.

quickref.md:144: `| Geo in first 100 words | Location mentioned | Add location reference |` under "Quick Checks (Run Always)" — unconditional.
vs. contracts.md:590-591 under "#### Local Scope": `- Location in first 100 words of relevant pages` — scoped to local and softened to relevant pages. For a national/ecommerce page the two rules give different verdicts.

## A19 — seo-conversion-blueprint: injected vs on-demand — true

Kind: contradiction. Provenance: cross-file. Same situation: whether the unit writer should/must Read the blueprint library or receives it automatically.

SKILL.md:337-339: `Required write-time libraries are injected at spawn time:
- `libraries/seo-conversion-blueprint.md``; frontmatter context_loading units/* targets all list the blueprint (:153-168). contracts.md:25: `Libraries are injected automatically by `context_loading``.
vs. quickref.md:63-68 `Load `libraries/seo-conversion-blueprint.md` when: ... Otherwise, use quickref principles below (no full load needed).` and :274 `**Default behavior:** Use quickref only. Full library is on-demand.` — instructs writers to conditionally Read a file that is either already injected (units) or unconditionally a "Required" library (:14-16). quickref.md:18 (`injected at spawn time per the context_loading bindings`) contradicts :274 within the same file.

## A20 — quickref mini-templates violate page contract — true

Kind: contradiction. Provenance: cross-file. Same situation: required shape of an emitted page file.

contracts.md:284-288 requires `<!-- section: {id} -->` markers, `<!-- METADATA -->`, and contracts.md:269-277 requires frontmatter fields `created, skill, status, business, page_type, slug, route, target_location (service/location)`.
vs. quickref.md:198-202 frontmatter = `page_type: service / slug: [service-slug] / route: /services/[service-slug]/` only; quickref.md:197-232 and :236-262 contain zero `<!-- section: -->` markers and zero `<!-- METADATA -->` delimiters — sections end straight into `## SEO Principles Applied`. templates.md:10-20 shows the full conformant frontmatter for the same page type, confirming the omission is real, not a different convention. (Quickref templates are abbreviated sketches — recorded as contract-over-example per D4.)

## A21 — `### X Section` heading labels vs marker contract — true

Kind: contradiction. Provenance: cross-file + same-file (templates.md mixes both forms). Same situation: how a section boundary is expressed in emitted markdown.

contracts.md:284: `**Section markers** — `<!-- section: {id} -->` before each section`; contracts.md:294 marker before `the hero H1 or the section's H2 heading`; contracts.md:323 H2 = `Section headings (one per `<!-- section: -->` block)`. templates.md:399 repeats the rule.
vs. templates.md emitted text: `### Hero Section` (:140), `### Location Intro Section` (:150), `### Services Available Section` (:162), `### Why [Location] Trusts Us Section` (:176), `### Hero Section` (:226), `### Services Overview Section` (:236), `### Why Choose Us Section` (:250), `### Service Area Section` (:260), and the same pattern in national/ecommerce templates (:445, :453, :465, :475, :483, :493, :502, :540, :546, :554, :562, :570, :606, :612, :620, :628, :636, :676, :684, :695, :704, :713, :751, :791, :797, :805, :817, :856, :862, :873, :885) plus `### Benefits Section` (:67) and `### FAQ Section` (:81) in the service template that otherwise uses markers — all without `<!-- section: -->` and as H3s where the contract expects an H2 section heading. Either the markers are missing or the H3s are literal rendered labels; both violate contracts.md.

## A22 — inputs.sections null for core-homepage vs wireframe source — unsure

Kind: contradiction. Provenance: cross-file.

contracts.md:83: `  sections: [string] | null   # Required: from IA + content research (null for core-homepage)`
vs. extract-unit-specs.md:162/175: wireframes are `the SINGLE authoritative source for section names and order` and prep HALTs `MISSING_INPUT: wireframes_path` if absent — no homepage exception; a homepage wireframe would supply sections, making the contract's `null` prescription wrong, or wireframes never cover homepage, making the halt comment incomplete. Either direction needs evidence (whether homepage wireframes exist).

## A23 — inputs.business vs inputs.brand for core pages under national scope — unsure

Kind: contradiction. Provenance: cross-file. Same situation: which inputs block a national-scope core-about/core-homepage/core-contact spec carries.

contracts.md:104 pins `business.type: PLB | SAB` inside the local block; national/ecommerce blocks use `brand.*` (:121, :165); no contract block covers core-about/core-homepage/core-contact. contracts.md:254 hero H1 sources: `core-homepage` -> `inputs.business.name`, `core-about`/`core-contact` -> `inputs.business.name` — assumes `business.*` exists for national core pages too.
vs. extract-unit-specs.md:379: `For national pages (solution, industry, resource, case-study, pricing), use `inputs.brand.*` (not `inputs.business.*`)` — the parenthetical excludes core-*, leaving national core specs unconstrained either way, while :305-307 local template's `business.type: "PLB" # or SAB` cannot express a B2B homepage. Underdetermined → unsure.

## A24 — target_word_count: nullable vs optional — unsure

Kind: contradiction. Provenance: cross-file.

contracts.md:277: `target_word_count: [number]  # Optional: from competitor analysis` — Optional means omit.
vs. every templates.md frontmatter: `target_word_count: [number|null]` (:19, :135, :221) — emits the key with null. A consumer distinguishing absent vs null sees different documents.

## A25 — business_type vocabulary — unsure

Kind: contradiction. Provenance: cross-file.

SKILL.md:35 enum: `values: [PLB, SAB, B2B, B2C, ECOMMERCE]`
vs. extract-unit-specs.md:122-129 business types `(B2B/B2C/B2B2C/D2C)` national, `(B2C/DTC/Marketplace/B2B Commerce)` ecommerce — 6 labels the handoff enum cannot express. If extract's type list feeds the spec's `business.type` field, its values exceed the input contract.

## A26 — process-steps template is not an ordered list — unsure

Kind: contradiction. Provenance: cross-file.

contracts.md:341 and templates.md:301: `H3 plus numbered ordered list -> `process-steps``; contracts.md:342 `The extractor verifies the emitted pattern against the composition role`.
vs. templates.md:53-63 service-template process-steps section: `### [Step Name]` for step 1 then `**2. [Step Name]**` / `**3. [Step Name]**` — bold paragraphs, not a markdown ordered list, and internally non-uniform (first step an H3, rest bold). Whether the extractor's check accepts bold-numbered steps needs verifier evidence.

## A27 — frontmatter variants cover 6 of 16 unit types — unsure

Kind: contradiction. Provenance: same-file.

SKILL.md:51-123 `variants:` declare unit_spec_path/manifest_path/unit_id requirements only for `units/service-page, units/location-page, units/core-homepage, units/core-about, units/core-contact, units/legal-page`.
vs. the subroutine table advertising 10 more unit subroutines (:235-250) all keyed on `unit_spec_path, output_path, manifest_path, unit_id, route` and contracts.md:370's 16-value unit_type enum. Read as exhaustive, the variants leave 10 dispatched unit types without declared required inputs; read as illustrative, no contradiction.

## A28 — quickref "Unit Type" middle column vs enums — unsure

Kind: contradiction. Provenance: cross-file.

quickref.md:26-58 header `Page Type → Unit Type → Subroutine` with values `core, service, location, legal, solution, industry, resource, case-study, pricing, product, category, guide, comparison, functional`.
vs. contracts.md:370 unit_type enum (`core-homepage … commerce-functional`) — `pricing`, `guide`, `functional`, `core` are not unit_types — and contracts.md:273 page_type enum (service|location|core|legal) — `solution`, `industry`, `resource`, `case-study`, `pricing`, `product`, `category`, `guide`, `comparison`, `functional` are not page_types. The column matches no declared vocabulary; "family" is a plausible intent → unsure.

## A29 — quickref tree omits aliases the mapping table maps — unsure (excluded-surface side)

Kind: contradiction. Provenance: cross-file, excluded-surface (mapping-table side is sibling-owned per D1/D2).

quickref.md decision tree (:30-58) maps only `resource-*`, `comparison-*`, `buying-guide-*`, `cart/checkout/*`.
vs. extract-unit-specs.md:614, :619-621 (excluded surface, quoted for record): `| resource-*, blog-* | resource-page`, `| buying-guide-*, guide-* | buying-guide`, `| comparison-*, vs-* | comparison-page`, `| cart, checkout, account, wishlist, order-* | commerce-functional`. A `blog-*`, `guide-*`, `vs-*`, `account`, `wishlist`, or `order-*` page has a defined subroutine in the table and no branch in quickref. "80/20 guidance" (quickref.md:10) makes omissions plausibly intentional → unsure.

## A30 — recommended wave size vs per-round capacity — look-alike

Kind: contradiction. Provenance: same-file.

SKILL.md:198: `Recommended: 5 pages per wave for optimal performance.`
SKILL.md:175: `units_per_agent_per_round: 8`.
Look-alike: "5 pages per wave" is the concurrent-agent recommendation (matches `parallel_max: 5`, :183); `units_per_agent_per_round` is the per-agent chunk cap inside a wave. Different quantities.

## A31 — paragraph-validation in default route vs per-unit pass — look-alike

Kind: contradiction. Provenance: cross-file.

SKILL.md:200 default route includes `structure/paragraph-validation`; contracts.md:463 `every unit subroutine MUST apply `structure/paragraph-validation` with `fix_mode: true``.
Look-alike: whole-skill route execution vs unit-writer inline execution are different invocation modes; :469 `The batch writer inherits it through inline execution` reconciles the two.

## A32 — paragraph word limit 45 vs ~45 — look-alike

Kind: contradiction. Provenance: cross-file.

contracts.md:454: `Hard limits (45 words, max 1 long sentence, max 3 sentences)` (its own summary of blueprint §12)
quickref.md:133, :156: `Max ~45 words per paragraph`
Look-alike: the authoritative source (blueprint §12.1, :399) itself says `~45 words`; contracts' "45 words" parenthetical just drops the tilde. Not worth a "contradiction" fix — flag for the merge to decide if it wants a cosmetic normalization; classed look-alike so no file changes here.

## A33 — spec field `batch.sequence` vs manifest `batch_sequence` — look-alike

Kind: contradiction. Provenance: cross-file.

contracts.md:375: `    batch_sequence: number   # Required: sequence within batch (0-based)` (manifest schema)
extract-unit-specs.md:760-763, :776-777: `"batch_id": batch_id, "sequence": batch_sequence` / `batch:\n  batch_id: 3\n  sequence: 2` (unit spec schema)
Look-alike: different files' schemas (spec `batch.sequence` vs manifest `batch_sequence`); both 0-based, names differ by container convention. Renaming would churn for nothing.

## A34 — SKILL "Every page includes" short list vs full contract — look-alike

Kind: contradiction. Provenance: cross-file.

SKILL.md:439-444: `Every page includes:
- YAML frontmatter with page_type, slug, route
- Required sections per page type
- `<!-- METADATA -->` delimiter ...`
contracts.md:269-288: fuller frontmatter + section-marker requirements.
Look-alike: "includes" is non-exhaustive; SKILL delegates detail to kit/templates.md at :439 (`See `kit/templates.md` for skeletons.`).

## Row index

| row | proposition | class | kind |
|-----|-------------|-------|------|
| A1 | units_per_agent_per_round 5 vs 8 | true | contradiction |
| A2 | total_batches min vs ceil | true | contradiction |
| A3 | assignments rounds block | true | contradiction |
| A4 | manifest writer | true | contradiction |
| A5 | stale subroutine step numbers | true | stale-fact |
| A6 | commerce-functional dir name | true | contradiction |
| A7 | buying-guide dir name | true | contradiction |
| A8 | core-pricing dir name | true | contradiction |
| A9 | output_path_pattern can't generate dirs | unsure | contradiction |
| A10 | page_type enum vs template values | true | contradiction |
| A11 | principle 2 name | true | contradiction |
| A12 | principle 8 name | true | contradiction |
| A13 | principle label drift 4/6/9/12 | true | contradiction |
| A14 | seo.keywords shape | true | contradiction |
| A15 | sections id vs title strings | true | contradiction |
| A16 | extract writes nonexistent manifest | true | contradiction |
| A17 | nugget required every page | true | contradiction (one side in libraries/ = seed) |
| A18 | geo-100-words scope | true | contradiction |
| A19 | blueprint library injected vs on-demand | true | contradiction |
| A20 | quickref mini-templates violate contract | true | contradiction |
| A21 | ### X Section labels vs markers | true | contradiction |
| A22 | sections null for core-homepage | unsure | contradiction |
| A23 | business vs brand for national core | unsure | contradiction |
| A24 | target_word_count null vs optional | unsure | contradiction |
| A25 | business_type vocabulary | unsure | contradiction |
| A26 | process-steps not an ordered list | unsure | contradiction |
| A27 | variants cover 6 of 16 unit types | unsure | contradiction |
| A28 | quickref middle column matches no enum | unsure | contradiction |
| A29 | quickref tree omits mapped aliases | unsure | contradiction (excluded-surface side) |
| A30 | 5 pages/wave vs 8 units/round | look-alike | — |
| A31 | paragraph-validation route vs per-unit | look-alike | — |
| A32 | 45 vs ~45 words | look-alike | — |
| A33 | batch.sequence vs batch_sequence | look-alike | — |
| A34 | "every page includes" short list | look-alike | — |

22 true, 7 unsure, 5 look-alike = 34 candidates.
