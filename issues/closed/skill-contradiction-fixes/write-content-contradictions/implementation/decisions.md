# decisions.md — final decision table for scan.md true rows

Leaf: write-content-contradictions. Second agent: u7 (accept/reject + blind scoring + stale-fact confirmation). Judge: u6 (blind, judge-picks.md). Evidence: u4 (evidence.md). Base: e612d10ee.
Path root: `.claude/skills/write-content/`. Side letters follow scan.md ordering (A = first listed side, B = second).

## Header

- true rows covered: 36 (R1-R8, R10-R21, R23-R24, R32-R35, R40-R45, R47, R49-R50, R52)
- evidenced rows: 22 → basis: evidence, commit_prefix: none
- policy rows: 14 → basis: policy, commit_prefix: k4-policy:
- tie rows (count rule run): 0 — no second-agent rejection landed; no real ties
- sibling / seed rows: 0 true rows carry excluded-surface or outside-skill-side provenance. R40 has one outside side (read-only evidence per D2) → seed-candidate note on the row.
- **judge blind score: 18/22** on evidenced rows (disagreements: R8, R17, R18, R32)
- Stale-fact quote confirmation (criterion 2.4): evidence.md names no dated outside source; R5 and R34 resolve on in-repo primary surfaces. Re-read and confirmed verbatim: R5 — SKILL.md:296-390 Process defines Steps 0, 0.5, 0.7, 1-5 only (verified: no Steps 6-8; `Step Na` literal at SKILL.md:231 and paragraph-validation.md:9); R34 — SKILL.md:341 "Press-release units also load `libraries/press-release/INDEX.md`" vs write-batch/SKILL.md:18-34 units map (16 ids, none press-release). Both confirmed; no `final_side: none` from unconfirmed sources.

## R1 — units_per_agent_per_round 5 vs 8

- final_side: B (8)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: subroutines/prep/extract-unit-specs.md
- evidence_cite: `_shared/scripts/repairs-envelope.ts:42-48` resolveUnitsPerBatch fallback = 8; applied at batch-lane.ts:228. code.
- note: losing side is extract :729,:737 declared default/comments.

## R2 — total_batches min vs ceil

- final_side: B (ceil(total_units / units_per_agent_per_round))
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: kit/contracts.md, subroutines/prep/init-manifest.md
- evidence_cite: batch-lane.ts:228,238 validatePartition caps per-batch units at cap; parallel_max read only as worker pool capacity (:192-206). code.

## R3 — rounds: block absent from schema

- final_side: A-revised (schema stands — `rounds` is not a schema field; block retained as documented unused text, allocation corrected)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: A)
- commit_prefix: none
- files_to_edit: subroutines/prep/extract-unit-specs.md
- evidence_cite: batch-lane.ts:230-236 consumes assignments.batches only; `round` is a CLI arg (:6-8), not read from the file. code.
- note: emitted block at extract :812-815 was self-inconsistent (7 batch_ids under parallel_max 5).
- check.fix revision (review-B F2): the original `final_side: A (drop the block)` contradicted the binding retention rule (design round 5 answer 2a, plan D8) — unused-looking text stays unless a framework test requires it absent; no test does. Revised under the retention rule: the block stays with a corrected allocation (5 batch_ids/round, 40+10 units) and a comment recording that no parser reads it. Original decision recorded above in strikethrough: ~~final_side: A (schema stands; drop the emitted rounds block)~~. Reverted commit cd19a4e32's deletion; replacement commit `23d34b0de`.

## R4 — writer vs orchestrator writes unit status

- final_side: B (batch workers never touch the manifest; orchestrator syncs)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: kit/contracts.md, subroutines/prep/init-manifest.md, SKILL.md
- evidence_cite: batch-lane.ts:484-517 sync rewrites unit status: by file existence. code.
- note: losing occurrences: contracts.md:36 unqualified required read, contracts.md:57 unqualified DO-write, init-manifest.md:219, SKILL.md catalog "Updated manifest entry" tails (:235-250).

## R5 — subroutine "Invoke during Step N" vs Process steps (stale)

