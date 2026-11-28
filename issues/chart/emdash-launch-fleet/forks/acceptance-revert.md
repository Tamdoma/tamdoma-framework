# Acceptance compare and revert (#909)

## Question

Acceptance matches raw strings against escaped HTML and a failed step skips its revert. What fixes both?

Research: better-than-training · `dev-build-emdash/scripts/content-update.ts` `proveServedPage` `html.includes`; eight callers incl. `run-acceptance.ts`, `verify-first-boot.ts` check 4, `spine.ts`; `run-acceptance.ts` `mark` throws before reverts, and `publishRevision`/`putEntry`/`getEntry`/image-block throws sit between write and revert (C rebuttal S5); `test/first-boot.test.ts` expects the run to stop at the first failure.

- 4a (recommended) `proveServedPage` decodes HTML entities in one pass (named `&amp; &lt; &gt; &quot; &apos;`, numeric) before `present`/`absent`; run-acceptance keeps `mark` fail-fast, each successful write registers its undo, a `finally` runs pending undos newest-first, a failing undo is reported beside the original failure.
- 4b Match only the ASCII marker `ACC-<stamp>` and make `mark` record and throw once at the end (A,B map): leaves four other callers on the escaping bug and misses throws between write and revert.

Pitfalls avoided: live edits, temp pages and media left after a thrown step; `&amp;lt;` double-decoding (single pass); a revert error hiding the cause.

Reply `4a`.

Challenge check: B accepted (final-check-B.md 1).

## Findings

map-merged.md S5; map-rebuttal-C.md S5; final-check-B.md 1, final-check-C.md 1.

## Taken

A's pick under full autopilot, not operator words: 4a. Reason: signpost 1a (fix once at the layer that owns the compare) and C's evidence. Standing dissent: none.
