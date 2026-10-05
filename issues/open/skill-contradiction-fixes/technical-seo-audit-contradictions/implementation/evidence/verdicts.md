# verdicts.md — evidence verdicts on rows.md (52 rows)

Convention: evidence type (a) repo code/test, (b) confirmed same-field consumer, (c) dated primary source, (d) computation. Paths under .claude/skills/test-audit-technical-seo/ are abbreviated as skill/.

R01 | class: look-alike
deciding-evidence: code: .claude/skills/_shared/scripts/context-build.ts:140-201 resolves routes from handoff.route or blueprint phase.route, never from inputs.scope; .claude/extensions/redirect-continuity/extension.yaml:14 (route: redirect-inventory) and .claude/workspaces/seo/blueprints/technical-seo-audit.md:22 (route: analysis) confirm those routes are reachable while scope stays in-enum (crawl/validation)
note: scope enum and routes map are two orthogonal selection axes; no scope key is needed for the extra routes.

R02 | class: true
deciding-evidence: code: SKILL.md routes block (lines 279-319) declares setup/crawl/analysis spider routes, so "the two modes" (planning+validation) omits a whole workflow
note: quote-corrected — quickref.md is 48 lines; cited lines 127/129-132 are actually lines 17 and 19-22. Quickref is stale; SKILL.md wins.

R03 | class: true
deciding-evidence: code: SKILL.md:145 context_loading.always.libraries is [] and mode is conditional; inject-context context-build.ts:222-234 loads libraries only via targets.subroutines/targets.full
note: No library is always/default-loaded at skill level; orchestration.md:22 and SKILL.md:407 wording is stale. Libraries do load via targets for every route, so the effective outcome is unchanged.

R04 | class: true
deciding-evidence: code: SKILL.md local-planning table (line ~380) routes scope=validation to phases/whole-skill-validation, whose deliverable is the audit report (kit/audit-report-template.md), but the template scope enum at line 7 lacks validation
note: Template enum stale — a validation-scope run cannot be recorded in the scope field. SKILL.md wins.

R05 | class: look-alike
deciding-evidence: code: validate-producer-consumer-bindings.ts consumerSkillInputs falls back to the batch parent manifest; dev-build-astro/SKILL.md:50-55 declares both meta_mapping_path and schema_recommendations_path; blueprint local-business-website.md:139-154 wires both keys into dev-extract-batch and dev-assemble-batch
note: produces consumers (batch skills) and "Next Skill: dev-build-astro" (orchestrating parent) name the same path at different granularity. Not stale.

R06 | class: true
deciding-evidence: code: spider-findings-ingest.md:84 writes findings.json and spider-findings-triage.md:75 writes remediation-plan.md; technical-seo-fix blueprint (.claude/workspaces/website/blueprints/technical-seo-fix.md:86-91) consumes that promoted pack; SKILL.md:12-25 produces: omits it
note: Route-conditional output precedent exists (existing-url-inventory). The pack is produced and downstream-consumed yet unregistered; produces: should gain the pack key.

R07 | class: look-alike
deciding-evidence: code: consumer-design-notes.md:25-35 defines the error/warning/info + fixability schema for the spider findings.json pack; audit-report-template.md:9 + severity-classification.md define Critical/High/Medium/Low for the audit report — two distinct artifacts on two routes
note: Different deliverables, different taxonomies; no shared field to align.

R08 | class: true
deciding-evidence: code: SKILL.md:42 advertises business_type (PLB, SAB, B2B, B2C, D2C, marketplace); whole-skill-planning.md:66-72 produces the same meta-mapping deliverable for NATIONAL/ECOMMERCE scopes where business_type is B2B/B2C/D2C/marketplace
note: Kit template enum [PLB or SAB] is stale under shared-template usage (schema-recommendations-template.md:7 same issue). SKILL.md wins; the templates should not claim a two-value enum.

