# Chart: framework merge flow

## Destination
framework:verify gives the same verdict in a fresh checkout and in a leaf worktree, no test writes the checkout, a timing flake does not fail the gate, and a red costs less time.

Route: lifecycle (debate no)

## Forks taken
- [sandbox](forks/sandbox.md): delete resetTestSpecRoot for a restore (1a), tracked-change sensor as its own leaf after check-scratch (2a), d78282a71 on main (3a)
- [flake](forks/flake.md): bounded waits plus reason field in playback-probe.mjs and motion-probe.mjs, test keeps expecting false (1a 2a 3b)
- [gate-speed](forks/gate-speed.md): parallel selftest kept only if measured faster, playback test to core with a one-test browser failure, core speed charted now (1a 2a 3b)
- [silent-pass](forks/silent-pass.md): missing prerequisite fails the test in 5 sites, Cloudflare smoke leaves merge coverage, prepare-in-charting note to akrogon
- [core-speed](forks/core-speed.md): two `.rejects` assertions to try/catch as its own leaf, motion-probe out of rest-a after the flake leaf, no deploy-core split (1a 2a 3a)
- [split](forks/split.md): L1-L8 under one issue with real dependencies only, plus cheap checks in the leaf check, done on main as an operator step (1a 2a)

## Open forks
none

## Fog
none. Writes through scratch-repo.ts:20's .claude symlink edit tracked files, so the sandbox 2a sensor catches them.

## Off route
- Hold, held.yaml, base-run, check-issue repair rules: akrogon red-base-wait chart.
- Retries, quarantine without cause, seeding .spec into fresh checkouts, weakening the root-state guard (A,B,C): each hides a defect.

Handed off 2026-10-11
