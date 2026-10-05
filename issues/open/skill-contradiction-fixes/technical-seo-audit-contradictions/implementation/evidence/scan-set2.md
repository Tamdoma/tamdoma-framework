## scan set 2 (libraries/, validation/, finalize/)

Paths below are relative to .claude/skills/test-audit-technical-seo/ unless absolute.

S2-01 | class: true | flags: [none]
A: libraries/on-page-elements-guide.md:52 "- **Optimal:** 150-160 characters"
B: subroutines/planning/national-meta-tag-generation.md:162 "- Length: 140-155 characters optimal (hard max: 155)"
kind: contradiction
note: Known live example confirmed verbatim; meta description optimal ranges differ and planning sets a hard max of 155 that A's optimum exceeds.

S2-02 | class: true | flags: [none]
A: libraries/on-page-elements-guide.md:53 "- **Maximum display:** ~155-160 characters"
B: subroutines/planning/national-meta-tag-generation.md:162 "- Length: 140-155 characters optimal (hard max: 155)"
kind: contradiction
note: Same conflict at the maximum boundary; on-page guide permits up to 160 where planning caps at 155.

S2-03 | class: true | flags: [none]
A: libraries/crawling-indexation-guide.md:29 "| Sitemap exists | Honest HTTP request for the sitemap URL without a browser User-Agent | Glob `**/sitemap*.xml` | High |"
B: subroutines/validation/crawling-analysis.md:71 "| Missing sitemap | Medium | Discovery delays |"
kind: contradiction
note: Same check (sitemap presence) assigned High by the library and Medium by the subroutine.

S2-04 | class: true | flags: [none]
A: subroutines/validation/crawling-analysis.md:71 "| Missing sitemap | Medium | Discovery delays |"
B: libraries/severity-classification.md:24 "| Missing XML sitemap | High | Discovery issues |"
kind: contradiction
note: Subroutine severity table contradicts the shared severity classification for the same finding.

S2-05 | class: true | flags: [none]
A: subroutines/validation/crawling-analysis.md:74 "| Sitemap has 404 URLs | Medium | Crawl budget waste |"
B: libraries/severity-classification.md:25 "| Sitemap contains 404 pages | High | Wasted crawl budget |"
kind: contradiction
note: Same finding (non-200/404 URLs in sitemap) rated Medium vs High.

S2-06 | class: true | flags: [none]
A: subroutines/validation/crawling-analysis.md:72 "| Missing canonical | Medium | Duplicate content |"
B: libraries/crawling-indexation-guide.md:46 "| Present on all pages | Sample pages | Grep for `rel=\"canonical\"` | High |"
kind: contradiction
note: Missing canonical rated Medium in subroutine but the library's canonical-presence check fails at High; severity-classification.md:26 also says "Missing canonical tags | High".

S2-07 | class: true | flags: [none]
A: subroutines/validation/security-audit.md:133 "| Strict-Transport-Security | Force HTTPS | High |"
B: libraries/security-technical-guide.md:35 "| Strict-Transport-Security (HSTS) | Force HTTPS | Medium |"
kind: contradiction
note: Missing HSTS rated High in the subroutine vs Medium in the library it implements.

S2-08 | class: true | flags: [none]
A: subroutines/validation/security-audit.md:134 "| X-Content-Type-Options | Prevent MIME sniffing | Medium |"
B: libraries/security-technical-guide.md:38 "| X-Content-Type-Options | Prevent MIME sniffing | Low |"
kind: contradiction
note: Same header missing rated Medium vs Low.

S2-09 | class: true | flags: [none]
A: subroutines/validation/security-audit.md:135 "| X-Frame-Options | Prevent clickjacking | Medium |"
B: libraries/security-technical-guide.md:37 "| X-Frame-Options | Prevent clickjacking | Low |"
kind: contradiction
note: Same header missing rated Medium vs Low.

S2-10 | class: true | flags: [none]
A: subroutines/validation/security-audit.md:184 "- No chains longer than 2 redirects"
B: libraries/security-technical-guide.md:105 "(2 hops - flag as Medium)"
kind: contradiction
note: Subroutine treats a 2-hop chain as within the limit; the library's own example flags 2 hops as Medium severity (see also security-technical-guide.md:100 "Flag chains > 1 hop"). security-audit.md:178 "Redirect chains (max 2 hops)" states the same limit.