R09 | class: true
deciding-evidence: code: .claude/skills/_shared/scripts/context-build.ts:215-234 injects the quickref, then selects the union of context_loading.targets.subroutines libraries for the resolved route. SKILL.md maps whole-skill phases to eight libraries and leaf procedures to smaller subsets. Quickref bindings alone do not inject libraries.
note: Corrected during F1 repair. The original all-eight-for-every-route rationale was false. The replacement names target-specific injection and allows explicitly reading an additional library needed by the selected procedure. The real planning-local source route is .claude/workspaces/website/blueprints/local-business-website.md:27-31; its injected library headings are on-page-elements-guide and schema-structured-data-guide only. Original scan quotes remain in rows.md.

R10 | class: true
deciding-evidence: code: arch-create-ia emits SERVICE-AREA and SERVICE-AREA-COMBO for SAB (subroutines/mapping/sab-service-areas.md:90-92); schema-recommendation.md:166-167 assigns both schema; meta-tag-generation.md:126-130 and planning-meta-mapping-template.md:83-90 have no format for them
note: SAB service-area pages get schema but no title/meta format; either the meta tables must add both types or state a fallback. Schema taxonomy wins as the complete set.

R11 | class: look-alike
deciding-evidence: code: validate-producer-consumer-bindings.ts:204-211 consumerSkillInputs falls back to batchParentSkill manifest; dev-build-astro/SKILL.md:50-55 declares both keys; local-business-website.md:143-154,181-182 wires them into both batch skills
note: Batch skills inherit the parent input manifest, so the produces bindings are live and nothing on either side is stale. External-side seed candidate.

R12 | class: true
deciding-evidence: code: national-meta-tag-generation.md:162 optimal 140-155 vs on-page-elements-guide.md:52 optimal 150-160; a 156-160 description fails the national leaf hard max
note: National leaf range is the outlier (library check line 46, meta-tag-generation.md:152, validation checklist line 176 all say 150-160). Library/checklist win.

R13 | class: true
deciding-evidence: code: on-page-elements-guide.md:53 allows ~160 max display while national-meta-tag-generation.md:162 hard-caps at 155
note: Same conflict at the max boundary; national leaf loses for the same reason as R12.

R14 | class: true
deciding-evidence: code: crawling-indexation-guide.md:29 rates missing sitemap High; crawling-analysis.md:71 rates it Medium
note: Same check, two severities; severity-classification.md:24 (High) agrees with the guide. Subroutine line stale.

R15 | class: true
deciding-evidence: code: severity-classification.md:24 Missing XML sitemap = High vs crawling-analysis.md:71 Medium
note: severity-classification.md is the declared verdict/severity authority (quickref checklist item 5). Subroutine table loses.

R16 | class: true
deciding-evidence: code: severity-classification.md:25 Sitemap contains 404 pages = High and crawling-indexation-guide.md:31 (All URLs return 200 = High) vs crawling-analysis.md:74 Medium
note: Two in-repo sources rate the finding High; the subroutine Medium is stale.

R17 | class: true
deciding-evidence: code: crawling-indexation-guide.md:46 (canonical presence check fails High) + severity-classification.md:26 (Missing canonical tags = High) vs crawling-analysis.md:72 Medium
note: Same finding, two severities; the two library sources agree at High.

R18 | class: true
deciding-evidence: code: security-audit.md:133 (HSTS missing = High) vs security-technical-guide.md:35 (HSTS = Medium); severity-classification.md:61 buckets all missing security headers at Medium
note: Subroutine over-rates vs its library and the classification. Library wins.

R19 | class: true
deciding-evidence: code: security-audit.md:134 Medium vs security-technical-guide.md:38 Low for X-Content-Type-Options
note: Same header, two severities; the specific library row (Low) is the closer authority. Library wins.

R20 | class: true
deciding-evidence: code: security-audit.md:135 Medium vs security-technical-guide.md:37 Low for X-Frame-Options
note: Same as R19; library wins.

R21 | class: true
deciding-evidence: code: security-technical-guide.md:98 "Chain 2+ redirects = Medium" plus line 100 "Flag chains > 1 hop" plus line 105 "(2 hops - flag as Medium)" vs security-audit.md:184/178 permitting chains up to 2
note: The library explicitly flags a 2-hop chain; the subroutine limit contradicts it. Library wins.

