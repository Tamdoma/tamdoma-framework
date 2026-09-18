# Chart: batch-dispatch-lane

## Destination
A generated batch handoff dispatches through the Skill lane, supplies every read path its workers need, writes a log the lane accepts, and leaves no pending-read entry that cannot clear.

## Forks taken
- [log-naming](forks/log-naming.md): generator builds, normalizes and validates the log basename, refuses to emit otherwise
- [read-inputs](forks/read-inputs.md): all three batch families; prep records read paths, generator validates before dispatch
- [startup-permissions](forks/startup-permissions.md): direct invocation stays, Bash added to the three worker skills, verified on the harness
- [pending-log-clear](forks/pending-log-clear.md): batch logs carry frontmatter; observed-read hash so a pre-registration read counts

## Fog


## Off route
- Harness repeat-Read suppression: measured and reproduced 2026-09-18, handled inside forks/pending-log-clear.md by the observed-read hash.
- Seed 29: the fields it names do not exist on main; reporter to re-test after updating.
- Seed 25 case 1 (pending entry for a never-written log): already cleared at HEAD by skill-completion.ts:67-80 and hook-state-tracking.ts:471-514.
- Concurrency, slot pool, SubagentStop ownership, global log-format migration.
- Bash classification and report paths belong to chart output-path-guards.

Slot exchange: slots/map-A.md, slots/map-B.md, slots/map-merged.md, slots/map-rebuttal-B.md.

Handed off 2026-09-18
