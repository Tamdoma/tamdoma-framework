# evidence.md — deciding evidence for scan.md true rows

Leaf: write-content-contradictions. Base: e612d10ee (worktree write-content-contradictions-u2, same base tree).
Path root for in-skill cites: `.claude/skills/write-content/`. Outside cites are repo-relative.
Evidence order per D4: code that reads/enforces → test asserting → confirmed same-field consumer → dated outside source → computation. No stale-fact true row needed a dated outside source; R5 and R34 resolve on in-repo surfaces.

| row | chosen_side | evidence_class |
|---|---|---|
| R1 | B (8) | code |
| R2 | ceil | code |
| R3 | A (schema, no rounds) | code |
| R4 | B (orchestrator syncs) | code |
| R5 | none | none |
| R6 | commerce-functional | consumer |
| R7 | buying-guides | consumer |
| R8 | pricing-pages | consumer |
| R10 | none | none |
| R11 | none | none |
| R12 | none | none |
| R13 | none | none |
| R14 | flat | code |
| R15 | kebab | code |
| R16 | B (manifest does not exist yet) | code |
| R17 | A (every page) | consumer |
| R18 | A (unconditional) | consumer |
| R19 | injected | consumer |
| R20 | contract | consumer |
| R21 | markers | code |
| R23 | wireframes-only | consumer |
| R24 | none | none |
| R32 | A (unconditional) | consumer |
| R33 | B (Step 0.7 before validation/extract) | consumer |
| R34 | B (no press-release units) | consumer |
| R35 | none | none |
| R40 | B (rule_id names) | consumer |
| R41 | none | none |
| R42 | none | none |
| R43 | none | none |
| R44 | none | none |
| R45 | A (every 3 sentences) | consumer |
| R47 | none | none |
| R49 | A (all 12) | consumer |
| R50 | none | none |
| R52 | none | none |

No true row carries provenance excluded-surface or outside-skill-side, so no fix-owner tag applies. R40 is the only row with a side outside the skill; per D2 that outside surface is read-only evidence and the row is noted for the report seed-candidate list.

---

## R1 — units_per_agent_per_round: 5 vs 8

