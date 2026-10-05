# rows.md — merged scan record (52 candidates, renumbered R01..Rn in set order)
Quotes and file:line references below are normalized against base `e612d10ee07104ad28aa51abe8a1a6520b4dad76`. Proposed scan classes are retained here. Final classes and deciding evidence are in verdicts.md and decisions.md. Original scanner records are retained separately.

## scan set 1 (SKILL.md, kit/, docs/)

R01 | class: unsure | flags: [none]
A: .claude/skills/test-audit-technical-seo/SKILL.md:29 "description: "Mode selector (setup|crawl|planning|validation|full|crawl-only|architecture-only|security-only)""
B: .claude/skills/test-audit-technical-seo/SKILL.md:287 "analysis:"
kind: contradiction
note: Routes analysis, prep, finalize, redirect-inventory (lines 287, 311, 314, 316) have no scope key, and the local-planning table at 375-380 maps only the 8 enum values, so Direct Mode can never reach them; unsure because routes may be controller-selected outside scope.

R02 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/kit/quickref.md:17 "Default-loaded context for `test-audit-technical-seo`. This quickref anchors the two modes, the kit templates, and when to load deep libraries."
B: .claude/skills/test-audit-technical-seo/SKILL.md:29 "description: "Mode selector (setup|crawl|planning|validation|full|crawl-only|architecture-only|security-only)""
kind: stale-fact
note: Quickref documents only planning and validation modes (lines 129-132); setup/crawl spider modes and the 4 validation sub-scopes are absent, and SKILL.md:6 description advertises "spider modes" as a third workflow.

R03 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/kit/orchestration.md:22 "Validation mode detects live-site versus codebase audit mode, reads the default-loaded technical SEO libraries, evaluates the applicable crawlability, indexation, architecture, schema, international SEO, security, mobile, and on-page dimensions, classifies findings by severity, and writes the audit report plus execution log."
B: .claude/skills/test-audit-technical-seo/SKILL.md:145 "libraries: []"
kind: contradiction
note: context_loading.always.libraries is empty, so no library is default-loaded at the skill level; only per-target blocks load them. SKILL.md:407 also says "Default-loaded technical SEO libraries remain the source for audit procedures."

R04 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/kit/audit-report-template.md:7 "scope: [full|crawl-only|architecture-only|security-only]"
B: .claude/skills/test-audit-technical-seo/SKILL.md:380 "| `validation`, `full`, `crawl-only`, `architecture-only`, `security-only` | `phases/whole-skill-validation` |"
kind: contradiction
note: The audit report frontmatter enum cannot record a run performed under scope=validation even though validation is an advertised scope that produces the audit report.

R05 | class: unsure | flags: [none]
A: .claude/skills/test-audit-technical-seo/SKILL.md:21 "- key: meta-mapping"
B: .claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md:108 "- **Next Skill:** dev-build-astro"
kind: stale-fact
note: produces block registers meta-mapping to dev-extract-batch (SKILL.md:23-24) and schema-recommendations to dev-assemble-batch (SKILL.md:19-20), but both kit templates and audit-report-template.md:215 name dev-build-astro; external corroboration in S1-11.

R06 | class: unsure | flags: [none]
A: .claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md:9 "- `findings.json`"
B: .claude/skills/test-audit-technical-seo/SKILL.md:12 "produces:"
kind: contradiction
note: The promoted deliverable pack is findings.json + remediation-plan.md but neither key appears in produces (only existing-url-inventory, schema-recommendations, meta-mapping); unsure because the pack may be produced by a different skill or promotion step.

R07 | class: look-alike | flags: [none]
A: .claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md:27 "Severity:"
B: .claude/skills/test-audit-technical-seo/kit/audit-report-template.md:9 "verdict: [pass|needs-work|critical-issues]"
kind: look-alike
note: Two distinct taxonomies coexist if the consumer pack (error/warning/info, fixability, 31 ingest categories) describes a different deliverable than the human audit report (Critical/High/Medium/Low); a reader can apply each to its own artifact, though nothing in the files states the boundary.

R08 | class: unsure | flags: [none]
A: .claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md:8 "business_type: [PLB or SAB]"
B: .claude/skills/test-audit-technical-seo/SKILL.md:42 "description: "Business type (PLB, SAB, B2B, B2C, D2C, marketplace)""
kind: contradiction
note: Template enum covers only 2 of 6 business_type values; possibly intentional if this template is local-only, but the file does not say so (same for schema-recommendations-template.md:7).

