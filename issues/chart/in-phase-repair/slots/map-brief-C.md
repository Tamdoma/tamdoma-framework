# Opening map brief: in-phase-repair

You are a consultant seat on a chart. Work independently: do not read any other seat's map. Read-only except your return file. Launch no paid model, deploy or network call.

Reading rule: read process text by named section. Locate a section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once. Sections you have not read, content changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work (here the framework's halt, repair and acceptance rules are the subject).

## Intake

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-phase-repair/INTAKE.md` (operator words verbatim and agent findings).

Audit returns, both to be read in full:

- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-phase-repair/slots/stop-audit-B.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-phase-repair/slots/stop-audit-C.md`

Live surfaces to start from (repo `/home/ivan/Work/infra/tamdoma/framework`, main):

- `.claude/skills/_shared/common-boilerplate.md` sections HALT Protocol and Acceptance Criteria Template
- `.claude/workflow/orchestrator/halt.md`
- `.claude/workflow/orchestrator/parallel.md` section Repair Lane
- `.claude/skills/_shared/scripts/batch-lane.ts` (repair subcommand and its halted-log refusal)

Existing locks: lifecycle gates, phase-boundary checks, readiness grants, credentials, payments and real business decisions are out of scope. The operator values removing over adding: find what can be cut or unified first, and add a per-site loop only where no shared rule can reach.

## Task

Write a territory map for this destination: a defect an agent finds in its own work during a phase or subphase goes back to the producing agent, is repaired and rechecked within a bound, and reaches the operator only when the cause is something the agent cannot supply.

Include:

1. The root cause or causes behind the audited holes, with `path:line` evidence. Say which holes one shared rule change would close and which need their own route.
2. The material forks: each question the operator (or A under autopilot) must settle, with two to three options, what each could break or invite over the work's lifetime, and your pick with reason.
3. What can be deleted or merged (instructions, halt codes, duplicate repair paths) and what that deletion relies on.
4. Pitfalls, each with what removes it. Cover at least: unbounded repair loops, a repair that changes approved meaning or invents facts, a recheck that is not the same check, cost of re-running model producers, and contradiction with existing gate repair lanes.
5. How a leaf could prove the change without a live paid run, or why one is needed.
6. Questions you would ask that this brief does not.

Cite `path:line` for every claim about the repo. Mark low-confidence items.

Return file: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-phase-repair/slots/map-C.md`
