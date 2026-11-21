# Settled: driver-fix leaf scope

## Question

What does the driver-fix leaf change and prove?

## Findings

- driver-survey.md: only capture-local.ts writes into its committed recording during a run.
- 6b3455b5a moved the wipe after the run so a failed run keeps the checkout's recordings; that property is kept.

## Taken

A's pick under the operator's relayed delegation: one leaf on capture-local.ts. Of the operator's two example shapes, staging in the case dir is taken and wipe before S1 is rejected, because a killed run runs no catch and cannot restore the old recording (A,B; slots/leaf-review-B.md D1), with free fake-run tests for fresh success (keeps `snapshots/` and `review/`, red on base), fresh failure (checkout recording unchanged) and resume. Rejected: changing other drivers (survey shows no wipe-after-write there); a shared writer in capture-shared.ts (wider than the defect).
