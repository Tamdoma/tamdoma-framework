<!-- Folded from /home/ivan/Work/infra/akrogon/issues/chart/framework-test-scope/forks/test-selection.md on 2026-10-13 (operator 2a). -->
# Test selection

## Question
Q1. Who decides which tests a change affects: a framework-owned selection command over changed files (templates, fixtures, config and lockfile included), agents per diff, or a build-graph tool?

### Carries
- F6: the "unrelated" template change is tested directly; folder ownership is too coarse.

## Findings

## Taken
2026-10-13, operator, verbatim: "1a | 2a |"
Answered by always-floor 1a and the leaf-speed breadth lock: the framework-owned selection command (run-test-changed.ts with the read resolver and reference check) decides. Foreclosed: agents per diff, a build-graph tool.