R09 | class: unsure | flags: [none]
A: .claude/skills/test-audit-technical-seo/kit/quickref.md:5 "- path: libraries/severity-classification.md"
B: .claude/skills/test-audit-technical-seo/kit/quickref.md:40 "## When to Load Full Libraries"
kind: contradiction
note: bindings lists all 8 libraries as bound/default context, yet lines 150-158 say to load 5 of them on-demand; if bindings attach all 8, nothing remains to load on-demand.

R10 | class: look-alike | flags: [none]
A: .claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md:89 "| SECONDARY | `[Page Title] - [Business Name]` |"
B: .claude/skills/test-audit-technical-seo/kit/schema-recommendations-template.md:232 "### SERVICE-AREA Template (SAB only)"
kind: look-alike
note: The schema template enumerates 7 template types including SERVICE-AREA (SAB-only) and SERVICE-AREA-COMBO while the title-format table omits both; coexist if SAB pages fall back to CUSTOM/SECONDARY formats, but no file states that mapping.

R11 | class: unsure | flags: [external-side]
A: .claude/skills/test-audit-technical-seo/SKILL.md:20 "input: schema_recommendations_path"
B: .claude/skills/dev-build-astro/SKILL.md:55 "description: "Path to seo-planning schema-recommendations.md from Phase 2c/2b (authoritative source for structured-data recommendations when supplied)""
kind: stale-fact
note: produces registers schema_recommendations_path as input of dev-assemble-batch and meta_mapping_path as input of dev-extract-batch, but neither of those SKILL.md files declares those keys while dev-build-astro declares both (lines 50,53); one side is stale.

clean: .claude/skills/test-audit-technical-seo/kit/meta-mapping-template.md
## scan set 2 (libraries/, validation/, finalize/)

Paths below are relative to .claude/skills/test-audit-technical-seo/ unless absolute.

R12 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/libraries/on-page-elements-guide.md:52 "- **Optimal:** 150-160 characters"
B: .claude/skills/test-audit-technical-seo/subroutines/planning/national-meta-tag-generation.md:162 "- Length: 140-155 characters optimal (hard max: 155)"
kind: contradiction
note: Known live example confirmed verbatim; meta description optimal ranges differ and planning sets a hard max of 155 that A's optimum exceeds.

R13 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/libraries/on-page-elements-guide.md:53 "- **Maximum display:** ~155-160 characters"
B: .claude/skills/test-audit-technical-seo/subroutines/planning/national-meta-tag-generation.md:162 "- Length: 140-155 characters optimal (hard max: 155)"
kind: contradiction
note: Same conflict at the maximum boundary; on-page guide permits up to 160 where planning caps at 155.

R14 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/libraries/crawling-indexation-guide.md:29 "| Sitemap exists | Honest HTTP request for the sitemap URL without a browser User-Agent | Glob `**/sitemap*.xml` | High |"
B: .claude/skills/test-audit-technical-seo/subroutines/validation/crawling-analysis.md:71 "| Missing sitemap | Medium | Discovery delays |"
kind: contradiction
note: Same check (sitemap presence) assigned High by the library and Medium by the subroutine.

R15 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/subroutines/validation/crawling-analysis.md:71 "| Missing sitemap | Medium | Discovery delays |"
B: .claude/skills/test-audit-technical-seo/libraries/severity-classification.md:24 "| Missing XML sitemap | High | Discovery issues |"
kind: contradiction
note: Subroutine severity table contradicts the shared severity classification for the same finding.

R16 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/subroutines/validation/crawling-analysis.md:74 "| Sitemap has 404 URLs | Medium | Crawl budget waste |"
B: .claude/skills/test-audit-technical-seo/libraries/severity-classification.md:25 "| Sitemap contains 404 pages | High | Wasted crawl budget |"
kind: contradiction
note: Same finding (non-200/404 URLs in sitemap) rated Medium vs High.

R17 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/subroutines/validation/crawling-analysis.md:72 "| Missing canonical | Medium | Duplicate content |"
B: .claude/skills/test-audit-technical-seo/libraries/crawling-indexation-guide.md:46 "| Present on all pages | Sample pages | Grep for `rel="canonical"` | High |"
kind: contradiction
note: Missing canonical rated Medium in subroutine but the library's canonical-presence check fails at High; severity-classification.md:26 also says "Missing canonical tags | High".

