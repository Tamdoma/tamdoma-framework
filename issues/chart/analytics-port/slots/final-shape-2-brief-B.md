# Final-shape check 2, analytics-port, slot B (round: corrections after final-shape-B.md and final-shape-C.md)

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Corrected shape (CHANGED lines only)

- CHANGED live-clause 1a: byte identity of the new scripts with R1 is a criterion of leaf `analytics-apply-port` only (that is what ties the reference publish to the shipped code under reading R2). Leaf `analytics-live-readback` runs on its own branch from current main (whether or not `apply-proves-its-run` landed): (1) one read-only command named in its brief, built on `createGoogleClient` and `resolveTargets`, writes Tag Manager `versions:live` and the GA4 key-event names for GTM-WM22RG2N into a recording file with no token or secret; (2) main's `contentDiff` on that recording against Buffalo's saved `gtm-container-import.json` (named by path) is empty and every conversion is already a key event, else the seat stops for the operator before any apply; (3) `apply-gtm-api.ts --deliverable-dir <copy of Buffalo's saved dir>` gives `run: readback-only`, `matched: true`; (4) the recording is committed as a fixture and a test of the content check replays it (real Tag Manager storage, no difference). akrogon refuses an empty leaf branch (`src/phase.ts` `requireNonEmpty`), so (4) is the leaf's product. "Zero writes" wording dropped; (2) is what keeps `ensureKeyEvents` and `build` from writing.
- CHANGED apply-proof-gaps 1a: `DESIRED_STATE_MISMATCH` is deleted from `apply/execute-run.md` (Step 3a and its table and checklist rows), not moved (B D1: `declined-import.md` Step 4 rewrites the desired state from the branch ID; `resolveTargets` halts `STREAM_NOT_FOUND` on a wrong ID), together with `run-execute-branch-live.ts` and its recordings. Stale-text list adds the hand-set config-tag comment lines in `dev-build-astro/subroutines/analytics/gtm.md` (B D5).

## Task

One focused check of the CHANGED lines only: a lock broken (seed-795 `## Taken`, signposts 3a, 5a, 6a), evidence contradicted, or a criterion a leaf cannot pass. Return only defects with fact, evidence and consequence, or "none". Under 20 lines.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-port/slots/final-shape-2-B.md, then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-port/slots/final-shape-2-B.md"
