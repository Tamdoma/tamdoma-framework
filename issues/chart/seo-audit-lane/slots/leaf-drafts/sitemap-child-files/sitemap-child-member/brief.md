# Brief: sitemap-child-member

## What

`mapSitemapMembership` (`.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts`) stops treating sitemap files as sitemap members. A member is left out of members, bad members and orphans when it is the `Source` of `XML Sitemap` rows, or when its Internal:All row has status 200 and a media type, trimmed and lowercased before `;`, of `application/xml` or `text/xml`. When no page member remains but sitemap files were listed, the coverage gap says only sitemap files were listed instead of saying `XML Sitemap` rows are missing. Observable: an audit of a site with a sitemap index writes no orphan finding for its child sitemap files and no missing-from-sitemap wave.

## Why

A sitemap index links to its child sitemaps with the same `XML Sitemap` row type it uses for pages. The mapper takes every link target as a page. A sitemap file has a real indexable 200 row with 0 inlinks (the shape of g2b's own `/sitemap.xml` row in `raw/internal_all.csv`), so a child file passes every check and is reported as a sitemap-only orphan (#784). The nested case is reproduced only by a hand-written fixture (B F11).

## Done-criteria

1. A sitemap index listing one child sitemap that lists pages gives the same members, bad members and orphans as the same pages listed flat; neither sitemap file appears in any `sitemap-membership` finding or in the `sitemap_membership` section (B F11, D G11). Shown failing on main before the fix. Proof: the leaf's own test in `bun run test:technical-page-inventory`.
2. An index listing an index listing a child gives the same result as criterion 1; both index and child files are left out.
3. A child sitemap that lists no pages and returns a non-200 status stays a `non_200_member`, whether its Internal:All media type is `application/xml` or `text/html`. A file that is the `Source` of `XML Sitemap` rows was read, so the source rule applies to it whatever its status (B F11).
4. A child sitemap with status 200 and media type `Application/XML; charset=utf-8` that lists no pages is not a member; when the index lists only such files, no missing-from-sitemap finding is written and one coverage gap is written through `appendGap` with `missing: ["XML Sitemap page rows"]` and `recovery: "the sitemap lists only sitemap files; check that each child sitemap lists pages"` (D G11).
5. The flat full-tier g2b bundle (`.claude/skills/test-audit-technical-seo/kit/fixtures/modernmedicalfl-g2b-full`) keeps its 57 members and the same sitemap-membership findings as on main.
