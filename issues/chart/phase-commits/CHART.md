# Chart: blueprint runs commit each finished step at once, under its real name

## Destination
Every finished worker (batch, repair, phase) commits its own declared output files synchronously on the current branch, with a real step name and manifest position and no co-author. The queue, auto-branching and auto-merging are gone.

## Forks taken
- [How blueprint runs commit](forks/commit-design.md): Round 2: 2a synchronous code commit at each finish on the current branch, 3a only the step's declared outputs, 4a after every finished worker.

## Open forks
None.

## Fog
None.

## Off route
- Framework development commits. akrogon implement and merge own them.
- Remote push. Commits stay local.

Handed off 2026-09-28
