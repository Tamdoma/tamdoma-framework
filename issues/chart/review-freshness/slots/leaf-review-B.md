# Slot B leaf review

F1. **Criterion 4 needs explicit ownership of the replay fixture harness.** Evidence, inspected 2026-10-21: `.claude/hooks/tests/check-satellite-live-replay.test.ts`, `applyFixture`, accepts one mutation. `json-set` changes one document without updating the receipt hash; `review-envelope` only duplicates an entry and refreshes that hash. Neither constructs a failed envelope entry plus a consistently failed site review. `.claude/workflow/scripts/check-satellite-live-replay.ts`, `checkGates`, rejects an edited envelope with an unchanged `repairs_sha256` as `shape-invalid` before `checkReview`. The draft design owns `checkReview` and the new fixture, but does not explicitly own this necessary harness extension.

Exact fix: add `.claude/hooks/tests/check-satellite-live-replay.test.ts` `applyFixture` to Leaf architecture ownership, limited to one `review-failed` mutation case. That case should mark the selected site's review and envelope entry failed, provide valid failure evidence, preserve their existing matching artifact hashes, and recompute `receipt.gates[2].repairs_sha256`. Point the new `review-failed.json` fixture at that case. Keep criterion 4 and its command unchanged.

All other draft points: none. The recorded Q3 decision is binding for this implementation review.
