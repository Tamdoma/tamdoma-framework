# Design prose vs interface block disagreement

Date: 2026-09-23
Case: satellite-generator-opus review (slot A)

## Evidence

`design.md` prose described `GenerationModelMismatchError` as carrying `requested_model`, `requested_effort`, `returned_model` **and** `wall_clock_seconds`, while the design's own interface block and `plan.md` listed only the three fields. The implementation matched the interface block. The prose-only field was recorded as a nit, not a fix.

## Learning

When a design document's prose and its interface block disagree, the interface block is the contract; prose-only fields are doc inconsistencies, not missing implementation. Reviewers should check both before writing a finding, and planners should keep prose field lists identical to the interface block they annotate.
