# Chart: framework merge flow

## Destination
framework:verify gives the same verdict in a fresh checkout and in a leaf worktree, no test writes the checkout, a timing flake does not fail the gate, and a red costs less time.

Route: undecided

## Forks taken

## Open forks
- [sandbox](forks/sandbox.md): how tests are kept out of the checkout, and where the sensor for it lives
- [flake](forks/flake.md): how the playback probe stops failing under load
- [gate-speed](forks/gate-speed.md): parallel selftest, changed-test selector, both, or measure first
- [split](forks/split.md): one small verification leaf first, or repairs inside the blocked leaves

## Fog
- Full list of tests that write the checkout (C sweep stopped at 190/234 files).

## Off route
- Hold, held.yaml, base-run, check-issue repair rules: akrogon red-base-wait chart.
- Retries, quarantine without cause, seeding .spec into fresh checkouts, weakening the root-state guard (A,B,C): each hides a defect.
