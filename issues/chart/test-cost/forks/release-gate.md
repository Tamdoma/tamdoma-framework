<!-- Folded from /home/ivan/Work/infra/akrogon/issues/chart/framework-test-scope/forks/release-gate.md on 2026-10-13 (operator 2a). -->
# Release gate

## Question
Q1. If the full suite leaves the leaf, which framework job runs it on the exact main revision before release publishes, and who owns a red result?

### Carries
- F7: release-branch.yml publishes main untested.
- Map: remove the per-leaf full run only after selection and this gate both work.

## Findings

## Taken
2026-10-13, operator, verbatim: "1a | 2a |"
2a: kept for later, not on this route. It applies only if the full suite leaves merge, which 1a does not do.
