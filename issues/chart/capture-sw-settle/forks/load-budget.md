# Does load starve the capture budgets

## Question

Q1. Does the `CPUQuota=15%` probe of the real lane show a 30 s `page.goto`, settle bound or `beforeEach` timeout in the capture tests, and if so which budget gets a measured floor?

### Carries

- Locks: [signposts](signposts.md) `## Taken` 2a, 3a, 7a.

## Findings

- Lane probe 2026-11-29 (`direct/check-a1-lane-q15-1795971233738-3391569.log`, err log `direct/capture-a1-lane-q15-*-err.log`): 636 pass, 5 fail, 971 s. Both "settles every handler" tests passed. No 30 s capture timeout appeared.
- Fails: "capture enforces its settle bound while a page task blocks the order proof" (clock line, 3203 > 1800; taken in [clock-proofs](clock-proofs.md)); "prep review files leave the consumer build output unchanged" (`tsc && astro build` killed at the 30 s lane limit; field flip 2026-11-23); "join prep hands the live candidate dist to the check and discards it after failure" (30.6 s); "form delivery gate > bring_up runs the real check over the local dist through the seam" (30.6 s); "kit site builds through buildEmdashProject's real spawn and fails without the SITE injection" (300 s, `emdash-build-site.test.ts`).

## Charting proofs

- Budget: n=1 run of `bun run test:cf-workers-deploy` under `systemd-run --user --scope -p CPUQuota=15%` via `akrogon run-check --holder <chart>/direct --name a1-lane-q15`. Reason: signpost 3a, the door reproduces under load before the leaf opens.
- Earlier, all green: `-t` on the two tests under 15% (`check-a1-quota15-1-*.log`); the capture group 3x under 15% (`check-a1-capture-group-q15-*.log`); six concurrent capture runs under 200% (`check-a1-par6-q200-*.log`, `par6/`). B: 40 runs under 64 busy loops; whole file 7x under 96 busy loops, no late rejection.

## Taken

A's pick under full autopilot, 2026-11-29: no budget or lane change in this chart. Reason: the probe showed no capture budget starving; the service worker test passed under the quota, so per signpost 3a its leaf states that the link to the field failure is unproven. The four non-capture timeouts are outside the capture family (signpost 1a) and are recorded only in CHART.md.
