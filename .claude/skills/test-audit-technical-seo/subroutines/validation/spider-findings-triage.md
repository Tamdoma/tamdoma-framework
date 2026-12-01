---
name: validation/spider-findings-triage
parent_skill: test-audit-technical-seo
version: "2.0.0"
description: Turn normalized spider findings into a severity-ordered remediation plan for cross-workspace handoff.
inputs:
  required:
    - key: findings_path
      type: path
      description: Path to findings.json produced by spider-findings-ingest
    - key: site_slug
      type: string
      description: Normalized site slug used for deliverable placement
    - key: deliverable_dir
      type: path
      description: SEO workspace deliverable directory for this audit run
  optional:
    - key: project_path
      type: path
      description: Local website project path for obvious file-target discovery
outputs_written:
  - path: "[deliverable_dir]"
    description: Canonical SEO audit deliverable directory containing findings.json and remediation-plan.md for downstream shared consumption
    ownership: shared
  - path: "[deliverable_dir]/remediation-plan.md"
    description: Reviewed remediation instructions for downstream website-fix work
    metadata_boundary: true
outputs:
  - key: remediation_plan_path
    type: path
    description: Path to remediation-plan.md
---

# Subroutine: validation/spider-findings-triage

## Purpose

Apply audit judgment to normalized spider findings so the SEO workspace can hand off one shared remediation pack to downstream website-fix work without inventing evidence the crawl did not provide.

## When to Use

Invoke immediately after `validation/spider-findings-ingest` in the SEO audit blueprint's analysis phase.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `findings_path` | path | Yes | Normalized findings JSON |
| `site_slug` | string | Yes | Site slug used for deliverable placement |
| `deliverable_dir` | path | Yes | SEO workspace deliverable directory |
| `project_path` | path | No | Local website project path for obvious target-file hints |

## Governing Rules

- Severity and fixability must be traceable to evidence already present in `findings.json`, from the bound run's CSV exports or the JSON files in ingest's Run Artifacts table. Ingest emits literal facts only; judgments — placeholder text, thin content, dead-end candidates, AMP patterns, length verdicts — are this subroutine's own reading of those facts.
- If a decision requires missing context such as redirect age, page traffic, business priority, canonical winner choice, or site-specific CSP values, classify it as `review-needed`.
- Preserve current severity expectations for the already-handled core finding families.
- Treat runtime classification gaps as visible defects, not quiet downgrades.

## Process

1. Read `findings_path` and group findings by `category`.
2. Assign severity and fixability using the Rule Table.
3. Add `crawl_budget_impact: true` when the finding matches the Crawl Budget Impact Rules.
4. Collapse duplicate-plan findings: any AMP-related findings into one warning with action `recommend AMP removal`; a URL carrying both the sitemap orphan fact and an `inlinks` zero-inlinks fact into one plan item under `sitemap-membership`; and an `internal-link` finding whose `status_code` is in `3xx` into one plan item with the `redirected-inlink` finding for the same source-destination pair when the pack holds one (an `extended`-tier pack holds no 3xx-inlinks export, so an unpaired 3xx link keeps its own item).
5. Count healthy-inventory findings per category in the plan, never one plan item per row: the `info`/`external` inventory rows for `internal-link`, `canonical`, `h1`, `page-title`, `pagination`, `javascript-rendering`, `content-quality` and `image-asset` appear as one item per category. Count `javascript-rendering` findings whose only fact is `word_count_change` in one `info`/`review-needed` item, separate from the context-only count.
6. Build a `Data Gaps` section from `data_not_available` findings and unmatched export warnings.
7. Build `remediation-plan.md` with:
   - executive summary driven by `site-overview` plus severity counts
   - severity-ordered sections
   - fixability grouping
   - crawl-budget-impact highlights
   - concrete "what to change" instructions
   - obvious file/path targets when `project_path` makes them easy to identify
8. Write `remediation-plan.md` to `[deliverable_dir]/remediation-plan.md`.
9. Treat `[deliverable_dir]` as the canonical audit deliverable directory so the framework can auto-promote the findings pack to `/.spec/shared/deliverables/seo/technical-seo-audit/` after approval.

## Rule Table

