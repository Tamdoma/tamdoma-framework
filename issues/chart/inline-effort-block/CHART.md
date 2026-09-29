# Chart: inline effort block

## Destination
Running a pinned-effort skill never leaves a failure that blocks unrelated skill dispatch, and the effort guard still fails a confirmed mismatch.

## Forks taken
- [Inline effort cause](forks/inline-effort-cause.md): inline pinned skills run at session effort, measured; fix how they run, not evidence reading.
- [Fix mechanism](forks/fix-mechanism.md): non-fork skills drop `effort` and run at orchestrator effort; contracts-verify rejects `effort` without `context: fork`.
- [Stuck failures](forks/stuck-failures.md): the block ignores a failure whose skill has no `effort` pin, so stuck installs heal on update.

## Open forks
None.

## Fog
None.

## Off route
None yet.

Handed off 2026-09-29
