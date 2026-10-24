# Provider titles

## Question

Q1. Scope: provider_review only, or every kind whose title is rebuilt from its own slug while the sourced name is on the record (provider_review provider_name, service_city city, geo_cluster geo_scope)?
Q2. Enforcement: generation-side only, or also an invariant in validateSitemap?

### Carries

- forks/deployed-titles.md.
- Intake #327 expected: provider_review display_title equals provider_name.

## Findings

- better-than-training: generate-sitemap.ts generateSitemap sets `display_title: pickedRecord?.title ?? questionRecord?.question ?? topicName ?? titleize(rawSlug)`; rawSlug for provider_review, service_city and geo_cluster is `slugify(<name>)`, and slugify drops every non `[a-z0-9]` run, so casing, "&", "." and accents are unrecoverable. Read 2026-10-21. (A,B,C)
- Neighborhood pool values are display-ready names (hooks/tests/fixtures/client-voice-spine/.../pools/neighborhoods/summit-nj.json), so sourcing them changes output only where titleize was lossy. (A)
- Slug-pool kinds (about, contact, service, blog_post, thank_you) keep titleize on curated slugs. (C R6)
- parseSitemap also loads existing networks, so a loader invariant would reject old sitemaps. (A,B,C)
- Slug transliteration is off route (URLs, slug keys, no redirect mechanism). (A,B,C)

## Taken

A's pick under autopilot, 2026-10-21: Q1 1a, Q2 2a.
Q1: provider_review, service_city and geo_cluster take display_title from provider_name, city and geo_scope; slug-pool kinds keep titleize. Reason: same expression, the destination says titles render as sourced names, and output changes only where titleize was lossy. Rejected: provider only (leaves the same defect on city and area pages).
Q2: generation-side only; no validateSitemap invariant. Rejected: loader invariant (breaks loading existing sitemaps).
Dissent: B keeps provider-only scope as written in #327.
