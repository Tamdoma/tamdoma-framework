# Tests that pin exact output

## Question

Q1. How do tests of changed checks change?

## Findings

- Each leaf changes only the tests of the checks it changes, to assert function: code, field, kind. (A,B,C)
- Exact strings stay where exact data propagation is the contract, e.g. `run-fixtures.ts` blend-mode reason surviving `evaluateTextStyleEvidence`, and the corrupted primary-family test in `satellite-review-spine.test.ts`. (B rebuttal; C agrees those are function)
- LESSONS 2026-09-30 and 2026-10-01: no exact prose assertions outside commands and fixed references.

## Taken

A's pick under autopilot, 2026-10-24: each leaf re-pins only its own checks' tests to function, keeps exact literals where exact propagation is the contract, and keeps every failing case for real breakage (measured below AA, corrupt evidence, wrong primary family). Rejected: a general test sweep (scope). No standing dissent.
