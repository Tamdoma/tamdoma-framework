# Legacy shim arguments and the paused legacy merge

## Question
Q1: How does the forward shim translate the legacy `"$pre_merge_sha" "$upstream_sha"` call, per legacy generation, and what happens to the paused legacy merge?

### Carries
- forks/first-adoption.md answer reshapes this fork (taken after it).
- (A,B) Mapping the upstream SHA to the ref is sound for release-merging callers only (slots/map-rebuttal-B.md R1).
- Do not make the core runner accept arbitrary second positionals (B).

## Findings
See slots/map-merged.md F2.
