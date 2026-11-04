# Design: unit-inventory-reconcile

## Binding decisions, verbatim

From issues/chart/content-unit-change/forks/inventory-route.md, Taken and its Correction:

A's pick (autopilot, 2026-11-03): One deterministic command, `batch-lane.ts reconcile <manifest> <assignments> --retire <ids> --add <spec paths>`, owns the inventory change: it refuses a retained spec whose `inputs.internal_links` targets a retired route unless that unit is also in the change's rewrite set; it removes retired ids from units[] and assignments, appends added units to units[] and to new batch rows, calls the outcome transfer before publishing the manifest, and prints the added and rewritten unit ids. extract-unit-specs Rewrite Mode accepts an id that the IA maps but that has no spec yet (an add) and writes its spec; init-manifest Rewrite Mode hands add and retire to the reconcile command; apply-change ends with a prep handoff naming the delta instead of LOG_RESIDUE. Walk path: write-content prep runs as an earlier-phase dispatch (already admitted by the phase-sequence rule), then `batch-lane.ts rewrite --units` for added and rewritten units through write-batch, then finalize, review and verify scoped to those units, then the blueprint's existing return to lens-client-review. No new phase machinery.
Reason: one command owns the inventory, existing lanes do the writing, the walk path already exists.
Rejected: ad hoc edits across manifest, specs and assignments; a full prep run (re-dispatches about 120 units); a new change-request phase.
Correction 2026-11-03 (final-shape B F2 and Q1, C Q2-Q3): reconcile reads the rewrite set from the manifest's existing `rewrite.unit_ids` mark and a retire-only change with an empty write set skips `batch-lane.ts rewrite --units`; reconcile writes added units' batch rows (`<batch prefix>-g<inventory_generation>-<n>`, existing group and cap rules) and each added spec's `batch:` block, then runs the existing `batch-lane.ts fit` before publishing; retired units' page and spec files move to `<output_dir>/retired/g<inventory_generation>/`; the write-review-copy website lane accepts the reconcile's printed unit list as its selection; verification stays whole-inventory over the published manifest.

Correction 2026-11-03 (leaf review B F2, F4, C D1-D2): retired units' page and spec files are deleted from the working tree by reconcile (git history and the outcome store keep the record), replacing the retired/ folder; the prep handoff carries `retire_unit_ids` and `add_unit_ids` beside the existing `rewrite_unit_ids`; review selection is held by check-review-edit.ts's recorder and the website lane text, since no script batches review pages.

Off route carried: the unproven 119-pending observation (review edits after write-batch hashes); recorded only.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
Interpretation for this leaf: proof is the real `batch-lane.ts reconcile`, `fit`, `create` and `sync` CLIs over a temporary content fixture built with the existing batch-lane test helpers, plus the review lane's selection through its real script; instruction changes are model-facing and the leaf claims no change in model output (no recording of write-content prep exists to replay; stated as a limit); no model call.

## Leaf architecture

- Owned: .claude/skills/_shared/scripts/batch-lane.ts (reconcile subcommand), write-content subroutines prep/init-manifest.md and prep/extract-unit-specs.md (Rewrite Mode add and hand-off), targeted/apply-change.md (prep handoff), extract-unit-specs.md immutability sentence (assignments change only through reconcile), the write-review-copy website lane text (subroutines/lanes/website.md) and its recorder .claude/skills/write-review-copy/scripts/check-review-edit.ts (selection for record and check), tests.
- Consumes from blocked-by leaf unit-outcome-transfer: the exported transfer and the `inventory_generation` term in `requestIdFor`.
- State altered: manifest units[] and `inventory_generation`, `_batch-assignments.yaml` rows, spec `batch:` blocks, retired files deleted. Consumers: `validatePartition` and `create`/`rewrite`/`sync` in batch-lane.ts, advance-phase close coverage (`unfinishedUnits` over the live manifest), check-review-edit.ts structure recorder, test-verify check-writing-pages.ts census, development's manifest readers.
- Open for the plan: how the selection reaches check-review-edit.ts (argument from the review handoff's units).
- Add mapping (C recheck): init-manifest passes each `add_unit_ids` entry to reconcile as `<spec_output_path>/<id>.yaml`, the spec extract-unit-specs wrote for it.