R22 | class: true
deciding-evidence: code: severity-classification.md:60 "Redirect chains (2-4) = Medium" makes 2-hop chains a defect; security-audit.md:184 "no chains longer than 2" accepts them
note: Not ambiguous once severity-classification.md:60 is read literally: a 2-hop chain sits in the 2-4 band. Classification wins; subroutine limit stale.

R23 | class: true
deciding-evidence: code: mobile-indexing-guide.md:46 rates broken content parity High vs severity-classification.md:71 "Different content on mobile = Medium"
note: Same condition, two severities; severity-classification.md is the declared authority, so Medium wins and the guide row is stale.

R24 | class: look-alike
deciding-evidence: code: content-cluster-validation.md:174-179 defines orphaned as absent from the cluster map or unlinked from pillars, while severity-classification.md:35 covers site-wide orphans with no inbound links at all
note: Cluster-scope Medium vs site-wide High are different populations; both can coexist.

R25 | class: look-alike
deciding-evidence: code: schema-structured-data-guide.md:13 says LocalBusiness subtypes "serve as both the business entity and organization schema" for local sites; severity-classification.md:47 flags only total absence of an org/business entity on the homepage
note: LocalBusiness satisfies the organization-entity requirement; "Organization schema" reads as the entity, not the literal generic @type.

R26 | class: true
deciding-evidence: code: ecommerce-seo-validation.md:146 requires offers.availability vs schema-structured-data-guide.md:70 marks it Recommended/Medium; corroborated by dated primary source https://developers.google.com/search/docs/appearance/structured-data/merchant-listing (fetched; page states "Last updated 2026-09-08 UTC") which lists availability under Recommended properties of Offer
note: Google does not require offers.availability for merchant listings; the subroutine Required overclaims. Library (aligned with Google) wins.

R27 | class: true
deciding-evidence: code: ecommerce-seo-validation.md:139-142 requires description, sku, brand.name vs schema-structured-data-guide.md Product table (lines 62-70) which omits them; corroborated by the same merchant-listing doc (updated 2026-09-08) where Product required = name, image only
note: Required sets differ; Google required set matches the library, not the subroutine. Library wins.

R28 | class: excluded
deciding-evidence: none — flagged excluded-line; owned by the stale-and-math-facts leaf
note: rel=next/prev check at ecommerce-seo-validation.md:190 verified as quoted; no evidence search per flag.

R29 | class: true (no-evidence)
deciding-evidence: none: ecommerce-seo-validation.md:174 permits self-referencing canonicals on separate-page variants while the line 182 flag and the line 273 severity row penalize variants lacking a parent canonical; no file states which variant class is exempt
note: Real internal tension in one file; no evidence decides which rule is correct — judge path.

R30 | class: look-alike
deciding-evidence: code: severity-classification.md:100-105 binds the verdict vocabulary; "blocking High" at security-audit.md:153-154 uses "blocking" as informal must-emit emphasis, consistent with informal use in the same file (line 192, crawl-blocking)
note: "Blocking" is not a verdict override; a High still yields needs-work per the verdict table.

R31 | class: look-alike
deciding-evidence: code: spider-findings-triage.md:86-110 uses the consumer-pack error/warning/info scale (consumer-design-notes.md:27-30) for findings.json; security-audit.md:133-135 uses Critical/High/Medium/Low for the audit report
note: Two severity scales for two different artifacts (same as R07); outputs never merge, so no mapping is needed.

R32 | class: true
deciding-evidence: code: whole-skill-validation.md:55-77 defines V2=Crawling, V3=Site Architecture, V6=Security & Technical; security-audit.md:107 claims V6 (consistent), but ecommerce-seo-validation.md:116 claims V2-V3 and content-cluster-validation.md:116 claims V3, which collide with the phase file V-map
note: Phase file owns step numbering; the leaf "V2-V3" and "V3" labels are stale (ecommerce checks actually span V3/V4/V8). Phase file wins.

R33 | class: look-alike
deciding-evidence: code: SKILL.md:44-45 defines business_scope (LOCAL, NATIONAL, ECOMMERCE); sibling leaves use "scope is national/ecommerce" as the same informal label (content-cluster-validation.md:116, ecommerce-schema-recommendation.md:109)
note: "scope is ecommerce" is a loose name for business_scope=ECOMMERCE used consistently across leaves; not a real enum contradiction.

