<!-- Folded from /home/ivan/Work/infra/akrogon/issues/chart/framework-test-scope/forks/leaf-gate.md on 2026-10-13 (operator 2a). -->
# Leaf gate

## Question
Q1. What must pass before a framework leaf merges: the full suite every time (today), only affected tests plus cheap whole-repo checks with the full suite on main before release, or a merge queue that runs the full suite on batches before main changes?

### Carries
- Map recommendation (A,B): affected per leaf, full suite on main before release.

## Findings

## Taken
2026-10-13, operator, verbatim: "1a | 2a |"
Answered by always-floor 1a: the leaf keeps its changed-tests check with honest selection, merge keeps one full framework:verify. Foreclosed: affected tests only with full suite on main before release; merge queue on batches.
