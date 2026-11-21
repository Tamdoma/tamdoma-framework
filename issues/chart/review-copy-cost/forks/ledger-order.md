# agent-ledger fact order

## Question

Q1. The #729 change set sorts `factNames` in agent-ledger.test.ts; is that a leaf here, handed to test-run-fixes, or recorded only?

## Findings

Merged notes: slots/map-merged.md Q8; rebuttals B (hand to test-run-fixes), C (own leaf).

- Research: better-than-training · agent-ledger.test.ts:100-102 unsorted readdir, :210-211 compares two entries in order; failure recorded in issues/open/fable-design-pins/fable-design-pins/readiness.yaml:22 (tmpfs), read 2026-11-19.

## Taken

A's pick under full autopilot (signposts: A), 2026-11-19, not operator words:

- a: its own one-line deterministic leaf here. Reason: it is part of #729's handed change set, a real recorded failure, and moving it to test-run-fixes would split #729's ownership across charts. Signpost: 5a.
- Rejected: hand to test-run-fixes (B); recorded only (A's first draft).