| Category | Pattern | Severity | Fixability | Guidance |
|----------|---------|----------|------------|----------|
| `unclassified-finding` | any runtime defect marker | `error` | `review-needed` | Classification coverage defect. Fix the pipeline before trusting the plan. |
| `http-status` | status code in `4xx` or `5xx` on a page that should exist | `error` | `review-needed` | Broken or unavailable URL. The crawl proves failure, not the correct redirect target or restoration path. |
| `http-status` | status code in `4xx` or `5xx` on an internal URL that should resolve via an obvious route or config fix | `error` | `auto-fixable` | Broken or unavailable URL. Use a deterministic route, redirect, or deployment config change when the target is already known. |
| `http-status` | indexable URL returning `3xx` | `warning` | `review-needed` | Redirected page still needs deliberate destination review. |
| `indexability` | indexable expectation conflicts with `noindex`, blocked indexing, or non-indexable canonical target, with a clear intended page role | `error` | `auto-fixable` | Indexation blocker. Remove the blocking directive or fix metadata when the page should plainly be indexable. |
| `indexability` | indexable expectation conflicts with `noindex`, blocked indexing, or non-indexable canonical target, and intent is unclear | `error` | `review-needed` | Indexation blocker. Business intent is missing. |
| `page-title` | placeholder text such as lorem ipsum or obvious template residue | `error` | `auto-fixable` | Publish-blocking placeholder content. Update metadata in page frontmatter, route metadata, or SEO config. |
| `page-title` | missing, duplicate, or empty | `warning` | `auto-fixable` | On-page quality issue. Update metadata in page frontmatter, route metadata, or SEO config. |
| `page-title` | `facts` empty, when no defect row of this category matches | `info` | `external` | Healthy title inventory. Context only, counted per category; read the recorded values for placeholder copy. |
| `meta-description` | placeholder text such as lorem ipsum or obvious template residue | `error` | `auto-fixable` | Publish-blocking placeholder content. Update metadata in page frontmatter, route metadata, or SEO config. |
| `meta-description` | missing, duplicate, or empty | `warning` | `auto-fixable` | Degraded snippet quality. Update metadata in page frontmatter, route metadata, or SEO config. |
| `meta-description` | too long: `Meta Description 1 Length` over 160 characters | `warning` | `review-needed` | The cap is `libraries/on-page-elements-guide.md` Meta Descriptions, which states one cap at 160 characters; the crawler's own character and pixel filter labels are not the rule. Deleting copy can drop meaning or the call to action, so the rewrite needs review. |
| `meta-description` | too short: `Meta Description 1 Length` under 70 characters | `warning` | `review-needed` | The same `libraries/on-page-elements-guide.md` Meta Descriptions cap applies; the crawler's own filter labels are not the rule. Expanding copy is a content decision. |
| `meta-description` | present description whose `Meta Description 1 Length` is in range | `info` | `external` | Context only: the recorded raw length needs no action. |
| `h1` | placeholder text such as lorem ipsum or obvious template residue | `error` | `auto-fixable` | Publish-blocking placeholder content. Page-template text fix; use `human_review_recommended` when replacing placeholder copy. |
| `h1` | missing, duplicate, or multiple H1 values | `warning` | `auto-fixable` | Heading structure problem. Page-template text fix. |
| `h1` | `facts` empty, when no defect row of this category matches | `info` | `external` | Healthy H1 inventory. Context only, counted per category; read the recorded values for placeholder copy. |
| `h2` | missing on long pages, non-sequential, or obviously broken heading hierarchy, fixable by mechanical cleanup | `warning` | `auto-fixable` | Content structure issue. Adjust template heading structure. |
| `h2` | missing on long pages, non-sequential, or broken heading hierarchy needing a content-strategy decision | `warning` | `review-needed` | Content structure issue. Do not invent editorial sections. |
| `h2` | inventory-only or low-confidence hierarchy note | `info` | `review-needed` | Informational only. Prioritization call. |
| `canonical` | canonical target is broken, non-200, non-indexable, outside head, or conflicts with noindex, through an obvious wrong-canonical config | `error` | `auto-fixable` | Canonicalization can suppress the wrong URL. Deterministic canonical tag fix. |
| `canonical` | canonical target is broken, non-200, non-indexable, or conflicts with noindex, and the correct winner needs choosing | `error` | `review-needed` | Canonicalization can suppress the wrong URL. Requires content and business judgment. |
| `canonical` | missing canonical or HTTP-to-HTTPS canonical | `warning` | `auto-fixable` | Deterministic canonical tag fix. |
| `canonical` | cross-canonical mismatch or AMP alternate relationship | `warning` | `review-needed` | Needs review but not always blocking. |
| `canonical` | `facts` exactly `self`, or `self` plus `pagination_member`, when no defect row of this category matches | `info` | `external` | Self-referencing canonical inventory. Context only, counted per category. |
| `directives` | accidental `noindex`, contradictory directives, or noindex plus sitemap/canonical conflict resolvable by clear metadata cleanup | `error` | `auto-fixable` | Direct indexation blocker. Deterministic meta/header change. |
| `directives` | accidental `noindex` or directive conflict whose intent is unclear | `error` | `review-needed` | Direct indexation blocker. Needs business and traffic context. |
| `directives` | non-critical `nofollow` observation | `info` | `review-needed` | Track without escalation. Whether to change the directive depends on intended crawl behavior. |
| `directives` | defunct directive usage | `info` | `auto-fixable` | Track without escalation. Deterministic meta/header cleanup. |
| `image-alt` | missing alt text | `warning` | `review-needed` | Accessibility and image-search issue. The CSV proves absence, not the correct page-specific wording. |
| `image-alt` | very long alt text only | `info` | `review-needed` | Quality refinement. Alt wording is page-specific. |
| `image-asset` | oversized image, missing dimensions, or asset-size warning | `info` | `auto-fixable` | Performance hygiene issue. Deterministic compression, dimensions and responsive-image plumbing. |
| `image-asset` | `facts` empty, when no defect row of this category matches | `info` | `external` | Image asset inventory. Context only, counted per category. |
| `structured-data-summary` | validation errors or parse failures | `error` | `review-needed` | Broken schema implementation. Summary counts are not enough to write a safe fix without row-level schema detail. |
| `structured-data-summary` | warnings only | `info` | `review-needed` | Enhancement opportunity. Summary counts are not enough to write a safe fix without row-level schema detail. |
| `structured-data-summary` | summary-only type inventory or zero-error coverage note | `info` | `review-needed` | Informational unless the export includes concrete error counts. Additional-schema decisions need page intent review. |
| `structured-data-detail` | row `Issue Severity` is `Error`, or a parse failure, fixable mechanically | `error` | `auto-fixable` | Concrete validation failure. Deterministic JSON-LD correction of field format or required properties. |
| `structured-data-detail` | row `Issue Severity` is `Error`, or a parse failure, needing a non-mechanical schema modeling choice | `error` | `review-needed` | Concrete validation failure. Schema modeling needs judgment. |
| `structured-data-detail` | row `Issue Severity` is `Warning`, fixable mechanically | `info` | `auto-fixable` | Non-blocking schema improvement. Deterministic JSON-LD correction. |
| `structured-data-detail` | row `Issue Severity` is `Warning`, needing a non-mechanical schema modeling choice | `info` | `review-needed` | Non-blocking schema improvement. Needs judgment. |
| `sitemap-membership` | non-indexable, redirected, or broken URL is in sitemap | `error` | `auto-fixable` | Sitemap should not advertise bad URLs. Deterministic sitemap generation/config removal. |
| `sitemap-membership` | indexable URL missing from sitemap | `warning` | `auto-fixable` | Discoverability problem. Deterministic sitemap generation/config fix. |
| `sitemap-membership` | `sitemap_only_orphan` fact (emitted by `map-sitemap-membership.ts`) when the linking destination is already known | `warning` | `auto-fixable` | Add an internal link from a relevant page and keep the URL in the sitemap; remove it only when the page is unwanted. |
| `sitemap-membership` | `sitemap_only_orphan` fact (emitted by `map-sitemap-membership.ts`) and the linking strategy needs deciding | `warning` | `review-needed` | Add an internal link from a relevant page and keep the URL in the sitemap; remove it only when the page is unwanted. Where the new link belongs is an information-architecture call. |
| `security-header` | explicit mixed-content evidence on an HTTPS page | `error` | `review-needed` | Security-critical issue with SEO trust implications. The crawl proves the mixed reference, not the right replacement. |
| `security-header` | explicit missing HSTS on an HTTPS page | `error` | `auto-fixable` | Security-critical issue with SEO trust implications. Use the exact framework/config value given explicit missing-header evidence. |
| `security-header` | explicit missing CSP | `warning` | `review-needed` | Important hardening still needed. Site-specific scripts and origins make CSP non-mechanical. The crawl sees only the enforcing `Content-Security-Policy` header: a `Content-Security-Policy-Report-Only` stage is not confirmed by a re-crawl and does not clear this finding, so the plan names a direct response-header check for that stage. The finding clears when the enforcing header ships. |
| `security-header` | explicit missing `X-Content-Type-Options` | `warning` | `auto-fixable` | Important hardening still needed. Universal header with a stable default given explicit missing-header evidence. |
| `security-header` | explicit missing `X-Frame-Options` or `Referrer-Policy` | `info` | `auto-fixable` | Useful defaults but not release blockers. Add recommended config defaults given explicit missing-header evidence. |
| `url-hygiene` | uppercase URLs or repetitive path patterns | `warning` | `auto-fixable` | Crawl and consistency issue. Deterministic normalization such as lowercase or repeated-slash cleanup. |
| `url-hygiene` | non-ASCII, underscores, parameters, or long URLs | `info` | `review-needed` | URL hygiene note. Parameter handling or slug choice requires intent and compatibility review. |
| `content-quality` | soft 404 | `error` | `review-needed` | Serious quality or indexation issue. Review page intent before choosing restoration, consolidation, replacement, or noindex. |
| `content-quality` | lorem ipsum / obvious placeholder body copy | `error` | `auto-fixable` | Serious quality or indexation issue. Replace or noindex with `human_review_recommended` because the page intent may still need review. |
| `content-quality` | exact duplicate or near-duplicate content | `warning` | `review-needed` | Needs consolidation review. Content strategy, merge, expand or prune decision. |
| `content-quality` | low word count, readability, spelling, or grammar only | `info` | `review-needed` | Content-quality improvement. Editorial call. |
| `content-quality` | `facts` empty, when no defect row of this category matches | `info` | `external` | Content inventory. Context only, counted per category; the recorded values still feed the low-word-count reading above. |
| `pagination` | broken chain, loop, or non-200 page in pagination sequence, fixable mechanically | `error` | `auto-fixable` | Broken pagination implementation. Deterministic rel-link or route fix. |
| `pagination` | broken chain, loop, or non-200 page in pagination sequence needing an architecture choice | `error` | `review-needed` | Broken pagination implementation. Needs product and UX judgment. |
| `pagination` | pagination structure present but inconsistent, fixable mechanically | `warning` | `auto-fixable` | Needs cleanup. Deterministic template/config fix. |
| `pagination` | pagination structure present but inconsistent, needing an architecture choice | `warning` | `review-needed` | Needs cleanup. Broader pagination architecture needs product and UX judgment. |
| `pagination` | all four rel cells empty (`rel_next_1`, `http_rel_next_1`, `rel_prev_1`, `http_rel_prev_1` absent or empty), when no defect row of this category matches | `info` | `external` | Page outside a pagination chain. Context only, counted per category. |
| `hreflang` | invalid hreflang code or contradictory HTML/HTTP/Sitemap declaration evidence, an obvious syntax bug | `error` | `auto-fixable` | International targeting failure. Deterministic metadata fix. |
| `hreflang` | invalid hreflang code or contradictory declarations needing a locale coverage call | `error` | `review-needed` | International targeting failure. Needs international content strategy. |
| `hreflang` | inventory-only or declaration-presence note without a proven broken target | `info` | `review-needed` | Informational unless the CSV proves a concrete implementation error. Coverage calls need review. |
| `javascript-rendering` | rendered noindex, rendered canonical conflict, or source/render mismatch that changes indexation, fixable by deterministic metadata work | `error` | `auto-fixable` | JavaScript rendering changes crawl-visible intent. Fix source vs rendered metadata or rendering config. |
| `javascript-rendering` | rendered noindex, rendered canonical conflict, or source/render mismatch needing app debugging | `error` | `review-needed` | JavaScript rendering changes crawl-visible intent. Requires app-specific investigation. |
| `javascript-rendering` | blocked resources or rendered status discrepancy without direct indexation conflict | `warning` | `review-needed` | Needs investigation. Requires app-specific debugging. |
| `javascript-rendering` | `facts` holding only `word_count_change`, when no defect row of this category matches | `info` | `review-needed` | Rendering changes body text; check whether indexable content depends on JavaScript. |
| `javascript-rendering` | `facts` empty and `rendered_html_title` present, when no defect row of this category matches | `info` | `external` | Rendered page matches source with its rendered title captured. Context only, counted per category. |
| `pagespeed` | `band` `poor` in pagespeed-ranked.json (written by `scripts/rank-pagespeed.ts` from `data/cwv-thresholds.yaml`) | `error` | `review-needed` | Poor Core Web Vitals band. A lab-only poor result stays `error` and keeps its `lab` source label. Keep review-needed by default because tradeoffs vary by app architecture. Name a source file as the cause only when the LCP element's snippet in `lcp_diagnosis` is found in a component the failing route renders; otherwise the finding names the element instead of a file. When `lcp_spread` low and high fall in different bands the slot is unstable: the finding names the opportunities and URLs in `slowest_sample_opportunities` as seen on slow samples, and the kept sample's numbers are not the evidence. An opportunity carrying LCP savings on a poor slot is a candidate cause, named with its item `urls`. Never call a lab value from another run a regression or improvement or tie it to a change: state both runs with their collection times, and confirming a suspected lab regression needs both builds tested side by side at the same time. |
| `pagespeed` | `band` `needs_improvement` in pagespeed-ranked.json (`rank-pagespeed.ts` under `cwv-thresholds.yaml`) | `warning` | `review-needed` | Needs-improvement band on a measured metric. Keep review-needed by default because tradeoffs vary by app architecture. Name a source file as the cause only when the LCP element's snippet in `lcp_diagnosis` is found in a component the failing route renders; otherwise the finding names the element instead of a file. When `lcp_spread` low and high fall in different bands the slot is unstable: the finding names the opportunities and URLs in `slowest_sample_opportunities` as seen on slow samples, and the kept sample's numbers are not the evidence. Never call a lab value from another run a regression or improvement or tie it to a change: state both runs with their collection times, and confirming a suspected lab regression needs both builds tested side by side at the same time. |
| `pagespeed` | `band` `good`, measured non-CWV lab facts without a band (TBT, FCP, Speed Index, score, opportunities, or run warnings), or a slot coverage note with no measured value (`rank-pagespeed.ts` under `cwv-thresholds.yaml`) | `info` | `review-needed` | Good band, unbanded lab facts, or coverage/status facts. Keep review-needed by default because tradeoffs vary by app architecture. When `lcp_spread` low and high fall in different bands the slot is unstable: the finding names the opportunities and URLs in `slowest_sample_opportunities` as seen on slow samples, and the kept sample's numbers are not the evidence. Never call a lab value from another run a regression or improvement or tie it to a change: state both runs with their collection times, and confirming a suspected lab regression needs both builds tested side by side at the same time. |
| `internal-link` | dead-end page, only blocked/non-indexable inlinks, or systematic internal linking gap where the correct destination is known | `warning` | `auto-fixable` | Crawl-flow and discoverability issue. Deterministic link-target fix. |
| `internal-link` | systematic internal linking gap where new links need placement decisions | `warning` | `review-needed` | Crawl-flow and discoverability issue. Information architecture judgment required. |
| `internal-link` | `status_code` in `3xx`, when no defect row of this category matches | `warning` | `auto-fixable` | The `redirected-inlink` guidance applies: fix the internal link target directly. Collapse into one plan item with a `redirected-inlink` finding for the same source-destination pair when the pack holds one; an `extended`-tier pack holds no 3xx-inlinks export, so an unpaired 3xx link keeps this item. |
| `internal-link` | `status_code` in `2xx` on any link `type`, or `status` `Blocked by robots.txt` with `status_code` 0 on a `destination_address` outside the audited host, when no defect row of this category matches | `info` | `external` | Healthy link inventory. Context only, counted per category. |
| `external-link` | localhost/staging outlink | `error` | `auto-fixable` | Clear production defect. Deterministic content/config fix when the right destination is known. |
| `external-link` | broken external link with an obvious removal or replacement | `warning` | `auto-fixable` | Quality issue outside the site boundary. Deterministic fix when the right destination is known. |
| `external-link` | broken external link where the destination is unclear | `warning` | `review-needed` | Quality issue outside the site boundary. Needs editorial judgment. |
| `external-link` | high outlink count or inventory-only note | `info` | `review-needed` | Track without escalation. Prioritization call. |
| `redirected-inlink` | any internal link still pointing at a redirected URL | `warning` | `auto-fixable` | Fix internal link target directly. Deterministic internal link cleanup. |
| `redirect` | 302 or other temporary redirect | `warning` | `review-needed` | A single crawl cannot prove the age or intent of a 302. |
| `redirect` | redirect inventory with no harmful evidence | `info` | `review-needed` | Keep as context only. Prioritization call. |
| `redirect-chain` | redirect loop or broken final target | `error` | `review-needed` | Crawl and UX failure. The crawl proves the loop, not the right target. |
| `redirect-chain` | multi-hop redirect chain | `warning` | `auto-fixable` | Fixable crawl waste. Reduce multi-hop internal redirects when the final destination is clear. |
| `crawl-depth` | deep but reachable URL | `info` | `review-needed` | Architecture signal. Prioritization call, not a deterministic fix by itself. |
| `inlinks` | zero or extremely low internal links to an indexable URL where the linking destination is already known | `warning` | `auto-fixable` | Orphan or underlinked candidate. Deterministic linking fix when the destination is already known. |
| `inlinks` | zero or extremely low internal links to an indexable URL where the linking strategy needs deciding | `warning` | `review-needed` | Orphan or underlinked candidate. Requires IA judgment. |
| `inlinks` | low-count context only | `info` | `review-needed` | Context for later prioritization. |
| `amp` | any AMP presence or AMP alternate relationship | `warning` | `review-needed` | Recommend removal rather than repair after confirming no business dependency remains. |
| `site-overview` | site aggregate summary | `info` | `external` | Summary context only, not a direct fix item. |
| `schema-review` | a `self-rating`, `hours-conflict`, `incomplete-entity`, `ambiguous-main-entity`, `foreign-host`, or `placeholder-value` flag from `schema-values.json` | `warning` | `review-needed` | Structured-data values need review; never a stated policy breach. A human reviews pages and values. |
| `schema-review` | an unplaced-row listing from `schema-values.json` | `info` | `review-needed` | Extraction coverage note. A human reviews pages and values. |
| `data_not_available` | missing conditional export or handler input gap | `info` | `external` | Data gap, not a site defect. Run a richer crawl or correct the export bundle. |
| `unrecognized-export` | unmatched file in raw evidence bundle | `info` | `external` | Pipeline visibility note. Extend the pipeline rather than inventing a classification. |

