# Review A: unit-inventory-reconcile

Base: `e9c38efadb2057b2a565df0aacf99289a03a387c`
Reviewed head: `d8183e6d0ffa98448b5abb90f97b84b20966a359`

## Verification evidence (from implementation/report.md + live rerun)

- reconcile-tests: 7/7 pass on head — `check reconcile-tests: 0 implementation/check-reconcile-tests-1793716355267-923492.log` (rerun confirmed green on the reviewed head).
- review-selection-tests: 3/3 pass — `check review-selection-tests: 0 implementation/check-review-selection-tests-1793716355506-924746.log`.
- instruction-checks: 99/99 — `check instruction-checks: 0 implementation/check-instruction-checks-1793716342962-917538.log`.
- `akrogon verify`: green on `d8183e6d0f`; `bun run hooks:typecheck` clean.
- `Test-Change:` trailer on `511b8e5977` cites brief criterion 1 — judged consistent: the brief deletes b's page/spec and leaves the added unit's page to the `rewrite --units` dispatch; the corrected expectation asserts exactly that.

## Diff judged

- `batch-lane.ts` reconcile: validation-first ordering is correct — every refusal path exits before the staged files are written, and `finally` removes `.reconcile-next` files on failure. `transferInventory` runs after `fit` and before `renameSync`, matching the locked "calls the outcome transfer before publishing". `jsonBatchId` is a minimal, correct fix for string batch ids (`b-g2-1`) crashing `JSON.parse(jqRender(batch_id))`; numeric/JSON-string ids are untouched. Spec `batch:` blocks, `<prefix>-g<gen>-<n>` rows, retired page+spec deletion, printed set all match the plan. `rewrite.unit_ids` on the successor correctly becomes the printed set.
- `check-review-edit.ts --units`: manifest-side resolution is fail-closed; `recordLane` filters only the website scan; no-selection path is byte-identical.
- Doc edits match the shipped usage strings.

## Findings

### Fix

- **F1 — extract-unit-specs Rewrite Mode never sees `retire_unit_ids`/`add_unit_ids`; a retire-only or add-only prep handoff runs a full extraction.** Source: the documented route — `apply-change.md` ends with a prep handoff carrying `retire_unit_ids`/`add_unit_ids`/`rewrite_unit_ids`, and route `prep` runs `prep/extract-unit-specs` then `prep/init-manifest` (SKILL.md `routes:`). `extract-unit-specs.md` triggers Rewrite Mode only "when the handoff carries `rewrite_unit_ids`" (:103) and declares no `retire_unit_ids`/`add_unit_ids` inputs (:41 ff.). So a retire-only change (`retire_unit_ids: [b]` only, the case criterion 2 and the design's Correction require) or an add-only change hits extract-unit-specs in FULL mode: it regenerates every `[spec_output_path]/[id].yaml` with a new `prep_run` stamp (Step 3 writes `prep_run` on every generated spec). Consequence today: regenerated spec bytes differ for every retained unit, so `input_revision` mismatches and `transferInventory` carries nothing (`carried: []` silently) — the completed records this leaf exists to preserve are lost and every retained unit silently returns to pending work, the exact stale-every-unit failure of Tamdoma/tamdoma-framework#516. It also writes `internal-links.yaml` and a new `_batch-assignments.candidate.yaml` the rewrite-mode init-manifest does not publish. Criterion hit: done-criteria 1 (c's outcome complete after reconcile — depends on spec bytes being untouched) and 4 (route stated consistently — the delta fields have no defined behavior at the first subroutine). Repair direction (seat's choice): extract-unit-specs treats `retire_unit_ids`/`add_unit_ids` as Rewrite Mode triggers with the spec-writing set being `rewrite_unit_ids ∪ add_unit_ids` (retire-only → writes nothing), and its frontmatter gains the two optional keys so a handoff carrying them validates.

### Nits

- **N1 — `batch_type` on a mixed-type added chunk takes the first unit's type.** `--add` units are chunked per `group` only; a chunk mixing `batch_type` values writes one `batch_type` row from `chunk[0]`. Write-content units declare no `batch_type`, so unreachable today through the documented route; deferred because no current caller produces mixed-type adds. Promotes to Fix when a lane emits `batch_type` units through reconcile.
- **N2 — Emitted handoff ids for string batch ids render JSON-quoted** (`reconcile-r1-b"b-g2-1"`). `batchHandoffJson` owns id construction; cosmetic only — `logBasename` strips the quotes for the log path and `validatePartition`/`selectUnits` see the raw string. Deferred: no consumer parses handoff filenames.
- **N3 — A retired unit without `route` contributes the literal string `'null'` to `retiredRoutes`.** A retained spec could then only falsely refuse if it declared `to_route: null`, which spec extraction never emits. Deferred: unreachable through real specs.

## Doc pointers

- `init-manifest.md`/`extract-unit-specs.md`/`apply-change.md`/`website.md`/`SKILL.md`: behavior documented matches the shipped usage strings; the only doc-level defect is F1's missing gate.
- No `AREA.md` files touched.

## Verdict

**fix** — one Fix (F1), three Nits.
