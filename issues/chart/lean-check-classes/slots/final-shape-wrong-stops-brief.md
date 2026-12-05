# Final-shape check: wrong-stops round 2 (slots B, C and D)

The operator answered round 2: "1a - Keep in mind, eventually, we will work on charting out the parallel workspace situation where another agent can open a blueprint at the same time, and then the active workspaces will be an array instead of a single value like it is right now. So, just take that into account. | 2b | 3b"

Read: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-check-classes/forks/wrong-stops.md (`## Taken`) and forks/classes.md (`## Taken`).

## Proposed final shape (correction marked [NEW])

[NEW] One constraint for every leaf of this chart, recorded with wrong-stops 1a: the parallel-workspace chart is not started and nothing is built for it here (no array, no migration, user rule: no abstraction for future requirements). This chart adds no new reader of the single active workspace: any check it keeps or changes that needs the active workspace reads it through the one existing resolver it uses today, so the later chart changes one place. The leaves list each kept check that reads the active workspace (for example `spec-path-cross-workspace` and `spec-path-no-active-workspace`, `worker-write-scope`) in their reports, as input for that chart. CHART.md Fog gains one line naming the future chart.

## Task

One focused check, disagreement only: does the [NEW] line conflict with a taken answer, a lock, or the user rules; does any taken decision in classes or wrong-stops hard-code a single active workspace in a way the future array would have to undo (name the path); is anything in the line unbuildable or unprovable. Say "none" if you accept it.

## Limits

Read-only except your return file. No paid model calls.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-check-classes/slots/final-shape-wrong-stops-<your slot letter>.md`, under 400 words. Then run: `hc send t4vv "done <your slot letter>: <return path>"`
