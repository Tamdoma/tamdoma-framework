# Brief: content-prune-replan

## What

When content-prep runs for a site, it removes `04-content` bodies, pages, evidence, page briefs and repair briefs for every slug outside the keep-set, before the writing round. The keep-set is every slug in the site's current `03-ia/sitemap.json` plus the effective slug of each pending new_article idea that prep did not reject. Content-finalize reads, assembles and lists only pages in the same keep-set (A,B,C).

## Why

Tamdoma/tamdoma-framework#468: after a re-plan dropped 177 pages, their old content stayed on disk; finalize-network.ts read the directories and appended non-sitemap slugs (`extras`), so site-6's weave manifest listed 88 pages for a 51-page sitemap, review worked around stale files, deleting them mid-review read as page_missing, and the renderer refuses orphan pages (CONTENT_ORPHANED).

## Done-criteria

1. After a re-plan removes slugs from a site's sitemap, rerunning content-prep leaves no body, page, evidence, page brief or repair brief for a removed slug. Shown red on the base. (B) Pruning removes nothing for a kept slug: bodies, pages and evidence of kept slugs stay unchanged, and prep still regenerates the briefs it selects from current inputs as today.
2. In an update cycle, content for current sitemap pages and for pending, non-rejected new_article ideas survives content-prep, including an idea whose slug network-plan has not yet appended to the sitemap; a brief prep already wrote for such an idea is not rewritten on a second prep run (C); a pending idea that prep rejects keeps nothing alive (B).
3. Choice files keep their current handling, and non-page support data in `04-content` (outside the per-slug directories) is untouched.
4. Rerunning content-prep on unchanged inputs, including a resumed request, removes nothing and is idempotent.
5. (B,C) With a stray evidence file for a non-sitemap slug, including one without a generation stamp, content-finalize neither assembles it into a page nor reports its refusals, and its weave manifest lists only keep-set pages. Shown red on the base.
7. (A,B) A new page that network-plan appended to the sitemap for a new_article idea is listed in the weave manifest and survives the next content-prep, both while its idea is pending and after finalize marks it applied.
6. Content-prep validates the site's sitemap and the update-cycle ledger state before any removal; an invalid input halts with nothing removed; a first build with no weave manifest prunes normally (B).
