# Cross-audit site identity

## Question
Q1. Backlink audit receives the technical SEO pack explicitly, or a shared site-to-artifact identity resolver is introduced?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a (writer outputs paired with readers on one shared schema, checked before merge), 3a (fakes of pinned outside tools replay recorded real answers; what a recording cannot prove gets a real test at its owning chart), 4a (check what exists outside the route before any real change)


## Findings
- Technical SEO slug replaces dots with hyphens `integrations/seo-spider/shared.ts:383`; backlink target keeps dots `libraries/url-normalisation.md:23`; service coverage composes its path from the backlink slug `service-page-coverage.md:24` (B).
- Renaming stored slugs creates a migration and prior-run lookup problem; B prefers explicit pack identity (B).
- Slots: [A](../slots/cross-audit-identity-A.md), [B](../slots/cross-audit-identity-B.md), [merged](../slots/cross-audit-identity-merged.md), [B rebuttal](../slots/cross-audit-identity-rebuttal-B.md).
- Robert has `backlink-portfolio-audit/robertbpayne.com` and `technical-seo-audit/robertbpayne-com`, and June coverage fell back to sitemap (A,B). `siteSlugFromUrl` keeps URL paths and collides (`a.b.com` and `a-b.com`), observed with a read-only local call on 2026-10-12 (B). Backlink target is always root `https://<site_slug>/` (`init-run-manifest.ts:82`) (B).

## Taken
Operator 2026-10-12: "1a" (after two plain restatements).
1. 1a: setup selects the technical SEO pack by host identity read from declared producer provenance, never by folder spelling. It considers shared technical packs whose recorded target host equals the backlink target host. One match is used. Several ask the operator. None takes the existing absence route (sitemap, then `unavailable`, with today's reason precedence). The selected path and a content fingerprint are recorded in the run manifest and passed to service-page-coverage as `shared_pack_root`, which becomes a real optional input. A supplied pack that is missing, unparseable, wrong-site or changed on replay is refused. The provenance field is declared in the technical writer contract first, because Arimed's workspace pack has no root `site` and has `manifest_path` and `crawl_root` instead. Legacy packs without it are handled explicitly. No folder renames and no dot/hyphen guessing. Rejected: 1b (the writer's naming function misses packs crawled from a page URL) and 1c (rename strands existing data).
