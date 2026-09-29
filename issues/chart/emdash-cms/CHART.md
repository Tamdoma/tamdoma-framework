# Chart: emdash-cms

## Destination
A client whose blueprint accepted the EmDash extension gets an Astro site that renders live from EmDash on Cloudflare, with the Cloudflare page cache. Every page, the homepage, shared chrome and every template family can be edited in the EmDash dashboard. The agency admin claims setup, and the admin shows the chosen branding. Declined blueprints build exactly as today.

## Forks taken
- [runtime-shape](forks/runtime-shape.md): live pages with EmDash's Cloudflare cache, deterministic conversion of the verified static site, one extension after `deployment-bringup` in all four blueprints, OAuth first admin, `src/data` truth until import and EmDash truth after.
- [content-model](forks/content-model.md): hero and footer fixed, every other `src/data` section is an addable block, `pages` plus family collections, menus, native settings, one `site` entry, Markdown text in repeater items.

## Open forks
- [deploy-runtime](forks/deploy-runtime.md): how the static-only deploy skill ships a Worker with D1, R2 and secrets through review and go-live.
- [content-authority](forks/content-authority.md): how post-launch framework edits reach an EmDash site.
- [verification](forks/verification.md): which dist checks get crawl replacements and what proves conversion.
- [editor-access](forks/editor-access.md): OAuth app ownership, client invites, setup-page guard.
- [seo-surfaces](forks/seo-surfaces.md): sitemap, robots, redirects and CSP under a Worker.
- [media](forks/media.md): image import and transform limits.
- [admin-branding](forks/admin-branding.md): whose brand shows in the admin.
- [scope](forks/scope.md): ecommerce content boundary, blog default.
- [operations](forks/operations.md): backups, upgrades, migrations.

## Fog
- Markdown to Portable Text fidelity for nested lists and links (C G3).
- Local EmDash preview command for filling and crawling (C G5).
- National-brand sites with many locations and D1 query limits (C G9).
- Forms declaration under server rendering (A, C Q5).

## Off route
- Satellite networks: operator 2026-09-29, "satellite websites won't have emdash".
- Ecommerce selling: operator lock, Shopify or similar handles it.
- technical-seo-fix retrofits of existing sites (A,B,C).
- Sandboxed plugins, which need Workers Paid (A,C).
- Syncing EmDash edits back to `src/data`: operator agreed EmDash is truth after import.
- Inserted-phase route resolution: its own chart, `issues/chart/extension-routing/`, which this chart depends on.
