# decisions.md — final per-row decisions (accepting agent pass)

Convention: `fix X` means side X is the correct statement; the OTHER side is edited.
commit-prefix values: fix (evidenced) | k4-policy (judge pick accepted) | k4-tie (judge tie-count).
Stale-fact true rows carry quote-confirmed cites from fresh fetches this session (retrieved 2026-10-05 UTC).

R01 | final: no-fix:look-alike
note: Routes resolve from handoff.route/blueprint phase.route (context-build.ts:140-201), never from inputs.scope; two orthogonal axes, no unreachable route.

R02 | final: fix B
commit-prefix: fix
decision-path: evidence
note: SKILL.md routes block declares setup/crawl/analysis spider routes; quickref "two modes" omits a whole workflow. Quickref stale; SKILL.md wins.

R03 | final: fix B
commit-prefix: fix
decision-path: evidence
note: context_loading.always.libraries is [] (SKILL.md:145); libraries load only via targets. "Default-loaded" prose in orchestration.md:22 and SKILL.md:407 is stale.

R04 | final: fix B
commit-prefix: fix
decision-path: evidence
note: scope=validation routes to the phase that produces the audit report, but the template scope enum lacks validation. SKILL.md wins; template enum stale.

R05 | final: no-fix:look-alike
note: Batch skills inherit the parent input manifest; produces consumers and "Next Skill: dev-build-astro" name the same paths at different granularity.

R06 | final: fix A
commit-prefix: fix
decision-path: evidence
note: findings.json + remediation-plan.md are written (spider-findings-ingest:84, triage:75) and consumed by technical-seo-fix blueprint but absent from SKILL.md produces:. produces: gains the pack key; consumer notes correct.

R07 | final: no-fix:look-alike
note: error/warning/info governs the findings.json pack; Critical/High/Medium/Low governs the audit report. Two artifacts, two taxonomies.

R08 | final: fix B
commit-prefix: fix
decision-path: evidence
note: business_type is a 6-value enum and the shared template serves all scopes; [PLB or SAB] is stale. SKILL.md wins.

R09 | final: fix A
commit-prefix: fix
decision-path: evidence
note: Corrected during F1 repair: context-build.ts:215-234 loads mapped libraries per resolved route, not all eight on every route. Whole-skill phases load eight; leaf routes load their mapped subsets. Quickref's on-demand-only description and its replacement all-eight claim both misstate the reader. The repaired quickref follows actual injection and permits reading additional needed procedures explicitly.

R10 | final: fix B
commit-prefix: fix
decision-path: evidence
note: arch-create-ia emits SERVICE-AREA and SERVICE-AREA-COMBO which get schema but no title format; schema taxonomy is the complete set. Meta tables must add types or state a fallback.

R11 | final: no-fix:look-alike
note: consumerSkillInputs falls back to the batch parent manifest; dev-build-astro declares both keys and the blueprint wires them into the batch skills. Nothing stale.

R12 | final: fix A
commit-prefix: fix
decision-path: evidence
note: Library 150-160 optimum matches local leaf, kit template, and shared checklist; national leaf 140-155 is the outlier. Library wins.

R13 | final: fix A
commit-prefix: fix
decision-path: evidence
note: Same conflict at the max boundary; library ~155-160 max display wins over the national hard max 155.

R14 | final: fix A
commit-prefix: fix
decision-path: evidence
note: Missing sitemap rated High by crawling-indexation-guide.md:29 and severity-classification.md:24; subroutine Medium is stale.

R15 | final: fix B
commit-prefix: fix
decision-path: evidence
note: severity-classification.md is the declared severity authority; missing XML sitemap = High. Subroutine Medium loses.

R16 | final: fix B
commit-prefix: fix
decision-path: evidence
note: severity-classification.md:25 and crawling-indexation-guide.md:31 both rate sitemap-404s High; subroutine Medium stale.

R17 | final: fix B
commit-prefix: fix
decision-path: evidence
note: Two library sources rate missing canonical High (crawling guide:46, classification:26); subroutine Medium stale.