R18 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md:133 "| Strict-Transport-Security | Force HTTPS | High |"
B: .claude/skills/test-audit-technical-seo/libraries/security-technical-guide.md:35 "| Strict-Transport-Security (HSTS) | Force HTTPS | Medium |"
kind: contradiction
note: Missing HSTS rated High in the subroutine vs Medium in the library it implements.

R19 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md:134 "| X-Content-Type-Options | Prevent MIME sniffing | Medium |"
B: .claude/skills/test-audit-technical-seo/libraries/security-technical-guide.md:38 "| X-Content-Type-Options | Prevent MIME sniffing | Low |"
kind: contradiction
note: Same header missing rated Medium vs Low.

R20 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md:135 "| X-Frame-Options | Prevent clickjacking | Medium |"
B: .claude/skills/test-audit-technical-seo/libraries/security-technical-guide.md:37 "| X-Frame-Options | Prevent clickjacking | Low |"
kind: contradiction
note: Same header missing rated Medium vs Low.

R21 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md:184 "- No chains longer than 2 redirects"
B: .claude/skills/test-audit-technical-seo/libraries/security-technical-guide.md:105 "(2 hops - flag as Medium)"
kind: contradiction
note: Subroutine treats a 2-hop chain as within the limit; the library's own example flags 2 hops as Medium severity (see also security-technical-guide.md:100 "Flag chains > 1 hop"). security-audit.md:178 "Redirect chains (max 2 hops)" states the same limit.

R22 | class: unsure | flags: [none]
A: .claude/skills/test-audit-technical-seo/libraries/severity-classification.md:60 "| Redirect chains (2-4) | Medium | Slows crawling |"
B: .claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md:184 "- No chains longer than 2 redirects"
kind: contradiction
note: Classification makes 2-4-hop chains a Medium defect; subroutine's 2-hop limit might mean "flag beyond 2" (consistent) or "2 hops is fine" (conflict). Wording ambiguous.

R23 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/libraries/mobile-indexing-guide.md:46 "| Same primary content | Compare mobile/desktop | High |"
B: .claude/skills/test-audit-technical-seo/libraries/severity-classification.md:71 "| Different content on mobile | Medium | Indexing may vary |"
kind: contradiction
note: Content-parity failure rated High in the mobile guide vs Medium in the classification.

R24 | class: look-alike | flags: [none]
A: .claude/skills/test-audit-technical-seo/libraries/severity-classification.md:35 "| Orphan pages (no links) | High | Won't be discovered |"
B: .claude/skills/test-audit-technical-seo/subroutines/validation/content-cluster-validation.md:215 "| Orphaned content page | Medium | Page lacks cluster authority, may underperform |"
kind: contradiction
note: May coexist: classification covers site-wide orphans with no inbound links; the cluster subroutine covers pages outside the cluster map that may still be linked elsewhere. Different scope, same label.

R25 | class: look-alike | flags: [none]
A: .claude/skills/test-audit-technical-seo/libraries/severity-classification.md:47 "| No Organization schema on homepage | High | Knowledge panel missed |"
B: .claude/skills/test-audit-technical-seo/libraries/schema-structured-data-guide.md:13 "**Note:** Generic `Organization` schema is only needed for non-local businesses (corporations, nonprofits). For local service businesses, LocalBusiness subtypes provide richer semantic data. See **Canonical LocalBusiness Subtypes Reference** below."
kind: contradiction
note: Classification penalizes missing Organization on any homepage; the guide exempts local businesses that use a LocalBusiness subtype. Could coexist if "Organization schema" is read as "any org/business entity".

R26 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md:146 "| `offers.availability` | Yes | Schema.org availability URL |"
B: .claude/skills/test-audit-technical-seo/libraries/schema-structured-data-guide.md:70 "| offers.availability | Recommended | Medium |"
kind: contradiction
note: Same Product field listed as required by the ecommerce subroutine and merely recommended by the library.

