# Brief: opening map, chart network-distinct-values

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The door turns operator notes into work orders ("leaves") that other agents implement later. Before any question goes to the operator, A and you each draw a map of this chart on your own. A does not see your map until both are finished, and you do not see A's.

Repo root: `/home/ivan/Work/infra/tamdoma/framework` (HEAD `d41fd0ce3f`).

## Task

Write your own territory map for this chart. Working statement: sites in one network cannot repeat a value by accident. One helper hands out distinct values and refuses at plan time when a pool is too small, and the repeat check reads every visible text slot and fails any repeat that is not on a short shared-on-purpose list.

The map holds, grounded in code you inspected:

1. What exists today: every place that hands a value to a site out of a shared pool or draw, and every check that compares sites for repeats. For each one say what it covers and what it misses.
2. Which of the 15 issues were a pool that was too small, which were a check that did not look at a field, and which were something else.
3. The material forks: choices that change the outcome, with the options and what each could break or invite later, not only now.
4. The questions a practitioner would ask.
5. The pitfalls over the lifetime of the change.
6. The split you would propose: which independently checkable outcomes exist, and which actually depend on another.
7. Your view on the two open points: how long a shared-on-purpose list would have to be on a real network, and whether the fixture network can run at 10 sites inside the merge gate.
8. Whether the working statement is the right change at all. Name a simpler change that removes the same class of failure if you find one.

This is your own position. Mark each claim with the file and function you read, or say that you did not check it.

## Limits

- Read-only in the repo. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- This repo only. A finding that needs a change in akrogon is noted, not designed.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say so. Running an existing free test or script read-only is allowed when it writes nothing inside the checkout.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. This brief cites no process text. You choose your own evidence.

## Context you receive

- Operator intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/INTAKE.md`. Its `## Agent findings` came from a fact agent and are not all rechecked.
- Session signposts (the operator's priorities and limits): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/forks/signposts.md`, sections `## Taken` and `## Needs`. In short: remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded. A network still being built must be able to receive fixes, and a live network stays as it is. Cheap paid tests are allowed with operator approval per call. This repo only.
- Earlier charts that look related by name. Their taken decisions may stand as locks. Each is a folder under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/` with a `CHART.md` whose `## Forks taken` section lists the settled answers: `sameness-contracts`, `satellite-sameness`, `network-spread`, `pool-slug-repeat`, `dossier-row-repeat`, `satellite-identity-spread`, `satellite-layout-spread`, `satellite-copy-variety`, `chrome-copy-collisions`, `ranked-provider-lists`, `ranked-list-heading`, `ranked-opening-run`, `pool-smell-freeze`, `satellite-slugs`. Say which decisions bind this chart and which this chart would have to change.
- Delivered work: leaf folders under `/home/ivan/Work/infra/tamdoma/framework/issues/closed/`. A leaf's `state.yaml` `sources` names the GitHub issue it closed. The 15 issues are tamdoma framework #328, #398, #504, #526, #528, #529, #530, #536, #537, #539, #542, #544, #558, #561, #564.
- Lessons: `/home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md`. Search it for `repeat`, `pool`, `distinct`, `drift`. Entries dated 2026-10-29 (cross-site repeat fix layer), 2026-10-24 (staged pool bytes drift sibling draws), 2026-10-18 (distinct pool rows can publish duplicate labels) and 2026-09-28 (a blacklist that feeds a pick seed) look related. Lessons are observations, not rules.

## Live surfaces

- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-satellite-content/scripts/verify-network.ts`: the cross-site checks `repeatFindings`, `headingRepeatFindings`, `chromeRepeatFindings`, and what feeds them (`collectCopyEvidence`, `collectPageCopy`, `rawPageSentences`, `pageSentences`, `rankedDataRows`).
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-plan-satellite-network/scripts/`: `network-plan.ts`, `slot-planner.ts`, `link-allocator.ts`, `init.ts`. The plan-time draws and the `PLAN_DRIFT` lock on recorded plan values.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-discover-providers/scripts/`: `build-pools.ts`, `build-providers.ts`. Pool freezing and pool size checks.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/satellite-network/lib/`: `pool-paths.ts`, `satellite-vocabulary.ts`, `page-records.ts`.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/satellite-network/test/fixture-network/`: the fixture network (4 sites today) and its `README.md`.
- `/home/ivan/Work/infra/tamdoma/framework/package.json`: the `framework:verify:cheap` and verify scripts that make up the merge gate.

These are starting points. Other writers and checks may exist. Finding them is part of the task.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/slots/map-B.md`. Plain words, short lines, a file and function for each claim.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/slots/map-B.md"
```
