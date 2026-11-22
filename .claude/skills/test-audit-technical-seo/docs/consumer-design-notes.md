# SEO Consumer Design Notes

`schema_version: "2.1.0"`

This document defines the downstream contract for the SEO audit pack promoted from `/.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/` to `/.spec/shared/deliverables/seo/technical-seo-audit/<site-slug>/`.

## Deliverables

- `findings.json`
- `remediation-plan.md`

These files co-promote as one shared deliverable pack.

## Provenance

`findings.json` carries a root object `provenance`. Its first member is `provenance.target_host`: the lowercase host of the crawl manifest `site` URL, with one leading `www.` stripped and any trailing dot stripped (e.g. `https://mdconsultingny.com` → `mdconsultingny.com`). It is never a folder slug. The object stays open for later members.

The root object carries exactly `provenance` and `findings`, plus `page_inventory` and `sitemap_membership` once the two mappers merge them.

Packs written before this contract carry no `provenance` and are legacy: do not identify their host by folder spelling.

## Finding Schema

Findings carry no `id`.

Required fields:
- URL-scoped: `address`, `category`, `evidence`, `source_file`
- Relationship: `source_address`, `destination_address`, `category`, `evidence`, `source_file`
- Site-scoped: `category`, `scope`, `evidence`, `source_file`

Optional fields:
- metrics such as counts, lengths, sizes, response values, or validation totals
- contextual fields such as `handler`, `crawl_budget_impact`, or enrichment pulled from `Internal:All`

## Enums

Severity:
- `error`: broken, blocking, or materially misleading implementation
- `warning`: important issue worth remediation but not always release-blocking
- `info`: context, inventory, or lower-priority hygiene note

Fixability:
- `auto-fixable`: deterministic framework or project change is usually safe
- `review-needed`: requires business, content, IA, or security judgment
- `external`: not a site defect or requires rerunning the crawl or extending the pipeline

## Finding Shapes

URL-scoped findings:
- best for metadata, directives, indexability, structured-data summary, URL hygiene, and similar per-page facts

Relationship findings:
- best for redirects, redirect chains, internal links, external links, and redirected-inlink cleanup

Site-scoped findings:
- best for crawl overview and data-gap visibility where no single URL is the right owner

## Category Enum

The current ingest contract exposes 31 categories:

- `amp`
- `canonical`
- `content-quality`
- `crawl-depth`
- `data_not_available`
- `directives`
- `external-link`
- `h1`
- `h2`
- `hreflang`
- `http-status`
- `image-alt`
- `image-asset`
- `indexability`
- `inlinks`
- `internal-link`
- `javascript-rendering`
- `meta-description`
- `page-title`
- `pagespeed`
- `pagination`
- `redirect`
- `redirect-chain`
- `redirected-inlink`
- `security-header`
- `site-overview`
- `sitemap-membership`
- `structured-data-detail`
- `structured-data-summary`
- `unrecognized-export`
- `url-hygiene`

## Page inventory

`findings.json` may carry a root `page_inventory` section written by `build-page-inventory.ts` after ingest. Fields:

- `crawl_root`: absolute directory of the crawl manifest
- `site`: `manifest.site`
- `crawl_date`: `manifest.crawl_end`
- `manifest_status`: `manifest.status`
- `rooted_at_site_root`: true when the site URL path is `/` or empty
- `source_file`: `"internal_all.csv"`
- `pages`: one row per `internal_all.csv` data row in export order

Each page row carries `address`, `status_code`, `content_type`, `indexability`, `canonical` (`state` of `none` | `self` | `other` | `conflicting` plus `target`), `title`, `h1`, and `incomplete` (missing mapped fact names; empty cells map to null and a flag).

The section rides inside `findings.json`, so pack promotion and the `findings.json` sha256 fingerprint cover it.

`findings.json` may also carry a root `sitemap_membership` section written by `map-sitemap-membership.ts`: `members` (distinct `XML Sitemap` destinations, minus sitemap files — a member is dropped when it is the `Source` of `XML Sitemap` rows or when its Internal:All row is 200 with an `application/xml` or `text/xml` media type before any `;`, and dropped files are never missing or orphan candidates), `bad_members`, `missing`, `orphans`, and `source_file` naming the link export (`all_inlinks.csv` or `links_all_inlinks.csv`). Each `orphans[]` item carries `cause`: `no_inlinks` (no non-self internal hyperlink row), `nofollow_only` (rows exist but none is followable), or `unreachable` (followable rows exist only from pages the followed-link walk does not reach). The section carries `source_robots: "not_captured"` when the crawl exported no `Meta Robots *` or `X-Robots-Tag *` column. When the link export has no `Follow` column or the crawl start matches no internal `Address` or redirect source, the section still writes with `orphans: []` and one `data_not_available` finding names the gap and its recovery. `sitemap-membership` findings cite that export, never `sitemaps_all.csv`.

## Astro Remediation Mapping

Page-level patterns:
- `page-title`, `meta-description`, `h1`, `h2`, `canonical`, `directives`, `indexability`, `hreflang`, `javascript-rendering`
- Typical targets: page frontmatter, route metadata, layout head tags, robots metadata, canonical helpers

Project-level patterns:
- `http-status`, `redirect`, `redirect-chain`, `redirected-inlink`, `security-header`, `sitemap-membership`, `pagination`, `pagespeed`, `site-overview`
- Typical targets: redirects config, middleware, server headers, sitemap generation, routing, build or adapter config

Asset-level patterns:
- `image-alt`, `image-asset`, `url-hygiene`, `internal-link`, `external-link`, `crawl-depth`, `inlinks`
- Typical targets: image components, content collections, navigation, breadcrumbs, slug generation, link references

Structured-data patterns:
- `structured-data-summary`, `structured-data-detail`
- Typical targets: JSON-LD generators, schema helpers, per-template structured data

Content and editorial patterns:
- `content-quality`, `amp`
- These often need human review even when a mechanical mitigation exists

Pipeline and data-gap patterns:
- `data_not_available`, `unrecognized-export`
- These are consumer visibility signals, not website defects; the right follow-up is usually crawl enrichment or pipeline extension
