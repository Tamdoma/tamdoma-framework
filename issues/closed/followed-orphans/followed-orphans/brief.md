# Brief: followed-orphans

## What

`.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts` decides `sitemap_only_orphan` by followed reachability from the crawl start instead of "any non-self internal `Hyperlink` row":

- The walk starts at `manifest.site` and at every internal page whose `Hyperlink` row count is below its `internal_all.csv` `Inlinks`. It follows `HTTP Redirect` rows, and follows a `Hyperlink` row only when its `Follow` is true (case-insensitive) and the source page's `internal_all.csv` row has no `nofollow` or `none` token in any `Meta Robots *` or `X-Robots-Tag *` column. Self-links never count. A `Hyperlink` source with no `internal_all.csv` row counts as followable and is judged on `Follow` alone. (D,E)
- Valid http and https addresses are compared after fragment removal and `new URL(...).href`. A row whose address cannot be parsed forms no edge and never stops the mapper. Output keeps the original strings. (B,E)
- An unreached indexable 200 member is `sitemap_only_orphan` with `cause` `no_inlinks`, `nofollow_only` or `unreachable`. The crawl start is never an orphan. A member with a short link export stays `link_export_incomplete`.
- A missing `Follow` column, or a start that matches no `Address` and no `HTTP Redirect` source, is a partial outcome: the section is written with `members`, `bad_members`, `missing`, `link_export_incomplete` and empty `orphans`, plus one `data_not_available` finding naming the missing column or the unmatched start and its recovery. `Follow` is not added to `LINK_REQUIRED_COLUMNS`.
- When no robots column exists, the section carries `source_robots: "not_captured"` and source pages count as followable.

The `sitemap_membership` sentence in `docs/consumer-design-notes.md` (Page inventory section) names the `cause` field, `source_robots` and the partial outcome. No other prose changes.

## Why

Tamdoma/tamdoma-framework#687: 9 sitemap posts linked only from `noindex, nofollow` archive pages, or from other posts in that group, were reported as linked. The mapper counts any internal link row and reads neither `Follow` nor source robots, so pages crawlers cannot reach through followed links are never reported as orphans.

## Done-criteria

1. On a synthetic `*.test` bundle where a sitemap post is linked only by a `Follow=false` row, only from a page whose `Meta Robots 1` is `noindex, nofollow`, or only from pages in a group the walk does not reach, the mapper reports it as `sitemap_only_orphan` with `cause` `nofollow_only`, `nofollow_only` and `unreachable`. Before the change each case reports no orphan.
2. On the same bundle, a post reached through a followed chain from the crawl start, a post behind a hub whose `Hyperlink` rows fall short of its `Inlinks`, and the crawl start page itself are not orphans.
3. A manifest `site` without the trailing slash reaches the same result as with it. A start that matches no `Address` and no redirect source writes the section with empty `orphans` and one `data_not_available` finding naming the start.
4. An export without the `Follow` column writes the section with `members`, `bad_members` and `missing` filled, empty `orphans`, and one `data_not_available` finding naming `Follow` and the recovery "re-export `Links:All Inlinks`". The completeness preflight still accepts that bundle at full tier.
5. With no robots column in `internal_all.csv`, the section carries `source_robots: "not_captured"` and orphans are judged from `Follow` alone. With robots columns present the field is absent.
6. `modernmedicalfl-g2b-full` and `triage-rule-edges` give the same `sitemap_membership` members, bad members, missing and orphan addresses before and after the change, and `internal-all-robert` (no link export) gives the same gap finding and no section. (B,C,D)