S2-11 | class: unsure | flags: [none]
A: libraries/severity-classification.md:60 "| Redirect chains (2-4) | Medium | Slows crawling |"
B: subroutines/validation/security-audit.md:184 "- No chains longer than 2 redirects"
kind: contradiction
note: Classification makes 2-4-hop chains a Medium defect; subroutine's 2-hop limit might mean "flag beyond 2" (consistent) or "2 hops is fine" (conflict). Wording ambiguous.

S2-12 | class: true | flags: [none]
A: libraries/mobile-indexing-guide.md:46 "| Same primary content | Compare mobile/desktop | High |"
B: libraries/severity-classification.md:71 "| Different content on mobile | Medium | Indexing may vary |"
kind: contradiction
note: Content-parity failure rated High in the mobile guide vs Medium in the classification.

S2-13 | class: look-alike | flags: [none]
A: libraries/severity-classification.md:35 "| Orphan pages (no links) | High | Won't be discovered |"
B: subroutines/validation/content-cluster-validation.md:215 "| Orphaned content page | Medium | Page lacks cluster authority, may underperform |"
kind: contradiction
note: May coexist: classification covers site-wide orphans with no inbound links; the cluster subroutine covers pages outside the cluster map that may still be linked elsewhere. Different scope, same label.

S2-14 | class: look-alike | flags: [none]
A: libraries/severity-classification.md:47 "| No Organization schema on homepage | High | Knowledge panel missed |"
B: libraries/schema-structured-data-guide.md:13 "**Note:** Generic `Organization` schema is only needed for non-local businesses (corporations, nonprofits). For local service businesses, LocalBusiness subtypes provide richer semantic data. See **Canonical LocalBusiness Subtypes Reference** below."
kind: contradiction
note: Classification penalizes missing Organization on any homepage; the guide exempts local businesses that use a LocalBusiness subtype. Could coexist if "Organization schema" is read as "any org/business entity".

S2-15 | class: true | flags: [none]
A: subroutines/validation/ecommerce-seo-validation.md:146 "| `offers.availability` | Yes | Schema.org availability URL |"
B: libraries/schema-structured-data-guide.md:70 "| offers.availability | Recommended | Medium |"
kind: contradiction
note: Same Product field listed as required by the ecommerce subroutine and merely recommended by the library.

S2-16 | class: true | flags: [none]
A: subroutines/validation/ecommerce-seo-validation.md:141 "| `sku` | Yes | Non-empty string |"
B: libraries/schema-structured-data-guide.md:62 "| Field | Required | Severity if Missing |"
kind: contradiction
note: Ecommerce subroutine also requires `description` (line 139) and `brand.name` (line 142); the library's Product required-field table (lines 62-70) contains neither. Required-field lists differ.

S2-17 | class: true | flags: [excluded-line]
A: subroutines/validation/ecommerce-seo-validation.md:190 "| rel=next/prev | `<link rel=\"next\">` and `<link rel=\"prev\">` in `<head>` | Both present on intermediate pages |"
B: external truth — Google retired rel=next/prev as an indexing signal (announced March 2019; unused for years before)
kind: stale-fact
note: Excluded line owned by the stale-and-math-facts leaf; recorded here per brief, not to be fixed in this leaf.

S2-18 | class: unsure | flags: [none]
A: subroutines/validation/ecommerce-seo-validation.md:174 "| Variant as separate page (e.g., `/product-red`) | Self-referencing canonical OR canonical to parent product |"
B: subroutines/validation/ecommerce-seo-validation.md:273 "| Variant pages without canonical to parent | Medium | Near-duplicate index entries |"
kind: contradiction
note: Line 174 permits self-referencing canonicals for separate-page variants; line 273 (and the flag at line 182) penalizes variants without canonical-to-parent. Internal tension; which variants are permitted self-canonicals is unclear.

S2-19 | class: unsure | flags: [none]
A: subroutines/validation/security-audit.md:153 "- Emit a blocking High finding when an analytics CSP hint origin is missing from the emitted CSP. Name each missing directive and origin."
B: libraries/severity-classification.md:103 "| High > 0 | `needs-work` | At least one significant issue |"
kind: contradiction
note: "Blocking" suggests verdict critical-issues, but under the shared verdict rules a High finding only yields needs-work. Term may be informal rather than a verdict override.

