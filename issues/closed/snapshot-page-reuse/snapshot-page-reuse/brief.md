# Brief: snapshot-page-reuse

## What

1. In update mode, `previewSiteDraws` (`.claude/skills/_shared/scripts/site-draws.ts`) treats an affected site as covered when its current snapshot exists and holds `03-ia/sitemap.json`. A covered site does not call `generateSitemap` for its drawn pages. Its snapshot's drawn pages are the draw result, and cycle ideas append as today. A site that is not covered draws exactly as today.
2. The reused page list drops exactly the effective emitted `new_article` slug set before cycle ideas re-append, so an emitted article keeps its position once.
3. Covered sites' record ids and QA question, topic and geo-scope slugs are reserved before any fresh draw in the run, whatever their config position.

## Why

#686: an update cycle on a live network halts `PLAN_DRIFT` on a site whose pages were never meant to change. Update mode seeds record and QA exclusions from every peer before drawing, and the generator filters pools before its seeded draws, so the redraw picks different records than the deployed snapshot. The QA half moves the same way, and geo scopes move even with topic ownership bound. Every earlier redraw field needed its own carry rule (kept persona, contact pair, retained URL slugs, snapshot titles). Reusing the deployed pages removes the redraw instead of adding a fifth carry.

## Done-criteria

1. A network with two same-type covered sites, the affected one first, a record-bearing trailing peer and no `topic-ownership.json` at update time plans an update cycle with no `PLAN_DRIFT`, and the affected site's drawn pages equal its snapshot's byte for byte. At head the same network halts `PLAN_DRIFT` on that site.
2. A local_qa pair in one city with `topic-ownership.json` bound plans an update cycle on the first site with no `PLAN_DRIFT` and unchanged drawn pages. At head it halts `PLAN_DRIFT` on a geo-scope page.
3. In one run with an earlier fresh affected site and a later covered affected site, the fresh site's draw holds none of the covered site's record ids or QA slugs, and the covered site keeps all of them.
4. A second update cycle on a covered site with one emitted `new_article` from the first cycle, in the peer configuration of criterion 1, emits that article exactly once at its recorded position, both in the staged sitemap and in the dilutor-fit page list.
5. A pool edit on a covered site after deploy plans with byte-equal drawn pages and no halt. A recorded link-plan anchor drift on the second affected site still halts `PLAN_DRIFT` and leaves every final path unchanged (bytes and mtimes).
6. For each covered site, the drawn pages and `record_draws` in the update preview equal the ones the initial plan's preview returned for that site.

Criteria 1 to 4 each fail at head.
