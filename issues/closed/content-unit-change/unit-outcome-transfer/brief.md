# Brief: unit-outcome-transfer

## What

`.claude/skills/_shared/scripts/unit-outcomes.ts` gains one exported transfer for an inventory transition: given the current manifest and its successor (same path, `inventory_generation` bumped, units added, retired or rewritten), it copies, under the existing outcome-store lock and before the successor is published, each retained unit's record that is complete and current, whose successor manifest entry (minus status) equals its predecessor entry, whose revisions match, and that is not in the transition's rewrite set, into the successor request, with `carried_from` naming the predecessor request; attempt history, `attempt_id` and `log_fingerprint` are kept and `request_id` is rewritten. `requestIdFor` hashes `inventory_generation` when the manifest carries it; a manifest without it keeps today's id.

## Why

After content phases closed on ecommerce-website (Tamdoma/korvat), a client change removed two pages and added a blog; any change to the unit list changes the request id and makes every unit's proof stale, so a 3-page change forces a full content loop over about 120 units (Tamdoma/tamdoma-framework#516).

## Done-criteria

1. After a transition that retires two units and adds one, every retained unit outside the rewrite set whose manifest entry, spec and artifacts are unchanged reads complete through `unitStatus`, `unfinishedUnits` and `batch-lane.ts sync` on the published successor; the added unit, every rewrite-set unit and any retained unit whose entry (including only its output path), spec path, inputs or artifact bytes changed read pending.
2. Predecessor proof never satisfies the successor: after the successor is published the predecessor request is not live; retiring a unit and later re-adding it with an identical entry and unchanged bytes leaves it pending; a manifest without `inventory_generation` keeps its current request id and outcomes.
3. A transfer interrupted before publication leaves the predecessor's outcomes reading as before, and rerunning the transfer gives the same successor records; records are never deleted.