R34 | class: look-alike
deciding-evidence: code: site-architecture-guide.md:32 checks key pages within 3 clicks; line 55 checks most pages within 4 levels — different populations (key vs most) and different units (click depth vs route-nesting levels)
note: Distinct checks on distinct sets; no shared metric to collide.

R35 | class: look-alike
deciding-evidence: code: site-architecture-guide.md:55 fails only when "most pages" exceed 4 levels (aggregate distribution, Medium); line 56 flags any individual 5+ level page (Low)
note: A single deep page fails only the second check; the severity split is aggregate-vs-single, so both coexist.

R36 | class: look-alike
deciding-evidence: code: site-architecture-guide.md:32 fails a check at beyond 3 clicks while severity-classification.md:36 rates the defect only at 5+ clicks; both Medium
note: Check threshold vs defect threshold is normal banding; same severity means no scoring conflict.

R37 | class: true
deciding-evidence: dated-source: https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls (fetched; "Last updated 2026-07-10 UTC"): signals from other sites to the source URL "get consolidated" with links to the canonical target, and redirects are a strong canonicalization signal — no equity loss stated; https://developers.google.com/search/docs/crawling-indexing/301-redirects (fetched; updated 2026-04-14) likewise contains no percentage loss
note: source-unfetchable for the direct refutation (Gary Illyes 2016 tweet id 757552669457362944) — web.archive.org returned 429/Temporarily Offline for https://web.archive.org/web/2017/https://twitter.com/methode/status/757552669457362944 and the CDX API. No primary source supports "~90%"; the figure is 2010-era and stale.

R38 | class: look-alike
deciding-evidence: code: ecommerce-seo-validation.md:271 rates absence of the whole BreadcrumbList block Medium; schema-structured-data-guide.md:52-58 rates missing fields inside a present block Critical/High
note: Different granularity (missing block vs missing field within a block); both can coexist.

R39 | class: look-alike
deciding-evidence: code: whole-skill-planning.md:64-72 groups P2-P4 as one scope-dispatched meta+schema block with content-cluster-mapping in the Extra column; the leaf "Step P3" at content-cluster-mapping.md:109 sits inside that block
note: The phase file numbers blocks, leaves label sub-steps; P3 is inside P2-P4, so both can coexist.

R40 | class: true
deciding-evidence: code: meta-tag-generation.md:107 and national-meta-tag-generation.md:109 put meta tags at P2-P3; all three schema leaves (schema-recommendation.md:109, national-schema-recommendation.md:109, ecommerce-schema-recommendation.md:109) claim P4; ecommerce-meta-tag-generation.md:109 claims P2-P4, overlapping the schema step
note: Repo convention puts meta=P2-P3 and schema=P4; the ecommerce leaf P2-P4 range is stale. Majority wins.

R41 | class: true
deciding-evidence: code: national-meta-tag-generation.md:162/184 (140-155) vs on-page-elements-guide.md:46,52 (150-160) — national outputs at 140-149 or 156-160 fail the library criterion
note: Same conflict as R12/R13; library wins.

R42 | class: true
deciding-evidence: code: whole-skill-validation.md:176 "Description lengths are 150-160 characters" is unscoped; national-meta-tag-generation.md:162 permits 140-155
note: National outputs at 140-149 fail the shared planning checklist. Checklist/library win; the national leaf band is the outlier.

R43 | class: look-alike
deciding-evidence: code: meta-tag-generation.md:152 (150-160) is the LOCAL leaf; national-meta-tag-generation.md:162 (140-155) is the NATIONAL leaf — each applies to a different business_scope
note: Route-specific ranges can coexist pairwise; the real collisions are with the shared validation checklist (R42) and library (R41).

R44 | class: true
deciding-evidence: code: schema-recommendation.md:105 declares itself authoritative and line 130 states Google cannot resolve cross-page @id (every page must carry the org entity); national-schema-recommendation.md:125/136 prescribes full org on homepage referenced by @id elsewhere
note: Direct contradiction; authoritative file plus whole-skill-validation.md:181-183 win.