R18 | final: fix B
commit-prefix: fix
decision-path: evidence
note: security-technical-guide.md:35 rates missing HSTS Medium, matching classification's missing-security-headers = Medium; subroutine High over-rates.

R19 | final: fix B
commit-prefix: fix
decision-path: evidence
note: Library per-header table rates missing X-Content-Type-Options Low; subroutine Medium stale.

R20 | final: fix B
commit-prefix: fix
decision-path: evidence
note: Library per-header table rates missing X-Frame-Options Low; subroutine Medium stale.

R21 | final: fix B
commit-prefix: fix
decision-path: evidence
note: Library flags chains of 2+ hops (guide:98-105, worked example at 105); subroutine "no chains longer than 2" contradicts it.

R22 | final: fix A
commit-prefix: fix
decision-path: evidence
note: severity-classification.md:60 makes 2-4-hop chains a Medium defect; a literal read resolves the ambiguity. Classification wins; subroutine wording stale.

R23 | final: fix B
commit-prefix: fix
decision-path: evidence
note: severity-classification.md tiers mobile parity (hidden=High, different content=Medium) and is the declared authority; mobile guide's blanket High is stale.

R24 | final: no-fix:look-alike
note: Site-wide orphans (no inbound links, High) vs cluster-map orphans (Medium) are different populations; both coexist.

R25 | final: no-fix:look-alike
note: LocalBusiness subtypes satisfy the homepage org-entity requirement; classification flags only total absence.

R26 | final: fix B
commit-prefix: fix
decision-path: quote-confirmed-stale
note: quote-confirmed: https://developers.google.com/search/docs/appearance/structured-data/merchant-listing 2026-10-05 "Recommended properties availability ItemAvailability The possible product availability options" (page updated 2026-09-08 UTC). Library Recommended wins; subroutine Required overclaims.

R27 | final: fix B
commit-prefix: fix
decision-path: quote-confirmed-stale
note: quote-confirmed: https://developers.google.com/search/docs/appearance/structured-data/merchant-listing 2026-10-05 Product "Required properties" lists only name, image, offers — sku, description, brand absent (page updated 2026-09-08 UTC). Library required set wins.

R28 | final: no-fix:excluded
note: excluded-line flag; owned by the stale-and-math-facts leaf. No evidence search per flag.

R29 | final: fix A
commit-prefix: k4-policy
decision-path: judge+accept
note: pick: A | decision: accept | reason (verbatim): "The variant-policy row (A) plus the line-182 flag together define the contract: self-canonical is allowed only where it does not create near-duplicates. The severity row at 273 drops that condition; narrow it to variant pages without canonical-to-parent that are near-duplicates." Accept rationale: line 174 permits self-canonicals and line 182 already scopes the penalty to near-duplicate creation, so narrowing line 273 preserves that conditioned rule; the alternative would make line 182 dead text.

R30 | final: no-fix:look-alike
note: "blocking" at security-audit.md:153 is informal emphasis, not a verdict override; a High still yields needs-work per the verdict table.

R31 | final: no-fix:look-alike
note: Triage scale (error/warning/info) applies to the findings.json pack; audit scale (Critical/High/Medium/Low) applies to the report. Outputs never merge.

R32 | final: fix A
commit-prefix: fix
decision-path: evidence
note: whole-skill-validation.md:55-77 owns step numbering (V6 = Security & Technical); security-audit's V6 label is consistent, ecommerce "V2-V3" and cluster "V3" labels are stale. Phase file wins.

R33 | final: no-fix:look-alike
note: "scope is ecommerce" is a loose label for business_scope=ECOMMERCE used consistently across leaves; not a real enum contradiction.

R34 | final: no-fix:look-alike
note: Key pages within 3 clicks vs most pages within 4 levels: different populations and different units (clicks vs route-nesting levels).

R35 | final: no-fix:look-alike
note: "Most pages within 4 levels" is an aggregate check (Medium); "5+ level pages" is a per-page flag (Low). Different granularity by design.

R36 | final: no-fix:look-alike
note: Check threshold (3 clicks) vs defect threshold (5+ clicks) is normal banding; both rate Medium, no scoring conflict.

