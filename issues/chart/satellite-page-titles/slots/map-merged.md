# Merged opening map: satellite-page-titles

Sources: map-A.md, map-B.md, map-C.md. Tags name the slots that wrote the line. Read 2026-10-21.

## Agreed mechanism

- One string does every job: sitemap `display_title` (generate-sitemap.ts generateSitemap) becomes brief `title` (prepare-briefs.ts sitemapFields, new pages only), frontmatter `title` (assemble-page.ts), hero H1, `<title>` as `title | businessName` and `og:title` (render-page.ts heroModule, renderPage). Fix the source and every consumer follows. (A,B,C)
- #323: the home entry is the literal `display_title: 'Home'`. #327: `titleize(rawSlug)` after a lossy `slugify`; `provider_name` sits unused on the same record. No smarter titleize can recover it. (A,B,C)
- Same lossy pattern on `service_city` (city) and `geo_cluster` (geo_scope). (A,C) A checked the neighborhood pool: values are display-ready names ("Downtown Summit", `hooks/tests/fixtures/client-voice-spine/.../pools/neighborhoods/summit-nj.json`), so sourcing them changes output only where titleize was lossy. (A)
- Other display_title readers: breadcrumbs `titleByPath` (site-dist.ts runPipeline), schema tokens (schema-mapper.ts pageTokens), link anchors (link-allocator.ts anchorText), drip cadence titles and dedupe, appended-page collision titles (site-draws.ts), seed-site footer (record-satellite-write-stage.ts buildChrome). Header nav reads `chrome.nav_labels`, not display_title. (B,C; footer A)
- `write-review-copy` forbids editing the satellite `title` (SKILL.md rule; check-review-edit.ts comparePage). (A,B)
- Persona `business_name` exists (generate-persona.ts), pattern allows `A-Za-z0-9 &',.-`. generate-sitemap's PersonaRef keeps only `persona_id` and `brand_archetype`. (A,B,C)
- Renderer versions are frozen per site (render-sites.ts RENDERER_VERSION 1.8.7). satellite-viewport-fit already landed its 1.8.7 freeze on main (commit 24a61d99d), so there is no sequencing clash; any renderer edit here freezes 1.8.8. (A; C's R7 is resolved by this)

## New finding after the maps (A, better-than-training)

- The plan does not run generate-sitemap after the persona. `arch-plan-satellite-network/scripts/network-plan.ts` calls `previewSiteDraws` (site-draws.ts) first, which calls generateSitemap with an inline `persona: { persona_id, brand_archetype }` from the draw cell. The persona (and its `business_name`) is drawn later in the per-site loop (`drawPersona`, possibly redrawn once on identity collision). The written sitemap is `{ ...drawnSitemap, pages: [...drawnSitemap.pages, ...appended] }` built in that loop after the persona exists, then `parseSitemap`.
- So "widen PersonaRef and set home display_title in generateSitemap" (A 1a, B D1, C D2 O1) cannot work as stated: at sitemap-draw time the business name does not exist yet. Three placements remain:
  - P1. network-plan.ts sets the home page's `display_title` to `personaDoc.business_name` where it builds the written sitemap (beside the appended pages). One place, after the final persona. Every sitemap consumer gets the name. The preview's in-memory sitemap still holds the placeholder; preview parity checks compare the persona cell, not titles (network-plan.ts PLAN_DRAW_MISMATCH). Open: whether any other writer of sitemap.json (generate-sitemap CLI, republish/update paths) needs the same step.
  - P2. Move the persona draw before the sitemap draw in the preview. Large change to the shared draw and write-free parity. Not proportional.
  - P3. prepare-briefs.ts sets the home brief title from the persona it already loads. Sitemap keeps "Home", so schema tokens, breadcrumbs, anchors, drip titles and the seed footer stay generic. Two truths.

## Forks for the rounds

1. home-title
   - Q1 Where the home page's name is set: P1 (A's current lean), P3, or renderer-only (`heroModule` uses businessName on home; B and C rejected it: leaves every other consumer saying "Home", needs a freeze, frozen versions mean it reaches only fresh sites anyway). A model-written headline (B alt, C O3) adds a field and a checker and collides with #343's mechanism. Niche plus city fails sibling distinctness (B,C).
   - Q2 Home `<title>`: with the name as title it reads "Name | Name". Options: renderer drops the suffix when the title equals businessName (freeze 1.8.8) (A,B lean), accept duplication, or split H1/title into separate fields (C: right long-term shape, far past this destination).
2. provider-titles
   - Q1 Scope: provider_review only (#327 as written), or every kind with a sourced name (provider_review, service_city, geo_cluster). (A lean: class; C: operator call, same code cost; B: provider only named)
   - Q2 Enforcement: generation-side only, or also an invariant in validateSitemap. (A,B,C against the loader invariant: parseSitemap also loads existing networks, so old sitemaps would stop loading.)

## Agreed off route

- Slug transliteration (`ar-e-health` stays): changes URLs, slug keys and pool matching with no redirect mechanism; not in the destination. (A,B,C)
- Repairing existing networks: prepare-briefs keeps existing frontmatter titles and renderers are frozen, so the fix reaches newly planned sites only; the leaf brief states that boundary. Consumer-repo repair is separate work. (A,B,C)
- #343 (duplicate H1, section-id headings): recorded only. Done-criteria assert the hero H1 text, never the H1 count, so this chart neither absorbs nor blocks #343. (B,C; A agrees)
- #323's "differs between siblings" rests on unique `business_name`, which #322 (chart satellite-identity-spread) owns. (A; C Q1)

## Split (slots differ)

- A: one issue, one leaf (shared function and test file).
- B: two issues, one leaf each (separate outcomes; home has an open authorship choice).
- C: one issue, two parallel leaves, no blocked-by.
- With P1 the two fixes no longer share a file (home in network-plan.ts, providers in generate-sitemap.ts), which favours two parallel leaves. (A, updated)