- chosen_side: B (8)
- evidence_class: code
- evidence: `.claude/skills/_shared/scripts/repairs-envelope.ts:42-48` —
~~~
// units_per_batch, else config.units_per_agent_per_round, else 8.
export const resolveUnitsPerBatch = (envelope: Unit): number => {
  const config: Unit = isRecord(envelope.config) ? envelope.config : {};
  const raw = jqTruthy(envelope.units_per_batch)
    ? envelope.units_per_batch
    : jqTruthy(config.units_per_agent_per_round)
      ? config.units_per_agent_per_round
      : 8;
~~~
Imported by `batch-lane.ts:34` and applied at `:228` (`const cap = resolveUnitsPerBatch(manifest);`).
- notes: the executed fallback is 8, matching SKILL.md:175, contracts.md:415 and extract :789. The losing side (5) appears only in extract-unit-specs step-8 comments/examples. Outside surface is read-only per D2.

## R2 — total_batches formula

- chosen_side: ceil (total_batches = ceil(total_units / units_per_agent_per_round))
- evidence_class: code
- evidence: `batch-lane.ts:228` `const cap = resolveUnitsPerBatch(manifest);` feeds `validatePartition(units, batches, cap, outdirRel)` (:238), which caps each batch at `cap` units and rejects unmatched/dangling unit_ids (:90-116) — batch count derives from unit count ÷ cap, never from `parallel_max`. `parallel_max` is read only as worker pool capacity: `batch-lane.ts:192-206` (`workerPoolCapacity` matches SKILL.md model/effort to a `batch-slot-pool.json` group capacity; sonnet/high capacity = 5). The `repair` path synthesizes batches by chunking units at the cap (:426-451).
- notes: `min(total_units, parallel_max)` would produce 5 batches of 10 over an 8-unit cap. ceil matches the executed partition rule and the extract example (50 units → 7).

## R3 — rounds: block in _batch-assignments

- chosen_side: A (schema side: config + batches only)
- evidence_class: code
- evidence: `batch-lane.ts:230-236` —
~~~
const rawBatches = assignments.batches;
if (!Array.isArray(rawBatches)) fail('assignments file has no batches: array');
const batches: Batch[] = (rawBatches as unknown[]).map((b) => { batch_id, unit_ids, batch_type });
~~~
No reader touches `rounds` anywhere in `_shared/scripts`.
- notes: the emitted `rounds:` block (extract-unit-specs.md:812-815) is dead payload; it is also self-inconsistent (7 batch_ids under parallel_max 5; units_in_round 50 > 5×8 capacity). Fix removes the block from the example.

## R4 — who writes per-unit status

- chosen_side: B (batch workers never touch the manifest; orchestrator syncs)
- evidence_class: code
- evidence: `batch-lane.ts:484-517` — the `sync` subcommand rewrites each manifest unit `status:` line by file existence:
~~~
const status = unitpath !== '' && fileExists(outdirAbs + '/' + unitpath) ? 'complete' : 'pending';
return '  status: ' + status;
~~~
then `writeFileSync(mAbs, out.join('\n'))`. SKILL.md:351 documents exactly this flow.
- notes: all 16 unit files already scope manifest writes to "direct dispatch only". Losing side: contracts.md:36 (unqualified required read), contracts.md:57 (unqualified `DO set status: failed`), init-manifest.md:219 — they lack the batch-mode qualifier the code implements.

## R5 — subroutine step numbers vs Process steps

- chosen_side: none
- evidence_class: none
- evidence: none. The "Invoke during Step N" annotations are prose with no reader: `grep -rn "Step [0-9]" .claude/hooks/ .claude/skills/_shared/scripts/` returns no consumer; parallel-execution-mandate.test.ts mentions these subroutines only at :481 (`handoffSubroutines` membership), not step order.
- notes: SKILL.md:296-390 defines Steps 0/0.5/0.7/1-5 and no Steps 6-8, so the annotations are provably stale labels, but which replacement wording is correct is a prose decision with no executed contract — judge row.

## R6 — commerce-functional directory

- chosen_side: commerce-functional/
- evidence_class: consumer
- evidence: `.claude/skills/test-content-quality/scripts/content-depth-core.ts:99` — `['commerce-functional', 'commerce-functional']` in `OUTPUT_DIRECTORY_UNIT_TYPES`; mirrored by test writer `test/run-fixtures.ts:125` and fixture `commerce-functional/cart.md` (:379). In-skill agreement: extract-unit-specs.md:623, init-manifest.md:136, contracts.md:644, commerce-functional.md:408.
- notes: `functional-pages/` (SKILL.md:428) is the lone outlier; no reader resolves it.

## R7 — buying-guide directory

- chosen_side: buying-guides/
- evidence_class: consumer
- evidence: `content-depth-core.ts:97` — `['buying-guides', 'buying-guide']`; `run-fixtures.ts:123` and fixture `buying-guides/widgets.md` (:377). In-skill agreement: SKILL.md:235, contracts.md:642, extract-unit-specs.md:623, init-manifest.md:134, buying-guide.md:423.
- notes: `guide-pages/` (SKILL.md:426) is the lone outlier.

## R8 — core-pricing directory

- chosen_side: pricing-pages/
- evidence_class: consumer
- evidence: `content-depth-core.ts:94` — `['pricing-pages', 'core-pricing']` (canonical directory→unit map); `run-fixtures.ts:120` and fixture `pricing-pages/plans.md` (:374). Producer authority agrees: extract-unit-specs.md:623 (`pricing-pages/` for `core-pricing`), init-manifest.md:129, contracts.md:639.
- notes: partial validity for the loser — `inferCoreUnitType` (:274-283) also maps stem `pricing` under `core-pages/` to core-pricing, so core-pages/pricing.md still resolves; SKILL.md:243 and core-pricing.md:366 emit that path. The canonical map plus the whole spec/dir pipeline (output_relpath→manifest.path→sync file check) use pricing-pages; fix aligns SKILL.md:243 and core-pricing.md to it.

## R10 — page_type enum vs template values

- chosen_side: none
- evidence_class: none
- evidence: no reader validates the page_type vocabulary. `extract-template-family.ts:531-533` reads `frontmatter.page_type` only to compare against a composition `templateType` (`typeof frontmatter.page_type === 'string' ? frontmatter.page_type.toLowerCase() : ''`); the comparison accepts any string. The audit rule (writing.md:22-24) requires only field presence, not values.
- notes: the four-value enum is provably incomplete against emitted values, but widening the enum vs narrowing the templates is a contract decision — judge row.

## R11 — principle 2 name (Clustering vs Embeddings)

- chosen_side: none
- evidence_class: none
- evidence: no code or test reads principle labels (`grep -rn "Semantic Embeddings|Semantic Clustering" --include='*.ts'` → no hits). Weak authority pointer: canonical blueprint `libraries/seo-conversion-blueprint.md:48` `## 2. Vector Space & Semantic Clustering` and shared source manual `_shared/libraries/seo-conversion-manual.md:24` `2. **Semantic clustering**` both favor Clustering, but neither is an executed consumer.
- notes: judge row; the manual/blueprint pairing is the only directional signal.

## R12 — principle 8 name (Definition Nugget vs Citation Nugget)

- chosen_side: none
- evidence_class: none
- evidence: consumer evidence exists on both sides, cancelling out. Citation Nugget: `test-audit-deliverable/libraries/rules/writing.md:39-40` — `### Citation Nugget` / `**Rule:** Exactly ONE Citation Nugget per page (40-60 words, purely factual)`. Definition Nugget: the principle's own definition `libraries/seo-conversion-blueprint.md:249` `## 8. Definition Nugget (For AI Overviews)` plus shared manual `seo-conversion-manual.md:33` — `8. **Definition nugget** — one 40-60 word factual definition right after the primary H2`.
- notes: audit binds the Citation label; the principle's own definition file and source manual bind Definition. No code parses either string — judge row with contract-over-example recorded.

## R13 — minor label drift (principles 4, 6, 9, 12)

- chosen_side: none
- evidence_class: none
- evidence: no consumer of label strings (`grep -rn "Trojan Horse|Russian Doll|Double Duty" --include='*.ts'` → no hits). The audit rule checks only that the table has 12 rows (writing.md:9-11).
- notes: naming consistency between blueprint headings and evidence-table rows — judge row.

## R14 — inputs.seo.keywords shape

- chosen_side: flat (keywords: [string])
- evidence_class: code
- evidence: producer pipeline `extract-unit-specs.md:146-152` —
~~~
seo_lookup[row.route] = {
    "title": row.seo_title,
    "description": row.meta_description,
    "keywords": [row.primary_kw] + row.secondary_kws
}
~~~
builds a flat list; the spec schema it feeds declares the same: `contracts.md:74` `keywords: [string]       # Target keywords`. No consumer parses the map shape.
- notes: the losing side is the three emitted-template examples (extract :300-302, :393-395, :504-507) showing {primary, secondary} — example-vs-contract; fix aligns the examples to the flat list.

## R15 — inputs.sections values (kebab vs Title-Case)

- chosen_side: kebab (kebab-case IDs)
- evidence_class: code
- evidence: `.claude/skills/_shared/constants/section-markers.json` — `"pattern_regex": "^<!-- section: ([a-z0-9-]+) -->$"`, `"id_format": "lowercase-kebab-case"`, `"IDs come from wireframe definitions."`; consumed by `extract-template-family.ts:34` (`const SECTION_START = new RegExp(MARKERS.pattern_regex);`). Extract builds sections as kebab IDs: extract-unit-specs.md:166 `sections = wireframe_file.parse_sections_list()  # Ordered list of kebab-case IDs`.
- notes: Title-Case strings like "Hero Section" can never serve as `<!-- section: {id} -->` values under the regex; the template lists at extract :332-337/:417-420/:517-520 are the losing side.

## R16 — extract Step 8.6 writes a manifest that does not exist yet

- chosen_side: B (manifest does not exist at extract time; Step 8.6 must not claim to update it)
- evidence_class: code
- evidence: extract's own text states the order — `extract-unit-specs.md:873` `_batch-assignments.candidate.yaml` left for the `prep/init-manifest` `batch-lane.ts fit` check (not run here — the manifest does not exist yet)` and `:784` `prep/init-manifest` runs the `batch-lane.ts fit` check on it after the manifest is written`; SKILL.md:347-348 orders init-manifest after extract. Code side: `batch-lane.ts` `fit`/`create` `loadYaml(mAbs)` the manifest (:220-228) and `sync` rewrites it in place (:484+) — both presuppose an existing file.
- notes: side B is the fact; the fix re-points the batching metadata destination (candidate envelope or init-manifest), exact wording is the fixer's decision.

## R17 — citation nugget every page vs blueprint skip rule

- chosen_side: A (exactly one per page, unconditional)
- evidence_class: consumer
- evidence: `test-audit-deliverable/libraries/rules/writing.md:39-43` (target_skill = write-content) — `### Citation Nugget` / `**Rule:** Exactly ONE Citation Nugget per page (40-60 words, purely factual)` / `**Severity:** Medium if missing or multiple`. No page-type exemption in the audit.
- notes: blueprint :549 ("skip on about pages and hero sections") conflicts with the audit and with the unit evidence checklists; the audit validates one nugget per page unconditionally. Label question is R12, kept separate.

## R18 — location in first 100 words

- chosen_side: A (unconditional)
- evidence_class: consumer
- evidence: `test-audit-deliverable/libraries/rules/writing.md:29-31` — `### Geographical Vectors` / `**Rule:** Location mentioned in first 100 words of each page` / `**Severity:** High if location missing from opening`. "each page", not scoped.
- notes: contracts.md:591 scopes it under `#### Local Scope`; the downstream audit applies it to every write-content deliverable. If the audit's own scoping is the defect, that is an out-of-skill seed — flag for the report.

## R19 — blueprint load mode (injected vs on-demand)

- chosen_side: injected at spawn
- evidence_class: consumer
- evidence: SKILL.md frontmatter `context_loading.targets` binds the blueprint to every unit subroutine (:139, :153-168, e.g. :167 `units/service-page: { libraries: [libraries/seo-conversion-blueprint.md, ...] }`); `context-build.ts` resolves per-subroutine library targets (:224-234) and the rendered contract is captured in `.claude/hooks/tests/context-loading-coverage.md:94` — every `units/*` entry lists `libraries/seo-conversion-blueprint.md`.
- notes: quickref.md:63-68 and :274 (on-demand) contradict the injected binding and their own file (:18). Fix aligns quickref to the injected model; frontmatter/loaders unchanged.

## R20 — quickref mini-templates vs page contract

- chosen_side: contract (markers + METADATA + full frontmatter required)
- evidence_class: consumer
- evidence: `extract-template-family.ts:34,144-172` parses emitted pages only via `SECTION_START` (`^<!-- section: ([a-z0-9-]+) -->$`) and `BOUNDARY.delimiter` (`<!-- METADATA -->` from metadata-boundary.json) — a page without markers yields zero parseable sections. Audit requires the frontmatter field set: `writing.md:22-24` — `Frontmatter must include: created, skill, status, business, page_type, target_location`.
- notes: quickref mini-templates (:197-262) omit markers, METADATA and most frontmatter fields; as emitted shape they fail the live consumer. Contract-over-example recorded for the judge — these may be intentionally abbreviated sketches.

## R21 — literal "### X Section" headings in templates.md

- chosen_side: markers (the literal H3 labels are wrong)
- evidence_class: code
- evidence: `SECTION_START = /^<!-- section: ([a-z0-9-]+) -->$/` (extract-template-family.ts:34 via section-markers.json) — headings like `### Hero Section` produce no section id; missing/duplicate markers halt extraction (:144-172). contracts.md:284/:294/:323 and templates.md:399 state the marker rule.
- notes: under either reading (missing markers, or literal rendered labels) the emitted page violates the executed section contract; fix inserts markers or renames headings per contract.

## R23 — inputs.sections provenance

- chosen_side: B (wireframes are the single source)
- evidence_class: consumer
- evidence: SKILL.md frontmatter :26-28 — `wireframes_path` `(provides canonical section names and order per template type)`; extract consumes exactly that: :162 `# Wireframes are the SINGLE authoritative source for section names and order`, HALT `MISSING_INPUT: wireframes_path` (:175), and :177 demotes content research — `content research informs topic depth and coverage within sections, NOT section naming`.
- notes: losing side is contracts.md:83 (`from IA + content research`) repeated in 11 unit input tables; fix swaps the provenance wording.

## R24 — business.* vs brand.* for national/ecommerce units

- chosen_side: none
- evidence_class: none
- evidence: no code/test decides `inputs.business.*` vs `inputs.brand.*` in specs: `grep -rn "business\.name|inputs\.business|inputs\.brand" .claude/skills/*/scripts/ .claude/skills/*/test/` finds only `proper-noun-core.ts:68`, which accepts either field in evidence records (`frontmatter inputs.business.name or inputs.brand.name`) — decides nothing.
- notes: the scope gap is real (national/ecommerce templates emit only brand.* while legal-page/core-* units require business.* at all scopes) but which side to relax is a contract decision — judge row.

## R32 — CTA location requirement scope

- chosen_side: A (location required in CTAs, unconditional)
- evidence_class: consumer
- evidence: `test-audit-deliverable/libraries/rules/writing.md:44-47` — `### Vectorized CTAs` / `**Rule:** All CTAs include service AND location keywords` / `**Severity:** High if generic CTAs like "Contact us"` — unconditional, matching cta-vectorization.md:17/:81 and quickref.md:148.
- notes: contracts.md:537 scopes the rule to local pages; the audit applies it to every write-content deliverable. Same caveat as R18 if the audit scoping is the defect — out-of-skill seed.

## R33 — page-section-intelligence ordering

- chosen_side: B (psi runs at Step 0.7, before input validation and before extract)
- evidence_class: consumer
- evidence: the producer-consumer contract pins the order — extract declares `content_research_path` as an input: `extract-unit-specs.md:31-34` (`- key: content_research_path` / `"Path to _content-research.yaml (consensus topics, recommended structure per page type)"`) and reads it when provided (:77, :177); the only producer is psi at Step 0.7 (`SKILL.md:324` `Execute `research/page-section-intelligence` subroutine to produce `_content-research.yaml``; :312 `Steps 0.5 and 0.7 run for prep and whole-skill routes only`).
- notes: under the routes.default order (:200) psi runs after extract and `content_research_path` could never be populated — the declared input proves B. The stale element is psi's position in the default route list. No code executes route order, so this rests on the declared input contract — weakest consumer row.

## R34 — press-release units

- chosen_side: B (no press-release units exist; the "units load it" claim is stale)
- evidence_class: consumer
- evidence: the sibling skill routing units enumerates exactly 16 unit ids, no press-release — `.claude/skills/write-batch/SKILL.md:18-34` `units:` map (buying-guide, case-study-page, category-page, commerce-functional, comparison-page, core-about, core-contact, core-homepage, core-pricing, industry-page, legal-page, location-page, product-page, resource-page, service-page, solution-page), asserted by `batch-scripts.test.ts:40` (pins.md). contracts.md:370 unit_type enum has none; no `units/press-*` file exists; `context-loading-coverage.md:94` lists no press-release target.
- notes: `libraries/press-release/INDEX.md` itself stays per D8; the stale claim is in-skill (SKILL.md:341 and `libraries.optional` :134) and the fix is in-skill.

## R35 — business_data_path required unconditionally vs 8 content types

- chosen_side: none
- evidence_class: none
- evidence: no code/test pins extract's required-input set. `validate-handoff-schema.test.ts:4533-4555` lists write-content entries but has no `prep/extract-unit-specs` row; the only business_data_path pin is :4534 `{ skill: 'write-content', entry: 'research/page-section-intelligence', optional: ['business_data_path'] }` — a different subroutine. Extract frontmatter (:13-16) marks it required for all units; SKILL.md:312 scopes the mandate to 8 content types.
- notes: contract-vs-behavior disagreement with no enforcing reader — judge row.

## R40 — humanizer rule numbers vs contract rule_ids

- chosen_side: B (the contract rule_id names)
- evidence_class: consumer
- evidence: `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md:5-17` — the bound contract rule table is keyed by `rule_id` strings: `chatbot-artifacts, knowledge-cutoff, em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, formatting-tells, filler-substitutions, voice-and-rhythm` (11 rules). The library binds it: `humanizer-seo-reconciliation.md:3` (`humanizer-contract@2.5.1`). SKILL.md:372-386 echoes the same rule_id list.
- notes: numeric citations (rules 10, 1 and 7, 28, 8, 26, 14) mis-map even under sequential numbering — position 10 is filler-substitutions and no 14th/26th/28th rule exists. The outside side is read-only per D2; fix rewrites the in-skill citations to rule_id names. Report should list this row as a seed candidate per D2.

## R41 — resource-page required fields never produced

- chosen_side: none
- evidence_class: none
- evidence: no code consumes the disputed spec fields — `grep -rn "resource_type|key_takeaways|pillar_ref|spoke_refs" --include='*.ts'` across .claude/ → zero hits outside write-content. The only executed spec reader (`content-depth-core.ts:167-181` `readUnitSpec`) requires only `unit_type` and `output_relpath`.
- notes: extract emits only `resource_topic` (:465); the unit requires resource_type/topic/key_takeaways (:146-148). Which side owns the fix (extract emits more fields vs unit relaxes its list) is unevidenced — judge row.

## R42 — core-contact required fields never produced

- chosen_side: none
- evidence_class: none
- evidence: same grep — no code consumes `inputs.phone/hours/service_area/email` from specs; no unit-spec reader requires them.
- notes: judge row.

## R43 — core-about required fields never produced

- chosen_side: none
- evidence_class: none
- evidence: no code consumes `inputs.company_history`/`team_info` (grep zero); extract emits only `team.people` (:305-312).
- notes: judge row.

## R44 — core-homepage required field never produced

- chosen_side: none
- evidence_class: none
- evidence: no code consumes spec-level `inputs.services` (`location_details.services` exists only for location-page, contracts.md:119).
- notes: judge row.

## R45 — brand re-anchoring cadence

- chosen_side: A (every 3 sentences)
- evidence_class: consumer
- evidence: `test-audit-deliverable/libraries/rules/writing.md:34-36` — `### Entity Anchoring` / `**Rule:** Brand re-anchored every 3 sentences maximum`; shared manual agrees: `_shared/libraries/seo-conversion-manual.md:45` — `7. re-anchored to the brand within the last 3 sentences?`
- notes: the looser per-type checklists (industry/solution "every 3 sections", case-study "each major section") under-satisfy the external audit; SKILL.md:484 is the side the audit enforces. C12 caveat stands: if SKILL's line is local-only the audit may be misapplied.

## R47 — required-field list vs required-check drift

- chosen_side: none
- evidence_class: none
- evidence: the "required check" in each unit file is an agent-executed prose list; no test or code asserts either list, and the omitted fields are emitted by prep either way (scan note).
- notes: which declaration is authoritative is a contract decision — judge row.

## R49 — ALL 12 evidence rows vs per-type relaxation

- chosen_side: A (all 12 principles required in every page evidence table)
- evidence_class: consumer
- evidence: `test-audit-deliverable/libraries/rules/writing.md:9-12` — `### SEO Principles Applied Table (REQUIRED)` / `**Rule:** Deliverable must include "SEO Principles Applied" table with all 12 principles` / `**Check:** Search for "SEO Principles Applied" heading with 12 rows` / `**Severity:** Critical if missing or incomplete` — applies to every write-content deliverable, no per-type exemption.
- notes: legal-page.md:164-166 and commerce-functional.md:361-381 (partial tables, "N/A — functional page", extra `Applicable?` column) produce pages failing the audit 12-row check. Fix aligns the two unit files to the contract table.

## R50 — legal-page required inputs never produced

- chosen_side: none
- evidence_class: none
- evidence: no code consumes `business_address`/`contact_email`/`effective_date` (grep zero outside write-content); `readUnitSpec` requires only `unit_type`/`output_relpath`.
- notes: same producer/consumer class as R41-R44 — judge row.

## R52 — hardcoded "Missing inputs.seo.title" vs "Missing [field]"

- chosen_side: none
- evidence_class: none
- evidence: no reader parses the `reason:` value — `batch-lane.ts:370` and `skill-completion.ts:157` match only `/HALT:[^\n]*|status:\s*failed/i`; the reason string is never read. Contract template (contracts.md:57) and service-page.md:152 use `Missing [field]`; service-page.md:95 hardcodes `Missing inputs.seo.title`.
- notes: prose disagreement on a non-executed string — judge row (generic template matches two of three in-skill occurrences).

## Verified greps / negative results relied on

- `grep -rn "resource_type|key_takeaways|company_history|team_info|business_address|contact_email|effective_date|pillar_ref|spoke_refs" .claude/ --include='*.ts'` → zero hits outside write-content (R41-R44, R50).
- `grep -rn "Semantic Embeddings|Semantic Clustering|Citation Nugget|Definition Nugget|Trojan Horse|Double Duty" --include='*.ts'` → zero hits (R11-R13).
- `grep -rn "reason" batch-lane.ts log-coverage.ts` → reason used only for refusal lines, never manifest fields (R52).
- `grep -rn "business_data_path" .claude/ -r` → psi optional pin at validate-handoff-schema.test.ts:4534 only; no extract pin (R35).
- `grep -rn "buying-guides|guide-pages|commerce-functional|functional-pages|pricing-pages|core-pages" .claude/ --include='*.ts'` → only content-depth-core.ts / run-fixtures.ts mappings plus a commerce-functional input row (R6-R8).
- `grep -rn "Step [0-9]|Invoke during" .claude/hooks/ .claude/skills/_shared/scripts/` → no consumer of step annotations (R5).
- `grep -rn "press-release" .claude/ -r` → no press-release unit type or subroutine anywhere (R34).
