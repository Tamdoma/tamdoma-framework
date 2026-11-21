# Brief: local-recording-tie-rerecord

## What

Re-record the committed client-voice-spine local recording (`.claude/hooks/tests/fixtures/client-voice-spine/local/recording/`) with one real `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --case local` run on a head that holds area-facts-tied-to-topic (merged 2026-11-19, 9197799f2), under the leaf's operator-approved grant, so its S5 write and S6 review stages replay output made under the area-facts tie rule. It consumes that leaf's writer-brief § 5 paragraph and website review lane steps 8 and 12 as the model-facing inputs it records.

## Why

The S5 writer and S6 review stages are the only committed writer and review recordings whose specs carry `inputs.area_facts`, and their output keeps the standalone line the new rule forbids (`review/after/location-pages/summit.md:56`). Standing design re-records a model stage whose instructions changed; signpost 4a puts that paid run in its own leaf so a refused launch parks only this leaf.

## Done-criteria

1. The local recording holds one capture made at a source revision that contains area-facts-tied-to-topic, its `meta.json` recording the capture command, source revision, date and each session's cost, with the covering grant named in the implementation report; no recorded file is hand-patched. (C)
2. Every existing replay that reads `local/recording/` passes on the new recording in the destination's verify, with any expectation the new recording makes false deleted with its reason (standing design). (B,C)
3. Model choice: the reviewing seat reads the re-recorded S4 unit specs (`inputs.area_facts`), S5 pages, S6 `review/after` pages and S6 review log, and records in its review, for each used area row whether it bears on the page's main topic and why, and for each left-out row whether it is named (by id, or place and `source_path` for a folder row) under Open in the page's Handoff Notes. The S6 planted area sentence counts as a used row: the seat records whether review tied or removed it. No count, keyword or text match stands in. (B L10, C)

4. The local recording's write-review-copy session ran at the live write-review-copy pin, and review-pin-test's criterion-3 walk, which covers `local/recording` with no exemption, passes on the new recording (operator decision relayed by watch t1xw into door t1xr, 2026-11-20 (issues/chart/review-copy-cost/INTAKE.md `## Source: operator relay t1xw 2026-11-20 (pin revert, B2)`)). Proof: `.claude/hooks/tests/write-review-copy-pin.test.ts` at head.