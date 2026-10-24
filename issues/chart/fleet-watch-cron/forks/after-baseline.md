# After the baseline did not reproduce #300

## Question

Q1. The as-shipped kit fired its cron and delivered the test alert with the named exports #300 blames. What does this chart do now: wait on the reporter's failing-deploy settings with no leaf, close #300 as not reproduced, or hand off the reporter's default-only `worker.ts` change anyway?

### Carries

- [cause-and-proof](cause-and-proof.md) Taken Q1 (A pick, autopilot): if baseline fires, #300 is recorded as not reproduced and the reporter is asked for the failing deploy's compatibility date, wrangler version and cron event history before any leaf.
- Baseline run 2026-10-20 recorded in [cause-and-proof](cause-and-proof.md) `### Baseline reproduction run`.
- Autopilot: approvals and outward posts (GitHub comments, closes) are not A's to approve; A answers fork rounds by the operator's values (simplicity, removing over adding, speed, price).

## Findings

Merged notes [slots/after-baseline-merged.md](../slots/after-baseline-merged.md), B notes [after-baseline-B.md](../slots/after-baseline-B.md), B rebuttal [after-baseline-rebuttal-B.md](../slots/after-baseline-rebuttal-B.md): no disagreement.

- better-than-training, live run 2026-10-20 (record in [cause-and-proof](cause-and-proof.md)): as-shipped Worker sent the queued alert at 06:10:31Z; `workersInvocationsAdaptive` shows one successful invocation at exactly 06:10:00Z and 06:20:00Z, cron-aligned, with `workers_dev: false`, no route and no manual call (A,B).
- `WatchEnv` is a type export erased at bundle; the runtime named exports are `buildSend` and `runWatch` (B).
- `workersInvocationsScheduled` returned an empty list (no error) at 06:12Z and 06:22Z; scheduled provenance is inferred from cron-aligned minutes on an unreachable Worker, not read from that dataset (A). Limit recorded.

## Taken

A's pick under autopilot, 2026-10-20 (not operator words): 1a, wait on the reporter's failing-deploy settings with no leaf; #300 stays open (A,B). Reason: two live runs fire cron with the blamed exports, so a code change has no proven cause, and a redeploy plus propagation delay explains the reporter's recovery. Rejected: close #300 as not reproduced (discards a possibly environment-specific failure; not a delivery or duplicate); hand off the default-only entry anyway (adds a module with no proven benefit). Standing dissent: none.

Operator step (outward post, operator-only): ask the reporter on #300 for the failing deploy's compatibility date and flags, wrangler version, deployment/version id, cron config and event history in UTC, and whether both entry shapes were compared after the propagation window. Draft in CHART.md `## Pending steps`.
