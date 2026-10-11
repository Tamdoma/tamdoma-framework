# Silent pass notes, slot A, 2026-10-11

## Q1
- Pick: a missing dependency fails the check, naming what is missing. The host that runs merge has Chrome, so a pass there was real, and a host without it should go red, not green. Fix every merge-gating site the peers count, in one leaf. Reason: a check that cannot fail is a wrong sensor, and failing loud is the only result that cannot be misread. Cost: hosts without Chrome cannot run full verify, which is true today anyway.
- Rejected: a "skipped" status that verify counts. Adds a third result every runner must handle. Rejected: leave it. It hides a broken browser install as green.
- Evidence: better-than-training · test-audit-satellite-network/test/run-fixtures.ts:3044-3046, 2026-10-11.
- Pitfalls: some checks may run on hosts without a display on purpose. Removed by naming each such check in the leaf and asking before it changes.
