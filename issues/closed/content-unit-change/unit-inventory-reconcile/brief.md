# Brief: unit-inventory-reconcile

## What

`bun .claude/skills/_shared/scripts/batch-lane.ts reconcile <manifest> <assignments> --retire <ids> --add <spec paths>` changes a closed content inventory in one deterministic step. It reads the rewrite set from the manifest's `rewrite.unit_ids` mark; refuses when a retained unit's spec links (`inputs.internal_links`) to a retired route and that unit is not in the rewrite set; bumps `inventory_generation`; removes retired units from `units[]` and the assignments and deletes their page and spec files (git history and the outcome store keep the record); appends added units to `units[]`, to new batch rows `<prefix>-g<generation>-<n>` and to each added spec's `batch:` block; runs the existing `fit` check; calls unit-outcome-transfer; publishes the manifest and assignments; and prints the added and rewritten unit ids. write-content's route uses it: extract-unit-specs Rewrite Mode writes a spec for an id the IA maps but that has no spec yet, init-manifest Rewrite Mode hands add and retire to reconcile, `targeted/apply-change` ends with a prep handoff carrying `retire_unit_ids`, `add_unit_ids` and `rewrite_unit_ids` instead of LOG_RESIDUE, `rewrite --units` dispatches only the printed units (skipped when none), and the write-review-copy website lane and its recorder `check-review-edit.ts` review and record only the printed units.

## Why

After content phases closed on ecommerce-website (Tamdoma/korvat), apply-change could not retire two pages or add the blog page: rewrite mode cannot change `units[]`, extract-unit-specs halts REWRITE_UNIT_UNKNOWN for a new id, and the only way through was a full prep run that stales every unit (Tamdoma/tamdoma-framework#516).

## Done-criteria

1. On a completed 3-unit content fixture, `reconcile --retire b --add <spec of d>` with `rewrite.unit_ids: [a]` publishes a manifest and assignments that pass `batch-lane.ts fit` and `create`'s partition check, prints `a` and `d`, deletes b's page and spec, and leaves c's outcome complete and a, d pending (a is pending because it is in the rewrite set).
2. reconcile refuses and writes nothing when: a retained spec links to a retired route and its unit is not in the rewrite set; an added spec's id is already in the manifest; a retired id is not in the manifest; or `fit` refuses the result. A retire-only change prints no units, and the route skips `rewrite --units`.
3. `check-review-edit.ts` given a unit selection records and checks only those pages, and with no selection records the whole pages directory as today; the website lane text tells the reviewer to batch only the handoff's selection when one is present.
4. The write-content and write-review-copy instructions state the route (apply-change prep handoff fields, extract-unit-specs add, init-manifest hand-off, rewrite dispatch, review selection) consistently with the command's arguments, and the existing write-content instruction checks pass.
