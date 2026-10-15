# Chart: emdash-launch

## Destination
A first EmDash launch on a converted site builds with its site URL, creates its own repo connection, build trigger and D1 database in the recorded location, proves setup before content liveness, imports content, and after a failed bring-up recovers without leaving setup exposed or Access stuck open.

Route: pending handoff review

## Forks taken
None.

## Open forks
- [Recovery](forks/recovery.md): After a failed bring-up, does launch record the upload only after it succeeds, or restore the locked D6 sequence of placeholder redeploy, gate close and rerun?
- [Database location](forks/database-location.md): Is the D1 location a required or optional project field, passed as `--location` on both create paths?

## Fog
- #234 also reported `require is not defined`. No slot reproduced it, so whether passing SITE alone removes it is unknown (B).

## Off route
- Moving an existing D1 database to another location stays out (B).
- #232 live-site adoption has its own chart, [emdash-live-adoption](../emdash-live-adoption/CHART.md) (operator 1a).

## Pending steps
None.
