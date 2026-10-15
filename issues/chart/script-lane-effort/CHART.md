# Chart: script-lane-effort

## Destination
Shipped skills without an effort pin, which by the inline-effort-block lock run at orchestrator effort, dispatch through the Skill tool without effort-pin-missing.

Route: direct

## Forks taken
- [Guard predicate](forks/guard-predicate.md): the guard requires a pin only on `context: fork` skills, and the pin reader returns a pin only for fork skills (operator "1a | 2a |").

## Open forks
None.

## Fog
None.

## Off route
None.

## Pending steps
None.

## Direct attempt
- branch: fork-only-effort-pin
- worktree: /home/ivan/.akrogon/worktrees/framework/fork-only-effort-pin
- base: 53a93507b89424e4944dbd2e598c2748d3634c34
- head: 3bbc65b06
- rounds used / fix_rounds: 1 / 8
- push attempts: 1 / 2
- done: criteria 1 to 5 proven (direct/report.md), B ready on 2be7b5245, repair round 1 for the verify 1 red
- not done: none
- landed: 3bbc65b06aa272572764b9ec1e0600712948c788 on main (push 1 of 2), sources #192 and #256 closed, broadcast delivered to both targets, worktree and branch removed
- trigger: verify 1 red, 3 slot-dispatch fixture cases (direct/report.md Landing); verify 2 green on 3bbc65b06
- review files: slots/review-B-1.md (ready), slots/review-B-2.md (fix: F1 verify pending), slots/review-B-3.md (ready)

Closed 2026-10-15