R37 | final: fix B
commit-prefix: fix
decision-path: quote-confirmed-stale
note: quote-confirmed: https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls 2026-10-05 "consolidate the signals they have for the individual URLs (such as links to them) into a single, preferred URL" (updated 2026-07-10); https://developers.google.com/search/docs/crawling-indexing/301-redirects 2026-10-05 fetched (updated 2026-04-14) contains no percentage loss figure. "~90% link equity" is a retired 2010-era claim; stale.

R38 | final: no-fix:look-alike
note: Missing BreadcrumbList block (Medium) vs missing required field inside a present block (Critical/High) — different granularity.

R39 | final: no-fix:look-alike
note: Phase file numbers the P2-P4 scope-dispatched block; the leaf's "Step P3" sits inside it. Different labeling levels, both coexist.

R40 | final: fix A
commit-prefix: fix
decision-path: evidence
note: Repo convention is meta=P2-P3, schema=P4 (local leaf + all three schema leaves + phase table); the ecommerce meta leaf's P2-P4 label is stale.

R41 | final: fix B
commit-prefix: fix
decision-path: evidence
note: Same conflict as R12/R13; library 150-160 wins and the national leaf's 140-155 band is the outlier.

R42 | final: fix B
commit-prefix: fix
decision-path: evidence
note: Unscoped shared checklist requires 150-160; national outputs at 140-149 fail it. Checklist wins; national leaf band stale.

R43 | final: no-fix:look-alike
note: Local leaf 150-160 and national leaf 140-155 apply to different business_scope routes; the real collisions are R41 and R42.

R44 | final: fix B
commit-prefix: fix
decision-path: evidence
note: schema-recommendation.md declares itself authoritative and forbids cross-page @id (Google cannot resolve them); the national leaf prescribes exactly that pattern. Authoritative leaf + validation checklist win.

R45 | final: fix B
commit-prefix: fix
decision-path: evidence
note: Self-contained check (schema-recommendation.md:398) + guide detection step 4 require the org entity on every page; ecommerce HOME-only org is stale.

R46 | final: fix B
commit-prefix: fix
decision-path: evidence
note: Planning checklist requires self-contained per-page schema and no cross-page @id; national leaf's HOME-only org fails both. Checklist wins.

R47 | final: fix B
commit-prefix: fix
decision-path: confirmed-same-field-consumer
note: F3 repair confirmation by B on 2026-10-05: ecommerce-seo-validation.md section 6 (236-242), finding at 271 and checklist at 298 consume BreadcrumbList on every page type, with no FUNCTIONAL/noindex exemption. The real ecommerce-website blueprint selects the producing planning-ecommerce route and consuming validation-ecommerce route (25-29, 194-198). This independent validation reader decides B; the previous majority rationale is replaced, not used as a tie-break. Original judge A pick retained and counted as an evidenced disagreement. Judge score remains 28/32. Existing source commit 4a000a637 remains correct without a policy-prefix change.

R48 | final: no-fix:policy-blocked
note: Real enum mismatch (B2B2C, B2B Commerce missing from input description) but the only conflicting side is a byte-stable description line duplicated across all six planning leaves.

R49 | final: fix B
commit-prefix: fix
decision-path: evidence
note: schema-recommendation.md:166-167 + contracts.md:18-21 define the full local taxonomy; compute-audit-batches.md:48 drops SERVICE-AREA/COMBO with no sampling exemption. Schema/IA taxonomy wins.

R50 | final: no-fix:look-alike
note: Runner choice is consistent repo-wide: .js scripts run under node (meta-plan-summary.js, verify/meta-content-coverage.md:59,72), .ts under bun. Not stale.

R51 | final: fix B
commit-prefix: fix
decision-path: evidence
note: whole-skill-planning.md ends at line 89 with no Output section; the only one is whole-skill-validation.md:133. Dangling pointer verified; fix the pointer to the real location.

R52 | final: no-fix:look-alike
note: Two log filename conventions sit under separate Planning vs Validation Mode Deliverables headings; handoff.outputs.log_path overrides both anyway.
