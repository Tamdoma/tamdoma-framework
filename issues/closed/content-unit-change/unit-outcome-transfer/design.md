# Design: unit-outcome-transfer

## Binding decisions, verbatim

From issues/chart/content-unit-change/forks/outcome-transfer.md, Taken and its Correction:

A's pick (autopilot, 2026-11-03), proposed final shape for the focused check: the manifest is rewritten in place (same path). Before the rewrite is published, one exported unit-outcomes function, under the existing outcome-store flock, copies into the successor request id each retained unit's record that is complete and current and whose revisions still match the unit's successor manifest entry, marking it `carried_from: <predecessor request id>`; added units and units whose entry or inputs changed get nothing. Publishing the rewritten manifest makes the predecessor request non-live, so `unitStatus` and `unfinishedUnits` both read only successor proof; the predecessor's records stay as history. A retired id re-added later inherits nothing.
Reason: one writer at one boundary; no second manifest and no change to request identity; removes B's cross-request defect because only one manifest is live.
Rejected: per-unit request identity (wider migration of every consumer); pinning or a second manifest file (keeps two live requests, B's defect); copying every record (revives changed or retired units).
Correction 2026-11-03 (final-shape B F1, C Q1): each inventory transition bumps a top-level manifest field `inventory_generation` that `requestIdFor` hashes (a manifest without the field hashes as today); a carried record keeps its `attempts[]`, `attempt_id` and `log_fingerprint` verbatim with `request_id` rewritten and the request's `manifest_path` kept as the same path.

Correction 2026-11-03 (leaf review B F3, F5): a record carries only when the unit's successor manifest entry (minus status) equals its predecessor entry and its revisions match; units in the transition's rewrite set never carry.

Lesson carried: learnings/LESSONS.md 2026-10-18 (store idempotent per attempt_id, never deletes).
Exclusion: the reconcile command and route instructions belong to leaf unit-inventory-reconcile; this leaf exports the transfer and the identity change only.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
Interpretation for this leaf: proof is the real unit-outcomes functions and `batch-lane.ts sync` over temporary manifests, specs and artifacts with the existing unit-outcomes test helpers; the re-add collision case (criterion 2) is written at charting; no model call.

## Leaf architecture

- Owned: `requestIdFor` (generation term), the new exported transfer function, tests.
- Reused: `revisionsMatch`, `readOutcomes`/`liveRequestIds` liveness, the flock in `evaluateAttempt`, `RequestRecord`/`StoredUnitOutcome` shapes.
- State altered: request ids of manifests carrying `inventory_generation`; new successor request records. Consumers relying on it: `unitStatus` (batch-lane.ts sync, retirement-retry.ts, prepare-briefs.ts, advance-phase.ts unit proof), `unfinishedUnits` (advance-phase close coverage), `evaluateAttempt` idempotency per attempt_id.
- Open for the plan: the transfer's signature (paths in, records out) as a pure function plus one locked write, per the repo's functional style.