- final_side: B (Process section is the step authority; annotations are stale pointers)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: B)
- commit_prefix: k4-policy:
- files_to_edit: SKILL.md, subroutines/conversion/cta-vectorization.md, subroutines/research/competitor-analysis.md, subroutines/research/entity-extraction.md, subroutines/seo/blueprint-application.md, subroutines/structure/paragraph-validation.md
- evidence_cite: none (evidence_class: none — no reader of step annotations; stale-ness itself confirmed: Steps 6-8 and "Step Na" do not exist in SKILL.md:296-390)
- note: stale-fact quote confirmed by re-read (header). Replacement wording is the fixer's call within side B; psi's Step 0.7 line (page-section-intelligence.md:57) is correct and stays.

## R6 — commerce-functional dir

- final_side: B (commerce-functional/)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: SKILL.md
- evidence_cite: test-content-quality/scripts/content-depth-core.ts:99 OUTPUT_DIRECTORY_UNIT_TYPES; run-fixtures.ts:125 + fixture commerce-functional/cart.md. consumer.
- note: losing occurrence SKILL.md:428 `functional-pages/`.

## R7 — buying-guide dir

- final_side: B (buying-guides/)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: SKILL.md
- evidence_cite: content-depth-core.ts:97; run-fixtures.ts:123 + fixture buying-guides/widgets.md. consumer.
- note: losing occurrence SKILL.md:426 `guide-pages/`.

## R8 — core-pricing dir

- final_side: B (pricing-pages/)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: disagree (judge: A)
- commit_prefix: none
- files_to_edit: SKILL.md, subroutines/units/core-pricing.md
- evidence_cite: content-depth-core.ts:94 canonical map ['pricing-pages','core-pricing']; extract-unit-specs.md:623, init-manifest.md:129, contracts.md:639 agree. consumer.
- note: inferCoreUnitType (:274-283) also resolves core-pages/pricing.md, so the losing path partially works — but the canonical map plus output_relpath→manifest.path→sync pipeline use pricing-pages. Judge's "national-only" read of pricing-pages does not outweigh the executed map.

## R10 — page_type enum vs emitted values

- final_side: B (widen the enum; emitted values stand)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: B)
- commit_prefix: k4-policy:
- files_to_edit: kit/contracts.md, subroutines/prep/extract-unit-specs.md
- evidence_cite: none (no reader validates page_type vocabulary; extract-template-family.ts:531-533 accepts any string)
- note: enum at contracts.md:273 and comment at extract-unit-specs.md:101 cannot express seven emitted values; narrowing templates would collide with the 16-type unit model.

## R11 — principle 2 name

- final_side: A (Vector Space & Semantic Clustering)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: A)
- commit_prefix: k4-policy:
- files_to_edit: kit/contracts.md, kit/quickref.md, kit/templates.md, subroutines/seo/blueprint-application.md, subroutines/units/buying-guide.md, subroutines/units/case-study-page.md, subroutines/units/category-page.md, subroutines/units/commerce-functional.md, subroutines/units/comparison-page.md, subroutines/units/core-pricing.md, subroutines/units/industry-page.md, subroutines/units/product-page.md, subroutines/units/resource-page.md, subroutines/units/service-page.md, subroutines/units/solution-page.md
- evidence_cite: none (no consumer of the label string; canonical blueprint :48 and shared manual :24 favor Clustering)
- note: not a real tie — the definitional surfaces (blueprint heading + summary, SKILL principle list, shared manual) all say Clustering; Embeddings exists only in evidence-table echoes.

## R12 — principle 8 name

- final_side: B (Citation Nugget)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: B)
- commit_prefix: k4-policy:
- files_to_edit: SKILL.md, libraries/seo-conversion-blueprint.md
- evidence_cite: none (evidence_class: none — consumers exist on both sides and cancel per evidence.md)
- note: not a real tie — side B carries the dominant in-skill label (contracts, quickref, blueprint-application, ~15 unit checklists, SKILL.md:486) plus the outside audit rule's exact string (test-audit-deliverable writing.md:39-40). Seed/limitation: _shared/libraries/seo-conversion-manual.md:33 keeps "Definition nugget" — outside the skill, read-only per D2, report as seed candidate.

## R13 — minor principle label drift

