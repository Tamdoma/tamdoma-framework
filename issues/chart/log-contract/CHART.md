# Chart: log-contract

## Destination
Every batch worker and subroutine writes a log the log-route gate accepts, and checkpoint deliverable lists are read reliably, with a blocked verification shown as a failure rather than a warning.

## Handoff tree

Destination repo: framework. Leaves are written prerequisites first, state.yaml last.

- Issue `log-contract` (sources #130, #136, #142, and #182 added at the 2026-10-07 pull checkpoint by operator confirmation, owned by `deliverable-obligations`):
  - `log-facts-reader`, blocked-by none
  - `deliverable-obligations`, blocked-by `log-facts-reader`, phase-outcomes `residue-triage`

## Spine

`log-facts-reader` owns stages 1 (ordinary batch) and 2 (shared log reader) of the outcome chain spine in [phase-outcomes](../phase-outcomes/CHART.md), run by `bun run hooks:selftest`. The contract below is the input every reader shares.

### LogFacts contract (G3 log-facts-reader, after B F4)

Owner: G3 `log-contract/log-facts-reader`. Consumers: G1 `unit-outcome-evaluator`, G2 `agent-content-extraction`, G3 `deliverable-obligations`.

Field names may be refined in planning. The meanings below are fixed.

#### Functions

- `parseLogFacts(content, context) -> LogFacts`. Pure. It parses the supplied log bytes and never reads disk. A missing or contradictory fact raises a named `UnresolvedLogFacts` error that carries the repair request.
- `readLogFacts(logPath, context) -> LogFacts`. Disk wrapper for post-write consumers. It reads the file and calls `parseLogFacts`, with no logic of its own.
- The PreToolUse log-route gate calls `parseLogFacts` on the proposed bytes: the Write content, or the post-edit content `index.ts:196-216` reconstructs. An old disk revision never stands in for new content.

#### LogFactsContext

Built by the caller from the dispatched handoff (`resolveHandoffRouteEntries`, `infrastructure/handoff-route.ts:106-112`, with the handoff found through `pretool/declared-output-window.ts` for the log path).

- `skill`
- `route`: the requested route and its subroutine entries. The route is not a log fact.
- `unit_ids[]`: the dispatched unit ids. Empty for a dispatch without units.

#### LogFacts

Read from the log frontmatter. The body is free prose.

- `skill`
- `outcome`
- `coverage`: `complete`, or `residue` with `obligations[]` (at least one)
- `units[]`: each with `unit_id`, `result` and `outputs[]`
  - The ids equal `context.unit_ids[]` exactly. A missing or extra id is `UnresolvedLogFacts` naming the ids.
  - Each unit keeps its own `result` and `outputs[]` whatever the coverage is. Consumers never derive a unit's result from coverage, or coverage from unit results.
  - `result` is the worker's explicit unit result. It is a fact, not a judgment. unit-outcome-evaluator judges outcomes from it plus domain evidence.
  - `result` meanings are fixed (A,B, G1 review F1):
    - `done`: the worker performed the unit's work and reported it. A performed review whose domain judgment is negative is still `done`, and its negative judgment is in `findings[]`.
    - `failed`: the worker attempted the unit and could not finish it.
    - `not_run`: the worker did not perform the unit. A worker that skips a dispatched unit lists it with `not_run`, because an omitted id is refused (A,B).
  - `findings[]`: the unit's domain findings, empty when there are none (A,B).
- `inventory[]`: the dynamic output paths the producer declares
- `local_plans[]`: each id resolves to a subroutine file of `context.skill`

#### What each consumer reads

- unit-outcome-evaluator (G1): `units[]` through `readLogFacts` after the write.
- agent-content-extraction (G2): worker log facts (`units[]`, `outputs[]`, `inventory[]`) through `readLogFacts` after the write.
- deliverable-obligations (G3): `units[].outputs` and `inventory[]` through `readLogFacts`.

#### Errors

- `UnresolvedLogFacts`: a missing, contradictory or context-mismatched fact. Never treated as complete.
- A log in neither the frontmatter format nor the old body format accepted by the conversion boundary is a named error.

## Forks taken
- [Where the log contract lives](forks/log-template.md): machine facts in log frontmatter, one shared reader, contract injected once, form HALTs removed (22 1a).
- [Checkpoint deliverable list format](forks/deliverable-list.md): verify declared route/unit/handoff obligations, failures saved and shown to the operator, A gets a plain answer (22 2a).

## Open forks
None.

## Fog
None.

## Off route
None.
Handed off 2026-10-07
