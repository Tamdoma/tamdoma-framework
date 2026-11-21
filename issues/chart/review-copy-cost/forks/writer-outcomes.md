# Review edits and writer outcome records

## Question

Q1. A review edit changes a page's hash, so after a rewind into content-writing the writer's outcome reads pending and the writer redoes reviewed pages (observation 1, 22 units in the consumer run). Does the review supersede the writer's record for pages it edited, or is this off route?

## Findings

Merged notes: slots/map-merged.md Q4; rebuttals B R3, C.

- Research: better-than-training · unit-outcomes.ts:234-245 (per-path sha256), :649-660 revisionsMatch, :749-756 unitStatus; records never deleted, only superseded (:1-5); skill-completion.ts:278-284 calls evaluateAttempt only for unit dispatches; parallel.md:114 documents the stale record as expected, read 2026-11-19 (Explore, B, C).
- Probe PR1 (Explore, 2026-11-19): no standard step after the review runs a whole-manifest writer sync or `advance-phase --manifest` (local-business-website.md:61-82; parallel.md:83,98,197-202); only a rewind into content-writing, or a whole-manifest sync parallel.md:114 warns against, reaches the refusal.
- B: with PR1 showing rewind only, off route with one parallel.md line. C: supersede at passing review completion in skill-completion.ts, not in check-review-edit `check` (read-only, :8, rerun on fixtures client-voice-spine.test.ts:1839, website-rewrite.test.ts:407). B accepts that location.
- C pitfall: website-rewrite.test.ts c2 (:243-263) expects batch-lane create to re-emit review-edited units on the recorded tree; verification-gates.ts:81-106 reads artifact_revision.

## Taken

A's pick under full autopilot (signposts: A), 2026-11-19, not operator words:

- a: check-review-edit.ts `record` also stores each website page's pre-review sha256 in the before file; when a website write-review-copy run completes and passes in skill-completion.ts, a unit-outcomes write supersedes the record of each complete writer unit whose stored revision equals that pre-review hash, with the reviewed hash and the review log as its source. Any other edit or spec drift still voids. c2's re-emit expectation is false after this change and is replaced by the leaf's own red-first test; the leaf checks verification-gates.ts reads a superseded record. Deterministic, no paid run. Reason: the seed's expected outcome ("its edits do not leave writer units pending"); a rewind is a supported move (rewind-phase.ts) and the consumer paid 22 writer units for it; the fix sits where the stale state is created. Signpost: 3a.
- Rejected: off route with a parallel.md line (keeps the paid redo); relaxing revisionsMatch (shared by four batch lanes); writing records from `check` (read-only contract, fixture replays).
- Standing dissent: B (off route once PR1 shows rewind only).

Correction 2026-11-19 (A's, after the final-shape check slots/final-check-B.md, final-check-C.md):

- skill-completion.ts reads the review's `<log_path stem>.before.json` (SKILL.md Step 3), not the capture harness's `.temp/` before files (C 3).
- c2 (website-rewrite.test.ts:243-263) stays unchanged in this leaf: it replays a frozen recording whose outcomes were never superseded, so it stays true until repeats-move-to-verify re-records the chain and updates it (C 2). This leaf proves the supersede with its own red-first boundary test.
- This leaf owns parallel.md:114's sentence that the writer outcome record is stale after a review, and rewrites it to the new rule (B C3).
- capture-website.ts:877 edits sports-injury.md after the writer sync, so that page's pre-review hash will not match and stays non-current on a recording; the leaf states this (C 3).

Correction 2026-11-19 (A's, after the leaf review, slots/leaf-review-{B,C}.md): verification-gates.ts:81-106 reading the superseding record is a done-criterion, not open for the plan (C).

Correction 2026-11-19 (operator's words, relayed by the watch session w-framework t1xw and pasted into the door t1xr): "operator picks option (3) from implementation/report.md: accept the in-window race. Narrow criterion 2 to edits made before the review records or after it completes; F1 becomes a documented limitation."

- Effect: criterion 2's "page edited outside a review" covers an edit made before the review's `record` step or after the review completes. A page saved by something else between the review's `record` and its completion is credited to the review; this is a documented limitation (check.review F1, implementation/report.md "2026-11-19 check.fix (A): F1 blocked on a locked decision", choice 3). No new attribution source, no change to write-review-copy instructions, `check` stays read-only.
