# Home title

## Question

Q1. Where is the home page's name set, given that the persona's `business_name` is drawn after the sitemap preview?
Q2. What is the home `<title>` once the H1 is the business name (today `title | businessName`)?

### Carries

- forks/deployed-titles.md (snapshot-covered pages keep recorded titles).
- Intake #323 expected: H1 names the site or topic and differs between siblings.

## Findings

- better-than-training: `network-plan.ts` planSites runs `previewSiteDraws` (site-draws.ts, which calls generateSitemap with an inline `{persona_id, brand_archetype}` cell) before `drawPersona`; it builds the written sitemap from `drawnSitemap` plus appended pages after the final persona exists. `state.drawnSitemap` feeds placement, `allocateEligibleDilutors` and `allocateSiteLinks`; `state.sitemap` feeds `renderSiteSchema` and the staged file. Read 2026-10-21. (A; B F2, C X2)
- generate-persona.ts renderBusinessName is deterministic from the cell seed, but the preview never receives `business_name_override`, so a preview-computed name would be wrong for override sites. (C X1)
- The generate-sitemap CLI is the only other generateSitemap caller; no blueprint, skill or script invokes it (repo grep 2026-10-21). (A; C X3, B F4)
- render-page.ts renderPage writes `<title>` as `title | businessName` and og:title as the title; heroModule prints `source.title` as the H1. (A,B,C)
- practitioner: Danny Sullivan (Google Search Liaison), https://developers.google.com/search/blog/2021/08/update-to-generating-page-titles; better-than-training: https://developers.google.com/search/docs/appearance/title-link; read 2026-10-21 by B: descriptive titles, restrained branding, no required H1/title equality.
- Sibling distinctness rests on unique `business_name`, owned by #322 (chart satellite-identity-spread). (A,C)
- #343 (duplicate H1) is recorded only; criteria check the hero H1 text, never the count. (A,B,C)

## Taken

A's pick under autopilot, 2026-10-21: Q1 1a, Q2 2a.
Q1: network-plan sets the drawn home page's `display_title` to the final persona's `business_name` (subject to deployed-titles: a snapshot-covered home keeps its recorded title) before the written sitemap is built from the drawn one, so placement, dilutors, links, schema and the written sitemap read one value. The standalone generate-sitemap CLI keeps its structural placeholder; it has no production caller. Rejected: brief-level title (sitemap, schema, anchors and footer stay "Home"); renderer-only brand (upstream stays "Home", fresh sites only); model-written headline (new field and checker, collides with #343's mechanism); niche plus city (identical across siblings).
Q2: the renderer omits the ` | businessName` suffix when the title equals businessName; a new frozen renderer version (1.8.8) carries it. Rejected: accept "Name | Name"; split H1 and title fields across schemas.
Dissent: B prefers a home-only suffix rule over the equality rule; C offered an optional PersonaRef name so the CLI matches. A keeps one mechanism for each.
