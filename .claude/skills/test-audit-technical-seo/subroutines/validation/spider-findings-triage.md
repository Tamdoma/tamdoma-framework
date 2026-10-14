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

- Severity and fixability must be traceable to evidence already present in `findings.json`, from the bound run's CSV exports or the JSON files in ingest's Run Artifacts table.
- If a decision requires missing context such as redirect age, page traffic, business priority, canonical winner choice, or site-specific CSP values, classify it as `review-needed`.
- Preserve current severity expectations for the already-handled core finding families.
- Treat runtime classification gaps as visible defects, not quiet downgrades.

## Process

1. Read `findings_path` and group findings by `category`.
2. Assign severity using the Severity Table.
3. Assign fixability using the Fixability Table.
4. Add `crawl_budget_impact: true` when the finding matches the Crawl Budget Impact Rules.
5. Collapse any AMP-related findings into one warning with action `recommend AMP removal`.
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

## Severity Table

| Finding Category | Evidence Pattern | Severity | Notes |
|------------------|------------------|----------|-------|
| `unclassified-finding` | any runtime defect marker | `error` | Classification coverage defect. Fix the pipeline before trusting the plan. |
| `http-status` | status code in `4xx` or `5xx` | `error` | Broken or unavailable URL. |
| `http-status` | indexable URL returning `3xx` | `warning` | Redirected page still needs deliberate destination review. |
| `indexability` | indexable expectation conflicts with `noindex`, blocked indexing, or non-indexable canonical target | `error` | Indexation blocker. |
| `page-title` | placeholder text such as lorem ipsum or obvious template residue | `error` | Publish-blocking placeholder content. |
| `page-title` | missing, duplicate, too short, too long, or empty | `warning` | On-page quality issue. |
| `meta-description` | placeholder text such as lorem ipsum or obvious template residue | `error` | Publish-blocking placeholder content. |
| `meta-description` | missing, duplicate, too short, too long, or empty | `warning` | Degraded snippet quality. |
| `h1` | placeholder text such as lorem ipsum or obvious template residue | `error` | Publish-blocking placeholder content. |
| `h1` | missing, duplicate, or multiple H1 values | `warning` | Heading structure problem. |
| `h2` | missing on long pages, non-sequential, or obviously broken heading hierarchy | `warning` | Content structure issue. |
| `h2` | inventory-only or low-confidence hierarchy note | `info` | Informational only. |
| `canonical` | canonical target is broken, non-200, non-indexable, outside head, or conflicts with noindex | `error` | Canonicalization can suppress the wrong URL. |
| `canonical` | missing canonical, cross-canonical mismatch, or AMP alternate relationship | `warning` | Needs review but not always blocking. |
| `directives` | accidental `noindex`, contradictory directives, or noindex plus sitemap/canonical conflict | `error` | Direct indexation blocker. |
| `directives` | non-critical directive observations such as `nofollow` or defunct directive usage | `info` | Track without escalation. |
| `image-alt` | missing alt text | `warning` | Accessibility and image-search issue. |
| `image-alt` | very long alt text only | `info` | Quality refinement. |
| `image-asset` | oversized image, missing dimensions, or asset-size warning | `info` | Performance hygiene issue. |
| `structured-data-summary` | validation errors or parse failures | `error` | Broken schema implementation. |
| `structured-data-summary` | warnings only | `info` | Enhancement opportunity. |
| `structured-data-summary` | summary-only type inventory or zero-error coverage note | `info` | Informational unless the export includes concrete error counts. |
| `structured-data-detail` | row `Issue Severity` is `Error` in any case, or a parse failure | `error` | Concrete validation failure. |
| `structured-data-detail` | row `Issue Severity` is `Warning` in any case | `info` | Non-blocking schema improvement. |
| `sitemap-membership` | non-indexable, redirected, or broken URL is in sitemap | `error` | Sitemap should not advertise bad URLs. |
| `sitemap-membership` | indexable URL missing from sitemap or orphan URL only found in sitemap | `warning` | Discoverability problem. |
| `security-header` | explicit mixed-content evidence or explicit missing HSTS on an HTTPS page | `error` | Security-critical issue with SEO trust implications. |
| `security-header` | explicit missing CSP or explicit missing `X-Content-Type-Options` | `warning` | Important hardening still needed. |
| `security-header` | explicit missing `X-Frame-Options` or `Referrer-Policy` | `info` | Useful defaults but not release blockers. |
| `url-hygiene` | uppercase URLs or repetitive path patterns | `warning` | Crawl and consistency issue. |
| `url-hygiene` | non-ASCII, underscores, parameters, or long URLs | `info` | URL hygiene note. |
| `content-quality` | soft 404 or lorem ipsum / obvious placeholder body copy | `error` | Serious quality or indexation issue. |
| `content-quality` | exact duplicate or near-duplicate content | `warning` | Needs consolidation review. |
| `content-quality` | low word count, readability, spelling, or grammar only | `info` | Content-quality improvement. |
| `pagination` | broken chain, loop, or non-200 page in pagination sequence | `error` | Broken pagination implementation. |
| `pagination` | pagination structure present but inconsistent | `warning` | Needs cleanup. |
| `hreflang` | invalid hreflang code or contradictory HTML/HTTP/Sitemap declaration evidence | `error` | International targeting failure. |
| `hreflang` | inventory-only or declaration-presence note without a proven broken target | `info` | Informational unless the CSV proves a concrete implementation error. |
| `javascript-rendering` | rendered noindex, rendered canonical conflict, or source/render mismatch that changes indexation | `error` | JavaScript rendering changes crawl-visible intent. |
| `javascript-rendering` | blocked resources or rendered status discrepancy without direct indexation conflict | `warning` | Needs investigation. |
| `pagespeed` | `band` `poor` in pagespeed-ranked.json (written by `scripts/rank-pagespeed.ts` from `data/cwv-thresholds.yaml`) | `error` | Poor Core Web Vitals band. A lab-only poor result stays `error` and keeps its `lab` source label. |
| `pagespeed` | `band` `needs_improvement` in pagespeed-ranked.json (`rank-pagespeed.ts` under `cwv-thresholds.yaml`) | `warning` | Needs-improvement band on a measured metric. |
| `pagespeed` | `band` `good`, measured non-CWV lab facts without a band (TBT, FCP, Speed Index, score, opportunities, or run warnings), or a slot coverage note with no measured value (`rank-pagespeed.ts` under `cwv-thresholds.yaml`) | `info` | Good band, unbanded lab facts, or coverage/status facts. |
| `internal-link` | dead-end page, only blocked/non-indexable inlinks, or systematic internal linking gap | `warning` | Crawl-flow and discoverability issue. |
| `external-link` | localhost/staging outlink | `error` | Clear production defect. |
| `external-link` | broken external link | `warning` | Quality issue outside the site boundary. |
| `external-link` | high outlink count or inventory-only note | `info` | Track without escalation. |
| `redirected-inlink` | any internal link still pointing at a redirected URL | `warning` | Fix internal link target directly. |
| `redirect` | 302 or other temporary redirect | `warning` | Review-needed because a single crawl cannot prove age or intent. |
| `redirect` | redirect inventory with no harmful evidence | `info` | Keep as context only. |
| `redirect-chain` | redirect loop or broken final target | `error` | Crawl and UX failure. |
| `redirect-chain` | multi-hop redirect chain | `warning` | Fixable crawl waste. |
| `crawl-depth` | deep but reachable URL | `info` | Architecture signal. |
| `inlinks` | zero or extremely low internal links to an indexable URL | `warning` | Orphan or underlinked candidate. |
| `inlinks` | low-count context only | `info` | Context for later prioritization. |
| `amp` | any AMP presence or AMP alternate relationship | `warning` | Recommend removal rather than repair. |
| `site-overview` | site aggregate summary | `info` | Summary context only. |
| `schema-review` | a `self-rating`, `hours-conflict`, `incomplete-entity`, or `ambiguous-main-entity` flag from `schema-values.json` | `warning` | Structured-data values need review; never a stated policy breach. |
| `schema-review` | an unplaced-row listing from `schema-values.json` | `info` | Extraction coverage note. |
| `data_not_available` | missing conditional export or handler input gap | `info` | Data gap, not a site defect. |
| `unrecognized-export` | unmatched file in raw evidence bundle | `info` | Pipeline visibility note for future handler coverage. |

