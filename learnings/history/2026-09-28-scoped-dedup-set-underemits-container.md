# Scoped dedup set under-emits the declared collision domain

Case: appended-page-records review (2026-09-28), `network-plan.ts` pending-idea collision sweep.

Evidence: plan D7(c) declared the collision scope "every other pending `new_article` in the same cycle", where a cycle spans every open site. The implementation built `pendingSlugs`/`pendingTitles` inside the per-site loop from `cycleEntry.site.ideas` only, while the sitemap-arm sets were pre-run snapshots and `plannedTaken` was also site-scoped. Result: identical pending ideas on two open sites of one cycle both recorded `planned_slug` and both appended a page with the same `record_id`, breaking the network-wide record-once invariant (QP-O1) with no rejection.

Learning: when a uniqueness contract is scoped to a multi-entity container (cycle, network, run), build the dedup/collision set at the container level — spanning every entity — not inside the per-entity loop where only that entity's rows are visible. Check the repair by replaying the literal contract scenario (two entities, same key, one container), not the per-entity equivalent.