R27 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md:141 "| `sku` | Yes | Non-empty string |"
B: .claude/skills/test-audit-technical-seo/libraries/schema-structured-data-guide.md:62 "| Field | Required | Severity if Missing |"
kind: contradiction
note: Ecommerce subroutine also requires `description` (line 139) and `brand.name` (line 142); the library's Product required-field table (lines 62-70) contains neither. Required-field lists differ.

R28 | class: true | flags: [excluded-line]
A: .claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md:190 "| rel=next/prev | `<link rel="next">` and `<link rel="prev">` in `<head>` | Both present on intermediate pages |"
B: external truth — Google retired rel=next/prev as an indexing signal (announced March 2019; unused for years before)
kind: stale-fact
note: Excluded line owned by the stale-and-math-facts leaf; recorded here per brief, not to be fixed in this leaf.

R29 | class: unsure | flags: [none]
A: .claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md:174 "| Variant as separate page (e.g., `/product-red`) | Self-referencing canonical OR canonical to parent product |"
B: .claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md:273 "| Variant pages without canonical to parent | Medium | Near-duplicate index entries |"
kind: contradiction
note: Line 174 permits self-referencing canonicals for separate-page variants; line 273 (and the flag at line 182) penalizes variants without canonical-to-parent. Internal tension; which variants are permitted self-canonicals is unclear.

R30 | class: unsure | flags: [none]
A: .claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md:153 "- Emit a blocking High finding when an analytics CSP hint origin is missing from the emitted CSP. Name each missing directive and origin."
B: .claude/skills/test-audit-technical-seo/libraries/severity-classification.md:103 "| High > 0 | `needs-work` | At least one significant issue |"
kind: contradiction
note: "Blocking" suggests verdict critical-issues, but under the shared verdict rules a High finding only yields needs-work. Term may be informal rather than a verdict override.

R31 | class: look-alike | flags: [none]
A: .claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md:109 "| `security-header` | explicit missing CSP or explicit missing `X-Content-Type-Options` | `warning` | Important hardening still needed. |"
B: .claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md:134 "| X-Content-Type-Options | Prevent MIME sniffing | Medium |"
kind: contradiction
note: Different severity scales (error/warning/info vs Critical/High/Medium/Low) applied to the same header facts; mapping between scales is undefined, so it may coexist.

R32 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md:107 "Invoke during Validation Mode (Step V6) of test-audit-technical-seo."
B: .claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md:116 "Invoke during Validation Mode (Step V2-V3) of test-audit-technical-seo when scope is **ecommerce**."
kind: contradiction
note: Step labels conflict with subroutines/phases/whole-skill-validation.md where V6 = Security & Technical Audit (line 73) and V2/V3 = crawling/architecture; ecommerce validation's "Step V2-V3" spans crawling and architecture steps it does not run. Same-class rows: content-cluster-validation.md:116 claims Step V3 which the phase file assigns to Site Architecture.

R33 | class: unsure | flags: [none]
A: .claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md:116 "Invoke during Validation Mode (Step V2-V3) of test-audit-technical-seo when scope is **ecommerce**."
B: .claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md:8 "description: Mode selector (setup|crawl|planning|validation|full|crawl-only|architecture-only|security-only)"
kind: wrong-fact
note: "scope is ecommerce" does not exist in the scope enum; ECOMMERCE belongs to business_scope, not scope. Probably a loose label, not a real contradiction.

R34 | class: look-alike | flags: [none]
A: .claude/skills/test-audit-technical-seo/libraries/site-architecture-guide.md:32 "| Key pages within 3 clicks | Analyze link depth | Check navigation structure | Medium |"
B: .claude/skills/test-audit-technical-seo/libraries/site-architecture-guide.md:55 "| Most pages within 4 levels | Calculate click depth | Analyze route nesting | Medium |"
kind: contradiction
note: 3-click target for key pages vs 4-level target for most pages; can coexist because "key pages" and "most pages" are different sets, and clicks differ from route depth.

R35 | class: unsure | flags: [none]
A: .claude/skills/test-audit-technical-seo/libraries/site-architecture-guide.md:55 "| Most pages within 4 levels | Calculate click depth | Analyze route nesting | Medium |"
B: .claude/skills/test-audit-technical-seo/libraries/site-architecture-guide.md:56 "| No excessively deep pages | Identify 5+ level pages | Check route depth | Low |"
kind: contradiction
note: A page at level 5 fails both adjacent checks yet is scored Medium by the first and Low by the second; internal severity inconsistency for the same depth condition.

