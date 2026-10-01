# Legacy shim arguments and the paused legacy merge

## Question
Q1: How does the forward shim translate the legacy `"$pre_merge_sha" "$upstream_sha"` call, per legacy generation, and what happens to the paused legacy merge?

### Carries
- forks/first-adoption.md answer reshapes this fork (taken after it).
- (A,B) Mapping the upstream SHA to the ref is sound for release-merging callers only (slots/map-rebuttal-B.md R1).
- Do not make the core runner accept arbitrary second positionals (B).

## Findings
See slots/map-merged.md F2.

## Taken
Operator 2026-10-01: "o1". Not fixed. Every failure is on the one-time legacy-to-snapshot crossover, and all known legacy consumers belong to the operator. #107 closes as not planned. Its manual workaround stays the documented crossover. The lasting test gap goes to learnings/LESSONS.md.