- final_side: A (full principle names)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: A)
- commit_prefix: k4-policy:
- files_to_edit: kit/contracts.md, kit/templates.md, kit/quickref.md
- evidence_cite: none (no consumer of label strings; audit checks row count only, writing.md:9-11)
- note: losing occurrences: contracts.md:485,487,490,493; templates.md:104,106,109,112,:198; quickref.md:116 (9. Double Duty).

## R14 — inputs.seo.keywords shape

- final_side: A (flat list keywords: [string])
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: A)
- commit_prefix: none
- files_to_edit: subroutines/prep/extract-unit-specs.md
- evidence_cite: extract-unit-specs.md:146-152 producer builds flat list; contracts.md:74 declares [string]. code.

## R15 — inputs.sections values

- final_side: A (kebab-case IDs)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: A)
- commit_prefix: none
- files_to_edit: subroutines/prep/extract-unit-specs.md
- evidence_cite: _shared/constants/section-markers.json pattern_regex ^<!-- section: ([a-z0-9-]+) -->$ consumed by extract-template-family.ts:34. code.
- note: losing occurrences: template lists at extract :332-337, :416-420, :516-520.

## R16 — Step 8.6 writes a manifest that does not exist

- final_side: B (manifest does not exist at extract time; Step 8.6 must not claim to update it)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: subroutines/prep/extract-unit-specs.md
- evidence_cite: extract-unit-specs.md:873,:784 self-statement + SKILL.md:347-348 ordering; batch-lane.ts fit/sync presuppose an existing manifest (:220-228,:484+). code.
- note: fixer re-points the batching-metadata destination (candidate envelope or init-manifest); exact wording is fixer scope.

## R17 — citation nugget per page

- final_side: A (exactly one per page, unconditional)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: disagree (judge: B)
- commit_prefix: none
- files_to_edit: libraries/seo-conversion-blueprint.md
- evidence_cite: test-audit-deliverable/libraries/rules/writing.md:39-43 — "Exactly ONE Citation Nugget per page", Medium severity, no page-type exemption. consumer.
- note: losing text is blueprint :549's "skip on about pages and hero sections" (and the :257 page-type table if it encodes the same skip — fixer scope).

## R18 — location in first 100 words

- final_side: A (unconditional)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: disagree (judge: B)
- commit_prefix: none
- files_to_edit: kit/contracts.md
- evidence_cite: test-audit-deliverable/libraries/rules/writing.md:29-31 — "Location mentioned in first 100 words of each page", High severity. consumer.
- note: losing text contracts.md:591 scopes the rule under Local Scope. If the audit's own scoping is the defect that is an out-of-skill seed — flagged for the report.

## R19 — blueprint load mode

