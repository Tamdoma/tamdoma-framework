# Slot B: disagreement-only rebuttal, emdash-speed

Read `issues/chart/emdash-speed/slots/forks-merged.md`, `forks-map-A.md`, and your `forks-map-B.md`. Write only disagreements, each with path:line evidence and an exact fix, as R1, R2... Write "agree" if none.

Also answer:
1. Line 10: A's adapter `/_image` src against your wrapper wiring. Conversion never edits section components today (no image handling in `dev-build-emdash/scripts/write-profile.ts` or `convert-fit.ts`). How would conversion identify and rewrite arbitrary section components safely, and what breaks? Which removes the problem class for every future site with the fewest moving parts?
2. G1 refill: what is the smallest correct fix for redirect writes, given the 30 s per-isolate rule cache? Options seen: kit wrapper purges the source path tag after a 2xx redirect write, a broad redirect tag on every CMS page, or a documented bound.
3. G3 and G5: kit-sized fixes, or recorded limits with a shorter lifetime on affected routes?
4. Which of L1 and L2 can transfer as local leaves now, and which proofs hold them?

Write to `issues/chart/emdash-speed/slots/forks-rebuttal-B.md`. No repo edits, no `.env*`, skip `.spec/orchestrator`.
