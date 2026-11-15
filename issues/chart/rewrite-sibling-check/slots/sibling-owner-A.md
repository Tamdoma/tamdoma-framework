# sibling-owner notes, slot A (HEAD 10d79e7a75, 2026-11-14)

## Q2 placement

- Pick: writer rewrite, writer `sync --units`, then the selected review, then the extraction rewrite. Reason: a review edit changes page bytes, so a writer record stops being current (`unit-outcomes.ts:633` revisionsMatch, `:733` unitStatus); a `sync --units` after the review would write `pending` and break parallel.md step 3's "every selected unit must be complete in both manifests". Syncing before the review keeps the status lines `complete`, the same state the create lane leaves (review phase runs after the writer phase closes, national-brand-website.md:509, 1347). Extraction then reads reviewed pages. Cost: writer outcome records are stale after review, as in the create lane; a later whole-manifest writer sync (already forbidden by parallel.md:109) would mark them pending.
- Rejected: review before the writer sync (sync would void the edited units); review after extraction (JSON carries pre-review text and the extraction records void).
- Evidence: better-than-training, inspected code above.
- Pitfalls: (1) someone re-syncs writer units after review; removed by parallel.md naming the order and the reason in one sentence. (2) extraction emitted before the review; removed by the step order.
- Missing question: none.

## Q3 comparison scope

- Pick: selected pages plus the untouched pages of the same `page_type`, read-only; edits only on selected pages. Reason: the removed payload compared a rewritten page with untouched siblings; selected-only drops that job, which the operator's words forbid unless it is redundant. Cost: on #617, about 140 product pages read per rewrite, carried forward in batches of 8 by SKILL.md Step 4.
- Rejected: selected only (drops untouched coverage); untouched pages of the same route parent (#617's route parent is the flat `/proizvodi/`, same cost, and route parent was never a recorded reason).
- Pitfalls: reviewer edits an untouched page whose JSON is never redone; removed by lane text "edit only selected pages" and a leaf criterion showing untouched pages byte-identical after a selected review.

## Q4 repeats that are not defects

- Pick: lanes/website.md says a passage each page is required to carry by its own inputs (a `state: known` purchase fact, an approved span, a business-record line such as shipping or legal terms) is not a repeat defect. Website lane only, since SKILL.md Step 4 serves four lanes. Reviewer judgment, no word list (signpost 4a).
- Rejected: no exemption (Process 7 inserts purchase facts that Step 4 would then remove).

## Q5 selection input and previous handoff

- Pick: declare one optional input `unit_ids` (string list) on write-review-copy, read only by the website lane. Reason: the dispatch set includes reconcile's added ids, which are not in the manifest `rewrite.unit_ids` mark (batch-lane.ts:19, init-manifest.md:78), so reading the mark misses added pages (#617's 76 were added pages). `previous_phase_handoff_path` is one write-batch handoff the rewrite emitted (it carries the writer `outputs.deliverable_dir`).
- Rejected: read the manifest mark (misses added ids); no declared key, free-form handoff text (lane text already refers to "a unit selection" with no key, 6813a37156, and no procedure dispatches it).
- Key parts to observe before handoff: (a) a review handoff carrying `unit_ids` passes pretool-skill and inject-context renders it; (b) `check-review-edit.ts record/check website <dir> --units` on the committed ecommerce fixture; (c) `sync --units` after a page edit writes `pending` (why the order); (d) `batch-lane.ts rewrite` on the ecommerce fixture emits handoffs once siblingHeroes is gone (leaf criterion, not a charting proof).