## Fixability Table

| Finding Category | Evidence Pattern | Fixability | Guidance |
|------------------|------------------|------------|----------|
| `unclassified-finding` | any runtime defect marker | `review-needed` | Pipeline defect. Extend the ingest or triage contract before consuming the result. |
| `http-status` | 4xx or 5xx on pages that should exist | `review-needed` | The crawl proves failure, not the correct redirect target or restoration path. |
| `http-status` | internal URLs that should resolve via obvious route/config fix | `auto-fixable` | Use deterministic route, redirect, or deployment config changes when the target is already known. |
| `indexability` | accidental `noindex` or wrong indexability state with clear intended page role | `auto-fixable` | Remove the blocking directive or fix metadata when the page should plainly be indexable. |
| `indexability` | intent is unclear | `review-needed` | Business intent is missing. |
| `page-title` | missing, empty, duplicated, or placeholder title | `auto-fixable` | Update metadata in page frontmatter, route metadata, or SEO config. |
| `meta-description` | missing, empty, duplicated, or placeholder description | `auto-fixable` | Update metadata in page frontmatter, route metadata, or SEO config. |
| `h1` | missing, duplicate, multiple, or placeholder H1 | `auto-fixable` | Page-template text fix. Use `human_review_recommended` when replacing placeholder copy. |
| `h2` | mechanical heading cleanup | `auto-fixable` | Adjust template heading structure. |
| `h2` | content-strategy decision | `review-needed` | Do not invent editorial sections. |
| `canonical` | missing self-canonical, HTTP-to-HTTPS canonical, or obvious wrong-canonical config | `auto-fixable` | Deterministic canonical tag fix. |
| `canonical` | choosing the correct canonical winner among competing pages | `review-needed` | Requires content and business judgment. |
| `directives` | clear metadata cleanup such as removing accidental `noindex` or defunct directives | `auto-fixable` | Deterministic meta/header change. |
| `directives` | intent-dependent robots decisions | `review-needed` | Needs business and traffic context. |
| `image-alt` | missing alt text | `review-needed` | CSV proves absence, not the correct page-specific wording. |
| `image-asset` | compression, dimensions, and responsive-image plumbing | `auto-fixable` | Deterministic asset or component work. |
| `structured-data-summary` | summary-only validation counts without detail rows | `review-needed` | Summary counts are not enough to write a safe fix without row-level schema detail. |
| `structured-data-summary` | deciding whether a page should get additional rich-result schema | `review-needed` | Requires page intent and content review. |
| `structured-data-detail` | fixing field format or required-property issues in existing mechanical schema | `auto-fixable` | Deterministic JSON-LD correction. |
| `structured-data-detail` | non-mechanical schema modeling choice | `review-needed` | Needs judgment. |
| `sitemap-membership` | removing non-indexable URLs from sitemap or adding obvious indexable URLs | `auto-fixable` | Deterministic sitemap generation/config fix. |
| `security-header` | universal headers with stable defaults such as HSTS or `X-Content-Type-Options` | `auto-fixable` | Use exact framework/config values when the finding includes explicit missing-header evidence. |
| `security-header` | secondary headers with recommended defaults such as `X-Frame-Options` or `Referrer-Policy` | `auto-fixable` | Add recommended config defaults when the finding includes explicit missing-header evidence. |
| `security-header` | CSP policy construction | `review-needed` | Site-specific scripts and origins make CSP non-mechanical. |
| `url-hygiene` | deterministic URL normalization such as lowercase or repeated-slash cleanup | `auto-fixable` | Route/config fix. |
| `url-hygiene` | parameter handling or slug-choice decisions | `review-needed` | Requires intent and compatibility review. |
| `content-quality` | placeholder copy such as lorem ipsum | `auto-fixable` | Replace or noindex with `human_review_recommended` because the page intent may still need review. |
| `content-quality` | duplicate, thin, soft-404, readability, or editorial quality issues | `review-needed` | Requires content strategy, merge, expand, or prune decisions. |
| `pagination` | mechanical rel links or pagination route bugs | `auto-fixable` | Deterministic template/config fix. |
| `pagination` | broader pagination architecture choice | `review-needed` | Needs product and UX judgment. |
| `hreflang` | obvious syntax bug in an explicit HTML/HTTP/Sitemap hreflang value | `auto-fixable` | Deterministic metadata fix. |
| `hreflang` | locale coverage strategy or missing-language decision | `review-needed` | Needs international content strategy. |
| `javascript-rendering` | deterministic rendering metadata mismatch | `auto-fixable` | Fix source vs rendered metadata or rendering config. |
| `javascript-rendering` | blocked resources or runtime behavior needing deeper app debugging | `review-needed` | Requires app-specific investigation. |
| `pagespeed` | clear engineering optimization already understood | `review-needed` | Keep review-needed by default because tradeoffs vary by app architecture. |
| `internal-link` | update internal links, nav, or breadcrumbs when the correct destination is known | `auto-fixable` | Deterministic link-target fix. |
| `internal-link` | deciding where new links belong | `review-needed` | Information architecture judgment required. |
| `external-link` | remove or replace obvious broken/staging references | `auto-fixable` | Deterministic content/config fix when the right destination is known. |
| `external-link` | external destination choice is unclear | `review-needed` | Needs editorial judgment. |
| `redirected-inlink` | update the source link to the final destination | `auto-fixable` | Deterministic internal link cleanup. |
| `redirect` | 301 replacement for clearly temporary-in-error implementation | `review-needed` | Crawl bundle cannot prove age or intent of a 302. |
| `redirect-chain` | reduce multi-hop internal redirects when the final destination is clear | `auto-fixable` | Deterministic redirect/link cleanup. |
| `crawl-depth` | architecture note only | `review-needed` | Prioritization call, not a deterministic fix by itself. |
| `inlinks` | obvious orphan caused by missing navigation or sitemap reference | `auto-fixable` | Deterministic linking fix when the destination is already known. |
| `inlinks` | deciding the right linking strategy | `review-needed` | Requires IA judgment. |
| `amp` | any AMP presence | `review-needed` | Recommend removal after confirming no business dependency remains. |
| `schema-review` | any flag or unplaced listing from `schema-values.json` | `review-needed` | Values point at a pattern to confirm, never at a known fix; a human reviews pages and values. |
| `site-overview` | site summary | `external` | Summary context, not a direct fix item. |
| `data_not_available` | missing conditional export or missing required columns | `external` | Run a richer crawl or correct the export bundle. |
| `unrecognized-export` | unmatched raw file | `external` | Extend the pipeline rather than inventing a classification. |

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
- [ ] Every ingest category has both severity and fixability coverage
- [ ] Severity and fixability rules depend only on evidence present in the finding
- [ ] AMP findings are collapsed into one warning with action `recommend AMP removal`
- [ ] `data_not_available` findings appear in a visible `Data Gaps` section
- [ ] Crawl-budget-impact items are highlighted separately
- [ ] The output includes actionable fix instructions, not just issue labels