S2-20 | class: look-alike | flags: [none]
A: subroutines/validation/spider-findings-triage.md:109 "| `security-header` | explicit missing CSP or explicit missing `X-Content-Type-Options` | `warning` | Important hardening still needed. |"
B: subroutines/validation/security-audit.md:134 "| X-Content-Type-Options | Prevent MIME sniffing | Medium |"
kind: contradiction
note: Different severity scales (error/warning/info vs Critical/High/Medium/Low) applied to the same header facts; mapping between scales is undefined, so it may coexist.

S2-21 | class: true | flags: [none]
A: subroutines/validation/security-audit.md:107 "Invoke during Validation Mode (Step V6) of test-audit-technical-seo."
B: subroutines/validation/ecommerce-seo-validation.md:116 "Invoke during Validation Mode (Step V2-V3) of test-audit-technical-seo when scope is **ecommerce**."
kind: contradiction
note: Step labels conflict with subroutines/phases/whole-skill-validation.md where V6 = Security & Technical Audit (line 73) and V2/V3 = crawling/architecture; ecommerce validation's "Step V2-V3" spans crawling and architecture steps it does not run. Same-class rows: content-cluster-validation.md:116 claims Step V3 which the phase file assigns to Site Architecture.

S2-22 | class: unsure | flags: [none]
A: subroutines/validation/ecommerce-seo-validation.md:116 "Invoke during Validation Mode (Step V2-V3) of test-audit-technical-seo when scope is **ecommerce**."
B: subroutines/validation/ecommerce-seo-validation.md:8 "    description: Mode selector (setup|crawl|planning|validation|full|crawl-only|architecture-only|security-only)"
kind: wrong-fact
note: "scope is ecommerce" does not exist in the scope enum; ECOMMERCE belongs to business_scope, not scope. Probably a loose label, not a real contradiction.

S2-23 | class: look-alike | flags: [none]
A: libraries/site-architecture-guide.md:32 "| Key pages within 3 clicks | Analyze link depth | Check navigation structure | Medium |"
B: libraries/site-architecture-guide.md:55 "| Most pages within 4 levels | Calculate click depth | Analyze route nesting | Medium |"
kind: contradiction
note: 3-click target for key pages vs 4-level target for most pages; can coexist because "key pages" and "most pages" are different sets, and clicks differ from route depth.

S2-24 | class: unsure | flags: [none]
A: libraries/site-architecture-guide.md:55 "| Most pages within 4 levels | Calculate click depth | Analyze route nesting | Medium |"
B: libraries/site-architecture-guide.md:56 "| No excessively deep pages | Identify 5+ level pages | Check route depth | Low |"
kind: contradiction
note: A page at level 5 fails both adjacent checks yet is scored Medium by the first and Low by the second; internal severity inconsistency for the same depth condition.

S2-25 | class: look-alike | flags: [none]
A: libraries/site-architecture-guide.md:32 "| Key pages within 3 clicks | Analyze link depth | Check navigation structure | Medium |"
B: libraries/severity-classification.md:36 "| Important pages 5+ clicks deep | Medium | Less crawl priority |"
kind: contradiction
note: Check threshold at 3 clicks vs defect threshold at 5+ clicks; depth-4 key pages fail the check but not the classification defect. Both Medium, so the gap may be intentional banding.

S2-26 | class: unsure | flags: [none]
A: libraries/security-technical-guide.md:68 "| 301 | Permanent redirect | Passes ~90% link equity | Check chains |"
B: external truth — Google has stated redirects pass full PageRank (no ~90% loss); the ~90% figure traces to a retired 2010-era claim
kind: stale-fact
note: Possible stale external fact; not verified by this scan and contradicted by no in-repo line, so unsure.

S2-27 | class: look-alike | flags: [none]
A: subroutines/validation/ecommerce-seo-validation.md:271 "| Missing BreadcrumbList | Medium | No breadcrumb rich results |"
B: libraries/schema-structured-data-guide.md:52 "| @type | Yes | Critical |"
kind: contradiction
note: Ecommerce rates a missing BreadcrumbList Medium while the library rates missing required fields inside BreadcrumbList Critical/High; different granularity (absent block vs absent field), may coexist.

clean: libraries/international-seo-guide.md
clean: subroutines/validation/spider-findings-ingest.md
clean: subroutines/finalize/audit-merge.md
