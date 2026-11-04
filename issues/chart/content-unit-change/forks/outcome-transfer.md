# Outcome transfer across an inventory change (#516)

## Question

Q1. When units are added to or retired from a content manifest after content closed, how do unchanged units keep their completed outcome proof?

### Carries

- Lesson: learnings/LESSONS.md 2026-10-18 (outcome store idempotent per attempt_id, never deletes records; history learnings/history/2026-10-18-outcome-store-attempt-idempotent.md).
- Lock: issues/chart/satellite-walk-unblock/forks/scope-split.md left #516 for a door that designs outcome identity.

## Findings

- `requestIdFor` (.claude/skills/_shared/scripts/unit-outcomes.ts:134-152) hashes blueprint, output_dir and units minus status; a request is live only while its manifest file still fingerprints to it (:170-185); `readOutcomes` marks records current only for live requests with matching revisions (:656-683); `unfinishedUnits` reads only the manifest's own request (:685-699); `unitStatus` scans every request (:701-708) and is called by batch-lane sync (batch-lane.ts:664), retirement-retry.ts:56, prepare-briefs.ts:847 and advance-phase.ts:403, :519 (A fact read 2026-11-03).
- Opening map: A per-unit identity; B explicit transition carrying revision-valid records with provenance; C pin `request_manifest_path` (withdrawn in rebuttal: liveness reads the stored manifest path directly).
- Final-shape check 2026-11-03: B found that a successor manifest at a new path leaves the predecessor request live, so `unitStatus` can mark a successor unit complete from the predecessor (slots of stale-dispatch-close, final-shape-B.md item 9).
- Close coverage uses `unfinishedUnits` over the whole live manifest (advance-phase.ts:301); retired ids leave that check once they leave units[] (A fact read).

## Taken

A's pick (autopilot, 2026-11-03), proposed final shape for the focused check: the manifest is rewritten in place (same path). Before the rewrite is published, one exported unit-outcomes function, under the existing outcome-store flock, copies into the successor request id each retained unit's record that is complete and current and whose revisions still match the unit's successor manifest entry, marking it `carried_from: <predecessor request id>`; added units and units whose entry or inputs changed get nothing. Publishing the rewritten manifest makes the predecessor request non-live, so `unitStatus` and `unfinishedUnits` both read only successor proof; the predecessor's records stay as history. A retired id re-added later inherits nothing.
Reason: one writer at one boundary; no second manifest and no change to request identity; removes B's cross-request defect because only one manifest is live.
Rejected: per-unit request identity (wider migration of every consumer); pinning or a second manifest file (keeps two live requests, B's defect); copying every record (revives changed or retired units).

Correction 2026-11-03 after the focused check (slots/final-shape-B.md F1, slots/final-shape-C.md Q1), A's pick under autopilot: each inventory transition bumps a top-level manifest field `inventory_generation` that `requestIdFor` hashes (a manifest without the field hashes as today, so existing requests keep their ids), so retire-then-re-add with identical entries never revisits a historical request id (B F1, confirmed by B with a read-only requestIdFor call); a carried record keeps its `attempts[]`, `attempt_id` and `log_fingerprint` verbatim with `request_id` rewritten to the successor and the request's `manifest_path` kept as the same path (C Q1).

Correction 2026-11-03 after leaf review (slots/leaf-review-B.md F3, F5), A's pick under autopilot: a record carries only when the unit's successor manifest entry (minus status) equals its predecessor entry and its revisions match; units in the transition's rewrite set never carry.