R36 | class: look-alike | flags: [none]
A: .claude/skills/test-audit-technical-seo/libraries/site-architecture-guide.md:32 "| Key pages within 3 clicks | Analyze link depth | Check navigation structure | Medium |"
B: .claude/skills/test-audit-technical-seo/libraries/severity-classification.md:36 "| Important pages 5+ clicks deep | Medium | Less crawl priority |"
kind: contradiction
note: Check threshold at 3 clicks vs defect threshold at 5+ clicks; depth-4 key pages fail the check but not the classification defect. Both Medium, so the gap may be intentional banding.

R37 | class: unsure | flags: [none]
A: .claude/skills/test-audit-technical-seo/libraries/security-technical-guide.md:68 "| 301 | Permanent redirect | Passes ~90% link equity | Check chains |"
B: external truth — Google has stated redirects pass full PageRank (no ~90% loss); the ~90% figure traces to a retired 2010-era claim
kind: stale-fact
note: Possible stale external fact; not verified by this scan and contradicted by no in-repo line, so unsure.

R38 | class: look-alike | flags: [none]
A: .claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md:271 "| Missing BreadcrumbList | Medium | No breadcrumb rich results |"
B: .claude/skills/test-audit-technical-seo/libraries/schema-structured-data-guide.md:54 "| @type | Yes | Critical |"
kind: contradiction
note: Ecommerce rates a missing BreadcrumbList Medium while the library rates missing required fields inside BreadcrumbList Critical/High; different granularity (absent block vs absent field), may coexist.

clean: libraries/international-seo-guide.md
clean: subroutines/validation/spider-findings-ingest.md
clean: subroutines/finalize/audit-merge.md
## scan set 3 (phases/, planning/, prep/)

R39 | class: unsure | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/content-cluster-mapping.md:109 "Invoke during Planning Mode (Step P3) of test-audit-technical-seo when scope is **national** and a content hub architecture exists in the IA."
B: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-planning.md:64 "### P2-P4. Generate Meta Tags + Schema (scope-dispatched)"
kind: contradiction
note: Phase table attaches the Extra content-cluster-mapping column to the P2-P4 meta/schema block; the leaf self-scopes to P3. Unclear whether P3 sits inside the P2-P4 block or is a distinct step.

R40 | class: unsure | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md:107 "Invoke during Planning Mode (Steps P2-P3) of test-audit-technical-seo."
B: .claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-meta-tag-generation.md:109 "Invoke during Planning Mode (Steps P2-P4) of test-audit-technical-seo when scope is **ECOMMERCE**."
kind: contradiction
note: Two When-to-Use step ranges disagree on whether meta-tag generation spans P2-P3 or P2-P4; schema leafs all say P4. Depends on whether the P2-P4 label covers the whole meta+schema block.

R41 | class: true | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/national-meta-tag-generation.md:162 "- Length: 140-155 characters optimal (hard max: 155)"
B: .claude/skills/test-audit-technical-seo/libraries/on-page-elements-guide.md:52 "- **Optimal:** 150-160 characters"
kind: contradiction
note: Known example, verified live; library line 46 also states 150-160 as a validation check. National descriptions at 140-149 chars pass the leaf and fail the library criterion.

R42 | class: true | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/national-meta-tag-generation.md:162 "- Length: 140-155 characters optimal (hard max: 155)"
B: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md:176 "- [ ] Description lengths are 150-160 characters"
kind: contradiction
note: The planning-mode checklist is unscoped, so national outputs at 140-149 chars fail it; the leaf's own validation line 184 repeats the 140-155 range against the same checklist item.

R43 | class: look-alike | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/national-meta-tag-generation.md:162 "- Length: 140-155 characters optimal (hard max: 155)"
B: .claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md:152 "- Length: 150-160 characters optimal"
kind: contradiction
note: Route-specific split: the local leaf scopes 150-160 and the national leaf scopes 140-155, each applying to its own scope. The real collisions with shared criteria are S3-03 and S3-04.

R44 | class: true | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md:125 "National sites use **Organization** (not LocalBusiness) as the root entity. The Organization schema appears in full on the homepage and is referenced by `@id` on inner pages."
B: .claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md:130 "Google processes structured data **page-by-page** — it cannot resolve cross-page `@id` references. Every page must therefore include the organization/business entity schema alongside its page-specific schema, so that all `@id` references are resolvable within the same `@graph`."
kind: contradiction
note: schema-recommendation.md:105 declares itself the authoritative source and states Google cannot resolve cross-page @id; the national leaf prescribes exactly that pattern.