R45 | class: true
deciding-evidence: code: ecommerce-schema-recommendation.md:131/250 defines the org on HOME only; schema-recommendation.md:398 self-contained check requires the org entity on every page; schema-structured-data-guide.md detection step 4 requires same-page @id resolution
note: Ecommerce leaf homepage-only org contradicts the self-contained rule. Authoritative leaf + guide + validation checklist win.

R46 | class: true
deciding-evidence: code: whole-skill-validation.md:181-183 checklist requires self-contained per-page schema and no cross-page @id references; national-schema-recommendation.md:136 defines org on HOME only
note: National leaf fails both checklist items. Checklist + authoritative leaf win.

R47 | class: true
deciding-evidence: confirmed same-field consumer: subroutines/validation/ecommerce-seo-validation.md:236-242 requires BreadcrumbList JSON-LD on all page types; line 271 assigns a Medium finding for Missing BreadcrumbList and line 298 requires verification on all page types. FUNCTIONAL is a page type declared by subroutines/planning/ecommerce-schema-recommendation.md:150. The shipped ecommerce-website blueprint selects planning-ecommerce at lines 25-29, then validation-ecommerce at lines 194-198; SKILL.md resolves validation-ecommerce to the ecommerce validation procedure. That reader checks the exact emitted BreadcrumbList field and has no FUNCTIONAL/noindex exemption.
note: Confirmed by B on 2026-10-05 through the source route and the real injected validation procedure. The old no-BreadcrumbList FUNCTIONAL recommendation fails the existing all-page-types consumer contract; the chosen BreadcrumbList recommendation satisfies it. This consumer evidence replaces the original majority rationale. Evidence decides B, so the existing fix prefix remains correct and the judge's A pick remains a disagreement. Judge calibration stays 28/32. No count-based tie or new policy decision is used.

R48 | class: policy-blocked
deciding-evidence: code: whole-skill-planning.md:50-51 P0 detection consumes B2B2C and B2B Commerce; SKILL.md:42 input description omits both; the identical description string is byte-duplicated across all six planning leaves (meta-tag-generation.md:21 and siblings)
note: Real enum mismatch, but the only conflicting side inside scope is a byte-stable description: value. Per flags → policy-blocked.

R49 | class: true
deciding-evidence: code: compute-audit-batches.md:48 "Extract all pages with their template types (HOME, LOCATION, SERVICE, SERVICE-LOCATION, CUSTOM, SECONDARY)" vs schema-recommendation.md:166-167 (adds SERVICE-AREA, SERVICE-AREA-COMBO) and arch-create-ia/kit/contracts.md:18-21 (9 local types); Step 1 "extract all pages" and the checklist "All pages from IA accounted for" admit no sampling exemption
note: A SAB IA emits SERVICE-AREA types the enumeration drops; national and ecommerce type sets are absent too. Schema/IA taxonomy wins; the batch enumeration is incomplete.

R50 | class: look-alike
deciding-evidence: code: meta-plan-summary.js is plain .js and runs under node — test-verify/subroutines/verify/meta-content-coverage.md:59,72 also invoke it with node; bun is reserved for .ts scripts (batch-lane.ts, inject-context.ts)
note: Runner choice differs by file type consistently across the repo (.js → node, .ts → bun); not stale.

R51 | class: true
deciding-evidence: code: whole-skill-planning.md is 89 lines with no "## Output" section; the only Output section in the skill is whole-skill-validation.md:133 with "### Planning Mode Deliverables" at lines 135-144
note: Dangling pointer verified. Fix targets either P5 (lines 78-83) in-file or the surviving deliverable block in whole-skill-validation.md.

R52 | class: look-alike
deciding-evidence: code: whole-skill-validation.md:144 sits under "### Planning Mode Deliverables" and line 155 under "### Validation Mode Deliverables" — one filename convention per mode; SKILL.md Startup Contract makes handoff.outputs.log_path authoritative anyway
note: Two conventions for two modes in one section; no conflicting assignment to the same mode.
