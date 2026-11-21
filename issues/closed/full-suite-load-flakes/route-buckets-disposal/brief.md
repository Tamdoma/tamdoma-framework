# Brief: route-buckets-disposal

## What

`.claude/skills/dev-build-emdash/test/route-buckets.test.ts` removes each copied fixture (which gets an installed `node_modules` from `write-profile.ts`'s `bun install --backend=copyfile`) [B R3] in an `afterEach` hook. The tests carry 60-300 s deadlines, but the hook runs under bun's 5 s hook default, so a slow removal under load fails the suite. This leaf moves the removal into each test's own `finally`, the shape kit-fixture-dispose used for emdash-kit, and removes the hook.

## Why

`route-buckets legacy fixture` failed a 2026-11-19 merge verify with `a beforeEach/afterEach hook timed out` (impeccable-html-captures log) and passed on retry. Each red costs a serial merge rerun of about 12 minutes.

## Done-criteria

1. A slow fixture removal no longer fails the route-buckets cases: with the route-buckets file run alone under `systemd-run --user --scope -p CPUQuota=<q>%` (15 unless the report records why another quota was needed to make base red), base reports `a beforeEach/afterEach hook timed out` and head reports no hook failure, judged per case from the junit report; other cases' deadlines under the throttle are not part of this criterion. `bun run test:emdash-routes` passes unthrottled at head; an unthrottled red in a case this leaf did not touch is reported by name and does not fail this criterion. Proof: the file's throttled runs at base and head and the unthrottled script run at head, through `akrogon run-check`; never an uncommitted edit. [B R1, B T2, B T3, C]
2. Every fixture copy a route-buckets case makes is removed when that case ends, whether it passes or fails by assertion; a case killed by its own timeout is excluded, as in kit-fixture-dispose. Proof: a run with `TMPDIR` set to a fresh empty directory, including one case that fails by assertion, followed by a listing of that directory showing no fixture copy left, through `akrogon run-check`, recorded in the report. [B R2, C route 1]
