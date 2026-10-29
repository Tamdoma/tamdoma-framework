# Final-shape check, slot C

Corrections checked against the corrected drafts and HEAD 1e5d75957, 2026-10-28. Tier better-than-training (inspected repo code). Disagreements only.

## Correction 1, qa-disjoint-draws

none. Identity fields verified in generate-sitemap.ts: topic_cluster pages carry `topic_slug` equal to slugify(topic), geo_cluster pages carry `geo_scope`, question_detail pages carry the question record's slug, and validation enforces both fields. Criterion 4's halt detail is plan-level wording on an existing capacity error that already carries site, need and have.

## Correction 2, anchor-visible-target

none. `measurementIdentity` exists in satellite-site-capture.ts and feeds `measurement_hash`, as the design claims.

## Correction 3, reader-focused-copy

none

## Correction 4, copy-repair-limit

none

## Correction 5, content-prune-replan

One open point in the corrected design is not actually open, and leaving it open lets the plan pick the branch that fails criterion 7. Design says: "whether an accepted new-page slug is already in the sitemap by finalize time (then the sitemap alone suffices there) or must be read from ledger state; criterion 7 holds either way."

It does not hold either way. In prepare-briefs.ts pending-idea resolution (inspected 2026-10-28), a pending `new_article` idea with `planned_slug` null and a slug not yet in the sitemap, manifest or pages is accepted in that same prep run: it goes into `plannedSlugs`, gets a brief and a writing unit, and prep never writes the sitemap (no sitemap write anywhere in prepare-briefs.ts). Pages written for those slugs reach today's weave manifest only through the `extras` append in finalize's slugOrder. So for that path, the slug is not in the sitemap at finalize time, and a sitemap-only keep-set in finalize drops the page criterion 7 requires listed.

Settle it in the design instead of the plan: finalize's keep-set reads pending `new_article` effective slugs from ledger update state (prep records them there with `setPlannedSlug`), the same membership rule prep uses after its in-memory rejection pass. One related guess rides with it: slugOrder "without `extras`" states no manifest position for a keep-set slug that has no sitemap position. State a deterministic placement for those pages (for example after sitemap order, sorted), or criterion 7's "listed" leaves ordering to directory iteration.

## Correction 6, contact-form-profiles

One guess left: nothing states the catalog extension is additive over today's profiles. The existing 8 profile ids and their field sets must stay unchanged in the grown catalog. Three criteria depend on old ids resolving to the same field sets: criterion 5 (read-only peers' recorded profiles are excluded and unchanged), criterion 7 (a pre-change package passes after redesign "to its profile", which is an old catalog id recorded on its sitemap), and criterion 8 (fixture sites recorded `standard` and `detailed`). An implementer who replaces the catalog with 16 fresh profiles satisfies criterion 4 as written while every recorded profile in existing sitemaps becomes unknown to the checker. Add one line to brief or design: the current 8 profiles keep their ids and field sets, new profiles are added beside them.