R45 | class: true | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md:131 "| `[Home_URL]#organization` | Organization (full) | HOME page only |"
B: .claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md:398 "- [ ] **Self-Contained Check:** Does every template include the organization entity on-page (not just a bare `@id` ref)?"
kind: contradiction
note: The ecommerce leaf defines the org on HOME only and validates homepage-only at line 250; the local leaf and libraries/schema-structured-data-guide.md:114 require the org entity on every page.

R46 | class: true | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md:136 "| `[Home_URL]#organization` | Organization (full) | HOME page only |"
B: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md:182 "- [ ] No cross-page `@id` references in generated templates"
kind: contradiction
note: The planning checklist also requires every page schema be self-contained (line 181); the national leaf's homepage-only org design fails both checklist items.

R47 | class: unsure | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md:150 "| FUNCTIONAL | WebPage | None | Cart, checkout, account, search results. Apply `noindex` — no rich schema needed. |"
B: .claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md:249 "- [ ] BreadcrumbList recommended on all pages"
kind: contradiction
note: Internal conflict in one file: BreadcrumbList is a rich-results schema recommended for all pages (also section 6, all pages), yet FUNCTIONAL pages get none. Unclear whether BreadcrumbList counts as rich schema here.

R48 | class: unsure | flags: byte-stable
A: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-planning.md:51 "- `D2C` or `marketplace` or `B2B Commerce` with product catalog → **ECOMMERCE** scope"
B: .claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md:21 "description: Business type (PLB, SAB, B2B, B2C, D2C, marketplace)"
kind: stale-fact
note: P0 detection also names B2B2C (line 50); the shared input enumeration omits B2B2C and B2B Commerce. This frontmatter description is duplicated verbatim across all six planning leaves, so a fix touches all of them.

R49 | class: unsure | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/prep/compute-audit-batches.md:48 "2. Extract all pages with their template types (HOME, LOCATION, SERVICE, SERVICE-LOCATION, CUSTOM, SECONDARY)"
B: .claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md:166 "| SERVICE-AREA | - | ✓ | LocalBusiness (compact) + Service + areaServed:AdministrativeArea |"
kind: stale-fact
note: The local template taxonomy includes SERVICE-AREA and SERVICE-AREA-COMBO (line 167) absent from the batch enumeration; may be intentionally illustrative, and other scopes use different type sets.

R50 | class: unsure | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/national-meta-tag-generation.md:177 "The `## Summary` table in the emitted `meta-mapping.md` is generated by running `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <meta-mapping.md path>` after writing the mapping. Build the summary rows from the script's `plan` records and `plan_violations` output; never write summary claims in prose."
B: .claude/skills/test-audit-technical-seo/subroutines/prep/compute-audit-batches.md:109 "bun .claude/skills/_shared/scripts/batch-lane.ts fit [manifest_path] [candidate_assignments_path] test-meta-tag-batch --batch-type meta-tags"
kind: stale-fact
note: The script exists at the quoted path, but every other invocation in the skill runs bun; node is only stale if bun is the sanctioned runner. Identical node line at meta-tag-generation.md:161 and ecommerce-meta-tag-generation.md:178.

R51 | class: unsure | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-planning.md:89 "**Skip to Output section for deliverable format.**"
B: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md:133 "## Output"
kind: stale-fact
note: The planning phase file ends at line 89 and has no Output section; the only one in the skill lives in the validation phase file. Looks like a dangling pointer from when the phases were split.

R52 | class: unsure | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md:144 "**Execution Log:** `/.spec/workspaces/[workspace]/logs/testing/technical-seo/[YYYY-MM-DD]-[project]-planning.md`"
B: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md:155 "**Execution Log:** `/.spec/workspaces/[workspace]/logs/testing/technical-seo/[YYYY-MM-DD]-[domain].md`"
kind: contradiction
note: Two filename conventions in one section, reconcilable as planning-vs-validation naming, but no rule states that, and handoff.outputs.log_path overrides both anyway.

clean: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md
clean: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md
clean: .claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md
