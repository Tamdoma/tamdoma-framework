# Cross-audit identity notes, Slot A

Read 2026-10-12 at main c4d58d025. Pick formed before reading B's notes. S = `.claude/skills/test-audit-backlink-portfolio/`.

## Pick: the reader asks the writer's own naming rule
The technical SEO side owns its pack folder name. `siteSlugFromUrl` turns any non-alphanumeric run into `-` (`integrations/seo-spider/shared.ts:383-390`), and the pack is promoted to `.spec/shared/deliverables/seo/technical-seo-audit/<site-slug>/` (`.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md:5`). The backlink reader composes the path from its own dotted slug instead (`S/subroutines/analysis/service-page-coverage.md` inputs, default `technical-seo-audit/<site_slug>/`). The fix: the technical SEO side exports one function from target URL to pack root, and service-page-coverage calls it with the manifest `target_url`. There's no new input and no slug rename. Each audit keeps its stored folders. The existing content check stays: findings `address` must resolve to the target domain (`service-page-coverage.md` procedure, source 1).

Reason: one owner per name removes the mismatch class for every later reader of that pack, without migrating client folders. Real data shows both conventions live today: Robert has `backlink-portfolio-audit/robertbpayne.com` and `technical-seo-audit/robertbpayne-com` in the same client repo (read-only). Cost: one exported function, the coverage reader moves into the analysis code path, and a proof on a writer-produced technical pack.

## Rejected
- One shared site-key resolver for all audits: changing either convention strands existing packs and prior-run lookups and needs a migration.
- Blueprint passes the pack path explicitly: the backlink blueprint doesn't run the technical audit, so whoever writes the handoff still has to compute the same name. That moves the bug instead of removing it.

## Pitfalls
- No technical pack: unchanged. It falls to the sitemap source, then `unavailable` with `shared-pack-missing`, and the report says so (`service-page-coverage.md` unavailable reasons).
- URL with a path or `www`: the writer's function already defines the result, and the reader passes the same `target_url` the technical audit would have used. A target URL mismatch between audits shows as `shared-pack-missing` rather than a wrong pack.

## Questions not in the fork
- Should the coverage finding record the pack path it read, so a reviewer can see which technical audit fed it?
