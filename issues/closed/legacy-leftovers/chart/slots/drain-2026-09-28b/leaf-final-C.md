# Leaf final C, drain 2026-09-28b

Accept.

Step-commits held disagreement: stated fairly. Every batch handoff shares `opts.outdirRel` as `deliverable_dir` (`_shared/scripts/batch-lane.ts:194`), so my directory rule would sweep sibling batches. One note for the implementer, not a change: each batch already carries its assigned unit paths in `work.items` (`batch-lane.ts:128,195`), so the per-dispatch file list can be read from there rather than a new `outputs` field.