- final_side: A (injected at spawn)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: A)
- commit_prefix: none
- files_to_edit: kit/quickref.md
- evidence_cite: SKILL.md context_loading.targets bind the blueprint to every units/* subroutine (:153-168); context-build.ts:224-234 resolves them; context-loading-coverage.md:94 confirms. consumer.
- note: losing text quickref.md:63-68 and :274 (also self-contradicts quickref.md:18).

## R20 — quickref mini-templates vs page contract

- final_side: A (page contract: markers + METADATA + full frontmatter)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: A)
- commit_prefix: none
- files_to_edit: kit/quickref.md
- evidence_cite: extract-template-family.ts:34,144-172 parses only <!-- section: id --> and <!-- METADATA -->; writing.md:22-24 requires the frontmatter field set. consumer.
- note: losing text quickref.md:197-262 mini-templates; fix conforms them or marks them abbreviated.

## R21 — literal "### X Section" headings in templates

- final_side: A (marker contract; literal H3 labels are wrong)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: A)
- commit_prefix: none
- files_to_edit: kit/templates.md
- evidence_cite: SECTION_START regex via extract-template-family.ts:34/section-markers.json; missing markers halt extraction (:144-172). code.
- note: ~50 drifted `### X Section` lines inside templates.md (list in scan.md R21).

## R23 — inputs.sections provenance

- final_side: B (wireframes are the single source)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: kit/contracts.md, subroutines/prep/extract-unit-specs.md, subroutines/units/buying-guide.md, subroutines/units/case-study-page.md, subroutines/units/category-page.md, subroutines/units/commerce-functional.md, subroutines/units/comparison-page.md, subroutines/units/core-pricing.md, subroutines/units/industry-page.md, subroutines/units/product-page.md, subroutines/units/resource-page.md, subroutines/units/service-page.md, subroutines/units/solution-page.md
- evidence_cite: SKILL.md:26-28 wireframes_path "provides canonical section names and order"; extract-unit-specs.md:162,175,177 single-authority + demotion of content research. consumer.
- note: losing occurrences: contracts.md:83 + 11 unit "from IA + content research" lines + extract comments :331,:416,:516.

## R24 — business.* vs brand.* in specs

- final_side: A (business.* required inputs stand; templates must emit them)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: A)
- commit_prefix: k4-policy:
- files_to_edit: subroutines/prep/extract-unit-specs.md
- evidence_cite: none (no code/test decides; proper-noun-core.ts:68 accepts either — decides nothing)
- note: losing text: extract :379 "use inputs.brand.* (not inputs.business.*)" plus brand-only blocks in the national (:399) and ecommerce (:511) templates, which leave all-scopes legal/core consumers unsatisfiable.

## R32 — CTA location requirement scope

- final_side: A (location required in CTAs, unconditional)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: disagree (judge: B)
- commit_prefix: none
- files_to_edit: kit/contracts.md
- evidence_cite: test-audit-deliverable/libraries/rules/writing.md:44-47 — "All CTAs include service AND location keywords", High severity, unconditional. consumer.
- note: losing text contracts.md:537 local-only scoping; same out-of-skill-seed caveat as R18 if the audit scoping is itself the defect.

## R33 — page-section-intelligence position

- final_side: B (psi runs at Step 0.7, before input validation and before extract)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: SKILL.md
- evidence_cite: extract-unit-specs.md:31-34,:77,:177 declares and reads content_research_path; SKILL.md:312,:324 pin psi to Step 0.7 as the only producer. consumer (declared input contract; weakest consumer row per evidence.md).
- note: losing text is the routes.default array at SKILL.md:200 (psi listed after extract).

## R34 — press-release units (stale)

- final_side: B (no press-release units exist; "units load it" claim is stale)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: SKILL.md
- evidence_cite: write-batch/SKILL.md:18-34 units map (16 ids, none press-release) asserted by batch-scripts.test.ts:40; contracts.md:370 enum has none; no units/press-* file. consumer.
- note: stale-fact quote confirmed by re-read (header). Fix removes the stale claim (SKILL.md:341); libraries/press-release/INDEX.md and the libraries.optional entry stay per D8 and the judge's scope.

## R35 — business_data_path required scope

- final_side: B (mandatory only for the 8 named content types)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: B)
- commit_prefix: k4-policy:
- files_to_edit: subroutines/prep/extract-unit-specs.md
- evidence_cite: none (no pin on extract's required set; validate-handoff-schema.test.ts:4534 pins psi's optional business_data_path only)
- note: losing text: extract frontmatter unconditional required entry (:13-16) and the :69 restatement; SKILL.md:312 scoped rule stands.

## R40 — humanizer rule numbers vs rule_ids

- final_side: B (contract rule_id names)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: libraries/humanizer-seo-reconciliation.md
- evidence_cite: _shared/libraries/humanizer-contract/INDEX.md:5-17 — 11 rules keyed by rule_id, no numbering; numeric cites mis-map even sequentially. consumer.
- note: outside side is read-only per D2 — seed-candidate row for the report. Losing cites: rules 10, 1 and 7, 28, 8, 26, 14 at :17,:23,:29,:35,:41,:47.

## R41 — resource-page required fields never produced

- final_side: B (unit relaxes to the emitted interface: resource_topic)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: B)
- commit_prefix: k4-policy:
- files_to_edit: subroutines/units/resource-page.md
- evidence_cite: none (grep: no code consumes resource_type/key_takeaways/pillar_ref/spoke_refs; readUnitSpec requires only unit_type + output_relpath)
- note: consistent with R42-R44/R50 handling — the declared spec schema (contracts.md) + producer define the interface; the unit's over-declared required list is the drifting side. resource_type conditional logic (:135, pillar/spoke branches) is fixer scope.

## R42 — core-contact required fields never produced

- final_side: B (unit relaxes its required list)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: B)
- commit_prefix: k4-policy:
- files_to_edit: subroutines/units/core-contact.md
- evidence_cite: none (no code consumes inputs.phone/hours/service_area/email from specs)

## R43 — core-about required fields never produced

- final_side: B (unit relaxes its required list)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: B)
- commit_prefix: k4-policy:
- files_to_edit: subroutines/units/core-about.md
- evidence_cite: none (no code consumes inputs.company_history/team_info)

## R44 — core-homepage required field never produced

- final_side: B (unit relaxes its required list)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: B)
- commit_prefix: k4-policy:
- files_to_edit: subroutines/units/core-homepage.md
- evidence_cite: none (no code consumes spec-level inputs.services; location_details.services is location-page-only)
- note: SKILL shared_inputs mentions services but no spec field carries it (judge note recorded).

## R45 — brand re-anchoring cadence

- final_side: A (every 3 sentences)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: A)
- commit_prefix: none
- files_to_edit: subroutines/units/industry-page.md, subroutines/units/solution-page.md, subroutines/units/case-study-page.md
- evidence_cite: test-audit-deliverable writing.md:34-36 "Brand re-anchored every 3 sentences maximum"; _shared seo-conversion-manual.md:45 agrees. consumer.
- note: C12 caveat stands — if SKILL.md:484 is read local-only the audit may be misapplied (out-of-skill seed candidate).

## R47 — required-field list vs required-check drift

- final_side: A (prose "all required unless noted" stands; extend the Step 1 checks)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: A)
- commit_prefix: k4-policy:
- files_to_edit: subroutines/units/service-page.md, subroutines/units/case-study-page.md, subroutines/units/core-pricing.md, subroutines/units/industry-page.md, subroutines/units/solution-page.md
- evidence_cite: none (agent-executed prose lists; fields are emitted by prep either way)
- note: omitted fields per file listed in scan.md R47 (seo.keywords, business.type/usps, team.people, customer_description, brand.usps).

## R49 — ALL 12 evidence rows vs per-type relaxation

- final_side: A (all 12 principles required in every page evidence table)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: A)
- commit_prefix: none
- files_to_edit: subroutines/units/legal-page.md, subroutines/units/commerce-functional.md
- evidence_cite: test-audit-deliverable writing.md:9-12 — "SEO Principles Applied" table with all 12 principles, Critical severity, no per-type exemption. consumer.

## R50 — legal-page required inputs never produced

- final_side: A (required inputs stand; producer must emit them)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: A)
- commit_prefix: k4-policy:
- files_to_edit: subroutines/prep/extract-unit-specs.md
- evidence_cite: none (no code consumes business_address/contact_email/effective_date)
- note: differs from R41-R44 — here the declared spec schema itself (contracts.md:209,214-218) requires the fields alongside the unit file, so the producer side is the drifting side. Judge reasoning adopted.

## R52 — hardcoded "Missing inputs.seo.title" reason

- final_side: B (generic "Missing [field]")
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: B)
- commit_prefix: k4-policy:
- files_to_edit: subroutines/units/service-page.md
- evidence_cite: none (no reader parses the reason: value; batch-lane.ts:370 / skill-completion.ts:157 match HALT/status only)
- note: losing occurrence service-page.md:95; generic wording already at :152 and contracts.md:57.

## Coverage check

- Rows listed: R1,R2,R3,R4,R5,R6,R7,R8,R10,R11,R12,R13,R14,R15,R16,R17,R18,R19,R20,R21,R23,R24,R32,R33,R34,R35,R40,R41,R42,R43,R44,R45,R47,R49,R50,R52 = 36.
- Unsure rows (21) and look-alike rows (8): no decision, no fix — per brief they change nothing.
- Rejections applied: none. No real ties → count rule never ran; no k4-tie: commits.
- Seed candidates for the report: R1, R18, R32, R40, R45 (outside read-only evidence/audit scoping notes), R12 (outside shared manual keeps the losing label).