## Crawl Budget Impact Rules

Set `crawl_budget_impact: true` for:

- `content-quality` findings involving exact duplicates, near duplicates, or soft 404s
- `redirect-chain`
- `redirected-inlink`
- `sitemap-membership` when non-indexable URLs are in the sitemap
- `internal-link` when indexable pages are effectively orphaned or only reachable through blocked URLs
- `redirect` when an indexable URL resolves through a redirect instead of directly

## Runtime Safety Rule

If a finding arrives without a matching severity or fixability rule:

1. emit a visible `unclassified-finding` defect marker in the remediation plan
2. include the original category and source evidence
3. do not silently downgrade it to `info`

## Output

Returns `remediation_plan_path`, pointing at the markdown deliverable inside the shared-promoted audit pack.

## Validation

- [ ] `findings_path` exists and parses as JSON
- [ ] `remediation-plan.md` exists in `deliverable_dir`
- [ ] `findings.json` remains beside `remediation-plan.md` in `deliverable_dir`
- [ ] Findings are ordered by severity before fixability
- [ ] Every ingest category has a Rule Table row
- [ ] A URL carrying both the sitemap orphan fact and an `inlinks` zero-inlinks fact is one plan item under `sitemap-membership`
- [ ] An `internal-link` 3xx finding is one plan item with its paired `redirected-inlink` finding when the pack holds one
- [ ] Healthy-inventory findings are counted per category, and `javascript-rendering` findings whose only fact is `word_count_change` are counted in one `info`/`review-needed` item
- [ ] Severity and fixability rules depend only on evidence present in the finding
- [ ] AMP findings are collapsed into one warning with action `recommend AMP removal`
- [ ] `data_not_available` findings appear in a visible `Data Gaps` section
- [ ] Crawl-budget-impact items are highlighted separately
- [ ] The output includes actionable fix instructions, not just issue labels
