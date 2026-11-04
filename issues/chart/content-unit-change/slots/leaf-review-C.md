# Slot C leaf review: content-unit-change (#516)

## 1. Corrections

### outcome-transfer.md

Holds. `inventory_generation` in `requestIdFor` removes the retire-then-re-add collision: re-adding an identical entry under a bumped generation yields a new request id, so the old request stays non-live and its records never read `current` (`.claude/skills/_shared/scripts/unit-outcomes.ts:678-683`). Attempts kept verbatim with `request_id` rewritten answers Q1. The `manifest_path`-stays-same-path note is required for liveness and stated.

### inventory-route.md

Defect: "retired units' page and spec files move to `<output_dir>/retired/g<inventory_generation>/` so review and verify scans never see them" is false for the review lane. `check-review-edit.ts:115` scans `**/*.md` under the deliverable dir (the `output_dir` root), and `scan` at :47-51 has no exclusion; `retired/g<n>/*.md` files are read into the structure record and throw the record/check diff off. Writing-pages verification is unaffected (`check-writing-pages.ts:109-110,306-309` reads manifest `units[]`, never the tree). Fix is either: move retired files outside the scanned root, or make `scan` exclude `retired/` — a decision the leaf must name.

Residual question: `rewrite.unit_ids` cannot carry retired ids or spec paths, so the prep handoff's delta needs field names for `--retire <ids>` and `--add <spec paths>` that init-manifest passes through to reconcile. Unspecified in both the correction and the leaf brief; the implementer otherwise invents the contract.

## 2. Leaf drafts

### unit-outcome-transfer

No disagreement. Criteria are boundary-level (real `unitStatus`, `unfinishedUnits`, `batch-lane.ts sync` over fixtures), the interrupted-transfer negative case is written at charting, no named test files or counts, no external ops so empty `readiness.yaml` is correct.

### unit-inventory-reconcile

D1. Criterion 3 cannot pass under the decision as written: it asserts retired files "are never read by its structure recorder," but `check-review-edit.ts:115` reads every `*.md` under the lane target including `retired/g<n>/`. The design's Owned list names the lane script but never names the exclusion, so the leaf will discover the contradiction at proof time. Record the decision: `scan` excludes `retired/` (cheapest, one guard in owned code) or the move target leaves `output_dir`.

D2. Residual question above maps to the leaf: brief "What" says the handoff names the delta but no field names exist for retire ids or add spec paths; add it to "Open for the plan" so plan.synthesis does not guess the handoff contract between apply-change, init-manifest and `reconcile`.

Everything else holds: criterion 2 covers the consequential negatives (retained-spec link to a retired route outside the rewrite set, duplicate add id, unknown retire id, fit refusal, retire-only skips rewrite), the blocked-by ordering is declared in `state.yaml`, and criterion 4 keeps instruction changes inside the existing instruction checks.
