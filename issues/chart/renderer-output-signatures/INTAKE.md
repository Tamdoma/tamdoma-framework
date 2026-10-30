# Intake: renderer-output-signatures

## Scope

Package-rendered sites on the next renderer version stop shipping renderer-only text and defaults shared by every site, while standard web output and required notices stay.

Split by A under autopilot at the shared opening map (merged notes: issues/chart/design-prep-reruns/slots/map-merged.md). Six charts, one per destination: design-prep-reruns (#496, #499), satellite-answer-attribution (#501), satellite-nav-contract (#497, #498, #500), renderer-output-signatures (#503), dilutor-overlap (#502), archetype-templates (#504). Reason: each outcome has its own authority and can pass alone (B rebuttal B6, C rebuttal R4); #500 sits with the measures because what the measures must locate depends on the nav contract (B,C; C rebuttal R5). Rejected: A's first grouping of #501/#502/#504 into one chart by shared feedback loop (a shared detection gap is not a shared destination), and #500 with #503 by renderer-version owner (version numbering is sequencing, settled at merge). Rejected: a global sameness census (B rebuttal B1); each chart adds a narrow measure only where no check exists (C rebuttal R6, B rebuttal B1). Standing dissent: B would split client-first ranking out of archetype-templates into its own chart; A keeps it as a fork there.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#503
- Operator: door pane wA:pMT, 2026-10-29T15:24Z, /chart-issues arguments

## Source: Tamdoma/tamdoma-framework#503

# Satellite renderer emits the same CSS banners, head order, DOM skeleton, asset names and robots/sitemap/404 templates on every site-design package site

Source: Tamdoma/tamdoma-framework#503
URL: https://github.com/Tamdoma/tamdoma-framework/issues/503

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

Observed 2026-10-29 on network `apollo-house-nyc-2026-q4`, 10 sites built with renderer 1.12.0 from per-site site-design packages (dist under `seo/satellite-network/apollo-house-nyc-2026-q4/site-N/07-build/dist`). Below the visual layer, every site carries the same renderer-owned markup, CSS and file signatures. Each item below was re-checked by grep in renderer 1.13.2 and is still present there. Shared on 10/10 sites:

1. Stylesheet banner comments in fixed order: `/* package fonts (woff2, copied into dist/assets/fonts) */`, `/* generated block: satellite design tokens (light|dark) */` (ships the word "satellite" in public CSS), `/* component rules: semantic carriers and renderer-owned behaviours */`, `/* package stylesheet (verbatim; model-owned rules win by source order) */`. The component block is byte-identical and token variable names are identical (`--bg-light-base`, `--fg-light-card-link`, `--focus-light-ring`).
2. Identical `<head>` tag order. `og:image` is `<siteUrl>/favicon.png` on every page. No `og:type` or `og:site_name`.
3. Shared DOM skeleton: a `text-role-*` class on every p/h2/li, `<a class="skip-link text-role-link" href="#main">Skip to content</a>`, identical `<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>`, `section[data-section]` + h2 id pairs, `figure.photo-hero` first in prose.
4. Asset naming `/assets/<name>.<16hex>.<ext>`. Every photo ships as `photo.*` / `photo-<w>w.*` (the source basename from `06-images/pages/<slug>/photo.jpg` is kept). A public `/assets/fonts/LICENSE` (package licence file copied verbatim). Full font weight/style sets are shipped even when unused (site-1 ships 14 Alegreya Sans and 8 Baskervville files).
5. Identical `robots.txt` (`User-agent: *` / `Allow: /` / `Sitemap:`) and `sitemap.xml` format with `<loc>` only, no `lastmod`.
6. Identical 404 page: title "Page not found", meta description and body "The page you were looking for does not exist." plus "[Return to the homepage](/)", og:url `/404`.

## Location

`.claude/skills/dev-render-satellite/renderers/1.13.2/render.js` (vendored copy in the consumer repo):
- CSS banners and token/component block: ~22049-22106
- head: `packageHead` ~22466
- breadcrumbs ~22440, nav links with `text-role-link` ~22443, `figure.photo-hero` ~22478, skip link ~22515, `section[data-section]` ~22343
- 404 source ~22726, sitemap.xml and robots.txt ~22740-22749
- font and licence copy ~22555-22582, `copyHashedAsset` 16-hex hash ~24457, photo WebP variant naming ~24574

Same code in 1.12.0 at ~21920-21942, ~22106, ~22193, ~22228, ~22277, ~22487-22507. Workflow: `satellite-network-v2` network-build via `dev-render-satellite`.

## Reproduction

Build any satellite network with site-design packages on renderer 1.12.0 (or 1.13.2), then compare `dist/assets/site.*.css` comments, `<head>` contents, page skeleton, `dist/assets` file names, `robots.txt`, `sitemap.xml` and `404.html` across sites. Frequency: 10/10 sites.

## Expected behavior

Per-site variation, or removal, of renderer-owned class names, CSS comments (strip them), head order, asset naming and file templates (robots, sitemap, 404), so that package-designed sites are not tied together by renderer output.

## Urgency

Network-wide footprint: every site shares the same machine-readable signatures regardless of package design, which defeats the per-site design work for a PBN. Workaround: none without patching the frozen renderer bundle.

## Suspected cause

Supported hypothesis (agent view, from the reporter's observation): the renderer owns head, chrome wrappers, base CSS, asset naming and the robots/sitemap/404 templates as fixed string templates with no per-site seed or package override, and the renderer build contract has no post-render anonymization step (`_shared/libraries/build-record.ts` treats `per-site-dom-anonymize` as the legacy contract only). Contributing condition: audit checks key on the shared carrier classes (`text-role-*`, `bg-surface-*`, see #60), so class names cannot vary without coordinated check changes.
Files read: `renderers/1.13.2/render.js` and `renderers/1.12.0/render.js` at the lines above, `_shared/libraries/build-record.ts`, site-1 dist `robots.txt`, `sitemap.xml`, `assets/` and `assets/fonts/` listings. These are vendored copies in the consumer repo, not the destination source.
Not inspected: the destination source tree and whether the network audit's similarity comparison scores any of these signatures.
Dropped from the original report: (a) the single `{{{nav}}}` `<details class="site-menu">` disclosure on desktop, covered by open #500; (b) unreferenced hero WebP variants at 1023x682 and 639x426, fixed in 1.13.2 (srcset now built for every photo and emitted by `photoImg`, with heights computed explicitly).
Related reports: Tamdoma/tamdoma-framework#500 (open, same family, desktop menu only), #344 (closed, look-alike template sites at the visual level), #60 (closed, checks depend on carrier classes), #471 (closed, hard-coded menu toggle). Searched all states, limit 6-10: "satellite renderer fingerprint", "render-satellite footprint", "site-menu details", "satellite design tokens", "renderer markup shared", "og:image favicon", "robots.txt lastmod", "404 page satellite", "fonts LICENSE", "stylesheet comment satellite", "text-role class", "Skip to content", "footprint", plus @me reports since 2026-10-27.

## Source: operator 2026-10-29T15:24Z

Look at the latest pooled issues, use consultant slot B and slot c which are already active in this herder pane. Make sure to use autopilot mode, chart them out. After charting, nudge the watch framework tab here in Herder. This is the watcher tab. Tell it to move the handoffs to production.

## Agent findings

See the merged opening map at issues/chart/design-prep-reruns/slots/map-merged.md (A, B, C independent maps and rebuttals in the same folder). Chart-specific findings are recorded in this chart's forks.
