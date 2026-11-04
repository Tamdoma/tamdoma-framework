# Inventory route after content closed (#516)

## Question

Q1. Which route adds or retires a content unit after content phases closed, and how does the walk get there and back?

### Carries

- forks/outcome-transfer.md (the transfer this route calls).
- Lesson: learnings/LESSONS.md 2026-10-29 (a recovery must be legal from the state where it is needed).

## Findings

- init-manifest.md Rewrite Mode leaves units[] and batching unchanged (:65-72); extract-unit-specs.md Rewrite Mode halts REWRITE_UNIT_UNKNOWN for an id without a spec and skips internal-links.yaml and the batch candidate (:101-107, :801-802); apply-change has no unit lifecycle step (A,B,C).
- batch-lane.ts `validatePartition` refuses manifest units missing from `_batch-assignments.yaml` and assignment ids missing from the manifest (:98-157); the assignments file's immutability is prose only (extract-unit-specs.md:888), so an add or retire must edit it; `batch-lane.ts rewrite --units` already emits handoffs for selected units only (:343-353) (A fact read 2026-11-03).
- internal-links.yaml has no TypeScript reader; specs carry `inputs.internal_links` (A fact read).
- Re-entry: phase-sequence validation admits a return to an earlier slot (.claude/hooks/validation/validate-phase-sequence.ts:601-614); ecommerce-website sanctions an earlier-phase writer dispatch while the client-review gate is pending and the return to lens-client-review (.claude/workspaces/website/blueprints/ecommerce-website.md:911, :915); no website blueprint has a stale-downstream invalidation rule (A fact read).
- The 119-pending observation is unproven (A,B,C).

## Taken

A's pick (autopilot, 2026-11-03), proposed final shape for the focused check:
- One deterministic command, `batch-lane.ts reconcile <manifest> <assignments> --retire <ids> --add <spec paths>`, owns the inventory change: it refuses a retained spec whose `inputs.internal_links` targets a retired route unless that unit is also in the change's rewrite set; it removes retired ids from units[] and assignments, appends added units to units[] and to new batch rows, calls the outcome transfer before publishing the manifest, and prints the added and rewritten unit ids. Retired units' page files and specs stay on disk as history.
- extract-unit-specs Rewrite Mode accepts an id that the IA maps but that has no spec yet (an add) and writes its spec; init-manifest Rewrite Mode hands add and retire to the reconcile command; apply-change ends with a prep handoff naming the delta instead of LOG_RESIDUE.
- Walk path: write-content prep runs as an earlier-phase dispatch (already admitted by the phase-sequence rule), then `batch-lane.ts rewrite --units` for added and rewritten units through write-batch, then finalize, review and verify scoped to those units, then the blueprint's existing return to lens-client-review. No new phase machinery.
Reason: one command owns the inventory, existing lanes do the writing, the walk path already exists.
Rejected: ad hoc edits across manifest, specs and assignments; a full prep run (re-dispatches about 120 units); a new change-request phase.

Correction 2026-11-03 after the focused check (slots/final-shape-B.md F2 and Q1, slots/final-shape-C.md Q2-Q3), A's pick under autopilot: reconcile reads the rewrite set from the manifest's existing `rewrite.unit_ids` mark (init-manifest Rewrite Mode) and a retire-only change with an empty write set skips `batch-lane.ts rewrite --units`; reconcile writes added units' batch rows (`<batch prefix>-g<inventory_generation>-<n>`, existing group and cap rules) and each added spec's `batch:` block, then runs the existing `batch-lane.ts fit` before publishing; retired units' page and spec files move to `<output_dir>/retired/g<inventory_generation>/` so review and verify scans never see them; the write-review-copy website lane accepts the reconcile's printed unit list as its selection; verification stays whole-inventory over the published manifest (deterministic and correct for the new inventory).

Correction 2026-11-03 after leaf review (slots/leaf-review-B.md F2, F4, slots/leaf-review-C.md D1-D2), A's pick under autopilot: retired units' page and spec files are deleted from the working tree by reconcile (git history and the outcome store keep the record), replacing the retired/ folder so no scanner of the output directory sees them; the prep handoff carries `retire_unit_ids` and `add_unit_ids` beside the existing `rewrite_unit_ids`; review selection is held by check-review-edit.ts's recorder (records and checks only the selected pages when given a selection) and the website lane text (batch only the selection), since no script batches review pages.
