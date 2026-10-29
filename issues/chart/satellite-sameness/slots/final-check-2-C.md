# Second final-shape check, slot C

Corrections 7 and 8 checked against the corrected drafts and HEAD 1e5d75957, 2026-10-28. Tier better-than-training (inspected repo code). Disagreements only.

## Correction 7, content-prune-replan

Does not close. It narrows Taken instead of satisfying it, and it breaks a tested prep contract the draft never names.

1. Contradiction inside the leaf. Design quotes Taken verbatim as binding: the keep-set is sitemap slugs "plus pending update-page slugs". The corrected brief and design then define the keep-set as sitemap only. Those are the same only when network-plan has already appended the pending page. The final-shape note does not amend forks/sameness-rules.md Taken, so the implementer is handed two definitions of the central term. Either A amends Taken, or the keep-set keeps pending slugs.

2. The planned_slug-null path is a supported prep behavior, not a pre-existing gap that can be routed off. prepare-briefs.test.ts test "new_article brief uses the authored slug, records planned_slug and carries subject" (inspected 2026-10-28) runs prep on a pending new_article idea whose slug is in no sitemap, expects the brief written, `planned_slug` recorded in the ledger, and a second prep run leaving the brief file byte- and mtime-identical. Sitemap-only pruning breaks that test on the second run (brief deleted and regenerated) and, worse, deletes any body, page and evidence written for that slug between prep runs. The design's justification, that the renderer already refuses such pages, is not equivalent: refusal preserves the written content so a later network-plan rerun can append the page to the sitemap and use it, while pruning destroys it first. No criterion names this expectation change, so an implementer discovers it as a red test with no recorded reason to change it.

Fix that closes it: keep-set = sitemap slugs plus effective slugs (`planned_slug ?? idea.slug`) of pending, non-rejected `new_article` ideas, in prep and finalize alike, which is what Taken already says. My previous check's ledger-read settle stands.

## Correction 8, contact-form-profiles

The additive-catalog half (C) closes: brief What now states the current 8 profiles keep ids and field sets. The design-prep half leaves a guess that decides criterion 7.

Criterion 7 promises "a site that is not redesigned keeps its pin". The design describes the change as upgradeSiteIds changing "to select every site designed in the run whose pin is below RENDERER_VERSION". In current design-prep.ts (inspected 2026-10-28), the selection loop runs over all affected siteIds and counts a site as designed when it has a package on disk OR an emitted design unit this run. Raising only the threshold from PACKAGE_MIN_RENDERER to RENDERER_VERSION, which is the literal change the design paragraph describes, upgrades every previously packaged site in the run even when no redesign unit was emitted for it. Its existing name/email/message template then builds under the new bundle and fails `SITE_PACKAGE_INVALID` unless its drawn profile happens to be minimal. That breaks criterion 7's keeps-its-pin clause for exactly the sites it protects.

Settle the predicate in the design, not just the threshold: the raised threshold applies to sites with an emitted design unit this run (designedSiteIds); package-on-disk alone no longer selects a site for upgrade. Add that case to criterion 7's proof: a packaged, pinned site with no redesign unit in the run keeps its pin.
