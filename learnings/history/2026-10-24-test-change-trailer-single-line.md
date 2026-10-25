# Test-Change trailers must be one line each

Date: 2026-10-24

## Case

Leaf rubric-scrim-pass: A wrapped the `Test-Change:` trailer for
`check-unit-outcome-proof.test.ts` across continuation lines in the fix
commit `106ac8ce`. `akrogon phase ... check.review` then reported the file
as uncited, because `%(trailers:key=Test-Change,valueonly,unfold)` emitted
nothing — a trailer block containing non-`Key:` continuation lines is not
parsed as trailers at all. A second guard (`requireFrozenCitations`) then
also required citations for newly *added* fixture paths, not only
modified/deleted ones.

## Evidence

`git log --format='%(trailers:key=Test-Change,valueonly,unfold)'` on
`106ac8ce` printed nothing; the same format on the trailer-only fix commit
`aba922bfc` printed all 22 one-line citations. Guards: akrogon
`src/phase.ts` `requireTestChangeCitations` (changed M/D/T test paths) and
`requireFrozenCitations` (added test paths, citation must sit in the last
commit touching the path or a later commit).

## Learning

A `Test-Change:` trailer is valid only as a single line in the commit's
final trailer block; wrapping its reason onto the next line silently
disappears the citation and blocks the phase move. Citations cover every
touched test-matched path including added files, and when a commit's tree
is identical to a verified head the receipt still stands (verify on
`106ac8ce` covered `aba922bfc`).
