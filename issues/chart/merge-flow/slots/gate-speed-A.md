# Gate speed notes, slot A, 2026-10-11

## Q1
- Pick: first delete the duplicate leaf checks. issues/config.yaml:8-13 runs hooks:parity and contracts:verify three times each per check pass (parity, contracts, test, test_changed). Keep one of each, then point test_changed at `bun run test:changed` (the selector that already exists, run-test-changed.ts:1-9, refuses unowned scripts). Then --parallel selftest after check-scratch. Reason: deleting duplicates is free and safe, the selector exists and already refuses silent drops. Cost: config edit plus proving the selector picks the right scripts for a planted change.
- Rejected: measure first as its own step. The duplication needs no measurement.
- Evidence: better-than-training · issues/config.yaml:8-15, run-test-changed.ts:1-9, package.json:11, 2026-10-11.
- Pitfalls: the selector can miss a shared-library consumer. Removed by a done-criterion with a planted change in a shared lib that must select its consumers. Parallel selftest can collide on fixed temp names. Removed by landing after check-scratch.

## Q2
- Pick: move playback-probe.test.ts to core, next to test:variant-review. It is the only browser launch in the fast lane every leaf check runs. Merge still runs it. Cost: a leaf check no longer runs it, so a leaf that breaks it learns at merge.
