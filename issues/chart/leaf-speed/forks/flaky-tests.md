# Flaky tests

## Question
Since Oct 10, 16 test runs failed at random (timeout or a retry that passed unchanged), 13 of them after `hooks:selftest` got `--timeout=30000`. Should a framework leaf fix the named tests now, or leave them?

### Carries
- Shared fix-order 1a: cut merge-time failures that are not the leaf's fault.
- Moved from Fog 2026-10-12 after C's recount.

## Findings
Research: better-than-training, C recount (`slots/final-check-C.md`) of `issues/merge-attempts.jsonl`, `issues/red-records.jsonl`, closed leaf `check-*.log`, `issues/log.jsonl`, 2026-10-12.
- (C) 16 strict red runs since 2026-10-10 12:00Z, 1 merge ejection. By unit: playback-probe pause/CDP timeout 5, capture/driver/session-trace and checkout-guard retry-pass 5, deploy-core pinned Wrangler bundles 5 s timeout 3 (pre-fix bases), schema-spine astro-build 30 s timeout 1, batch-size-fit child 5 s default 1, mpa-navigation browser launch 1. 0 SIGTERM stalls. `a9253998a` (30 s timeout) reached main 2026-10-10 18:20Z.

## Taken
Operator 2026-10-12: `4a |`

One framework leaf fixes the named randomly failing units by cause. Binding: a raised time limit counts only when measured runtime shows the old limit was too short for the work. Otherwise the cause is fixed (ordering, waits, shared resources). Reason: 16 wasted red runs in about 2 days, 13 after the 30 s floor. Foreclosed: 4b leave them. B's check of this answer runs inside the leaf draft review.
