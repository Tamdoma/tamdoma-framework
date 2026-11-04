# Slot C leaf recheck: content-unit-change (#516)

## outcome-transfer.md correction

Holds. Entry-equality (minus status) plus revision match is exactly the gate `revisionsMatch` and the `units` hash already implement (`.claude/skills/_shared/scripts/unit-outcomes.ts:134-152,638-654`); "rewrite-set units never carry" is explicit and consistent — a rewrite-set unit gets re-dispatched, so stale proof for it would be wrong. Updated criterion 1 (brief.md:13) now requires unchanged manifest entry and names the output-path-only change, resolving B F3. Criterion 2's re-add case is covered by `inventory_generation`; criterion 3's interrupt case is safe because pre-publish successor records sit under a non-live request id.

## inventory-route.md correction

Holds with one contract nit.
- Deleting retired page/spec files resolves B F2 and C D1: `check-review-edit.ts:115`'s `**/*.md` scan has nothing to find. Deletion is irreversible in-tree but git history and the outcome store keep the record, and the retired unit's old proof is unreachable anyway (non-live request, deleted bytes).
- `check-review-edit.ts` as the selection owner resolves B F4 and C's earlier note: it is the only installed script, owned at design.md:23, and "Open for the plan" (:26) correctly defers only the argument plumbing.
- Criterion 1's "a is pending because it is in the rewrite set" resolves B F5: the fixture needs no spec mutation since rewrite-set membership alone blocks the carry.
- Nit, non-blocking: the handoff carries `add_unit_ids` while the command takes `--add <spec paths>` (brief.md:13); the id-to-spec-path mapping (`<spec_output_path>/<id>.yaml`) is deterministic but unstated. One line in "Open for the plan" would remove the guess.

## Deliverability within ownership

- unit-outcome-transfer: deliverable. All three criteria run on real `unitStatus`/`unfinishedUnits`/`batch-lane.ts sync` over fixtures inside code the leaf owns or only invokes.
- unit-inventory-reconcile: deliverable. `reconcile`/`fit`/`create` live in owned `batch-lane.ts`; the selection proof lives in owned `check-review-edit.ts`; criterion 4's instruction consistency is checked by existing write-content checks. No criterion reaches outside the Owned list.
