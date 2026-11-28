# Map brief: satellite-batch-state

You are a consultant on a charting door. Build your own independent territory map for this chart. Do not read any other seat's map (`map-A.md`, `map-B.md`, `map-C.md` in this folder) until you have written yours.

## Intake

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-batch-state/INTAKE.md` whole. It holds two GitHub reports, #868 and #872, copied verbatim, plus the chart scope.

Goal (from INTAKE.md `## Scope`): a passing review or repair round leaves every satellite unit it changed reading complete with a current outcome, and copy that reaches the build was reviewed after its last rewrite.

## Locks (the session's signposts, operator answers)

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-batch-state/forks/signposts.md` sections `## Question` and `## Taken`. The answers in force:

- 2a carried: one home per fact, status from the content a unit owns; one executable contract every side imports; hooks keep hard safety and spend guards only; a test exists only as a done-criterion's proof, the leaf deletes tests it makes redundant, and a limit, timeout or wait raise is never a fix; new walks only, no migration code; paid launches through `akrogon run-check` under the standing 3b answer.
- 3a: a new report asking for something an earlier chart rejected is re-decided against the earlier recorded reason. For #868 the earlier rejection is the "copy-review receipt" in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-gate-rework/forks/rework-route.md`.
- 4a: fix a miss at the producer; add a check only where the producer cannot prevent it.
- 6a: a review verdict holds only for the exact text it read; a later rewrite makes only that page's review due again.
- 7a: the page is the satellite content lane's unit of work, so a rewrite of 4 pages leaves the other 99 complete; design, build and review stay per site.
- Needs N1 declined: fixtures are synthetic; consumer client files are evidence only, never copied. N2 declined: #872 is charted from its report alone.

## Live surfaces (framework repo, `/home/ivan/Work/infra/tamdoma/framework`)

- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (phase order, `repairs_with`)
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` and `.claude/skills/write-satellite-content/scripts/finalize-network.ts`
- `.claude/hooks/posttool/skill-completion.ts` (`supersedeReviewedPages`)
- `.claude/skills/_shared/scripts/unit-outcomes.ts` (`supersedeReviewedArtifacts`, `evaluateAttempt`)
- `.claude/skills/_shared/scripts/batch-lane.ts` (`sync`, `create`, `rewrite`)
- `.claude/workflow/orchestrator/parallel.md` (Selected-page rewrite)
- `.claude/skills/write-review-copy/` (route `satellite`) and `.claude/skills/write-satellite-batch/` (repair units)
- Related charts: `issues/chart/satellite-gate-rework/`, `issues/chart/phase-outcomes/`

Find others you need yourself.

## Task

Write a proportional territory map: the material forks that change the outcome, the questions a practitioner would ask, and pitfalls over the work's lifetime, with what each option could break or invite later and not only now. Ground every claim in an inspected file and function (no line numbers needed) or name what you could not inspect. Say whether #868 and #872 share one mechanism or need separate leaves, and what actual dependency, if any, orders them. Mark each fork you think evidence alone can settle.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. Code files that are the subject of this chart may be read whole.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-batch-state/slots/map-<your slot letter>.md` (B writes `map-B.md`, C writes `map-C.md`). Then run:

`hc send t1xr "done <your slot letter>: <your return path>"`
