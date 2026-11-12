# Brief: opening map, chart in-flight-plan-upgrade

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The door turns operator notes into work orders ("leaves") that other agents implement later. Before any question goes to the operator, A and you each draw a map of this chart on your own. A does not see your map until both are finished, and you do not see A's.

Repo root: `/home/ivan/Work/infra/tamdoma/framework` (HEAD `d41fd0ce3f`).

## Task

Write your own territory map for this chart. Working statement: a satellite network still being built can receive a fix made after it was planned. One upgrade step rewrites its old recorded plan to the current shape, in one place, instead of each reader tolerating each old shape. A live network stays as it is.

The map holds, grounded in code you inspected:

1. What a recorded plan is. Every file a network plan run records (the ledger, sitemaps, schema payloads, link plans, persona seeds, image slots, pins and any other), who writes each, who reads each, and which values `checkDrift` in `network-plan.ts` locks with `PLAN_DRIFT`. Say whether any shape or version marker exists on those files today.
2. Every place a reader tolerates an old recorded shape today: a branch, a default, a fallback or a version test that exists only because an older network recorded something different. For each give the file and function, the old shape it accepts and the fix that added it.
3. The delivered issues #523, #524, #543, #546, #547 and #574. For each: what a network planned earlier could not receive, where the fix landed (planner, a reader, the renderer, a repair step), and whether a single upgrade step run before the readers would have made that fix unnecessary or smaller. Say which of the six do not fit the working statement at all.
4. How a network still being built is told apart from a live one on disk today. Name the field or file, who writes it, and every state in between (planned, content written, rendered, reviewed, deployed, handed off, republished). Say where the line "live" could sit and what each choice would let the upgrade step rewrite.
5. What already upgrades or migrates recorded state today (`migrateVariantAssignment`, the update or republish lanes, renderer version pins, any replan path), how far each reaches and what each leaves alone.
6. The renderer version folders: how many exist, their size, which networks pin which version, and whether pinned old renderers are one of the "readers that tolerate old shapes" or a separate matter that stays out of this chart.
7. The material forks: choices that change the outcome, with the options and what each could break or invite later, not only now.
8. The questions a practitioner would ask.
9. The pitfalls over the lifetime of the change. Two to answer directly. First: an upgrade that rewrites a recorded plan also changes values that already-written content, links or rendered pages were built from, so what goes stale and what must be redone, at what recorded cost. Second: how the step is kept from ever touching a live network.
10. The split you would propose: which independently checkable outcomes exist, and which actually depend on another.
11. Whether the working statement is the right change at all. Name a simpler change that removes the same class of failure if you find one, for example narrowing what `checkDrift` locks, or replanning from inputs instead of upgrading the record. Say what the upgrade step would let the framework delete (tolerant branches, guards, tests, lessons) and what still catches the failure each deleted part guarded.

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

- Operator intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/INTAKE.md`. Its `## Agent findings` came from a fact agent and are not rechecked. Its last line ("signpost 6 is unanswered") is replaced by the binding below.
- Session signposts (the operator's priorities and limits): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/forks/signposts.md`, sections `## Taken` and `## Needs`. In short: remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded, and the leaf names what still catches the failure. Cheap paid tests are allowed with operator approval per call. This repo only. A rule a chart touches must first earn its place: a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks. A rule that does not earn its place is deleted with its check and its instruction text.
- Binding from the operator, 2026-11-10: scope is networks still being built. A live network's recorded plan is never rewritten.
- Earlier charts that look related by name. Their taken decisions may stand as locks. Each is a folder under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/` with a `CHART.md` whose `## Forks taken` section lists the settled answers: `recorded-plan-fit`, `satellite-plan-fit`, `link-plan-drift`, `satellite-version-pins`, `satellite-config-evolution`, `satellite-update-loop`, `satellite-frozen-read`, `satellite-frozen-content-repair`, `satellite-current`, `site-package-check`, `dilutor-rebalance-fit`, `renderer-home-bindings`. Other related charts may exist among the folders there. Say which decisions bind this chart and which this chart would have to change.
- Delivered work: leaf folders under `/home/ivan/Work/infra/tamdoma/framework/issues/closed/`. A leaf's `state.yaml` `sources` names the GitHub issue it closed. Known owners of the six issues: `recorded-plan-fit/` (`recorded-fit-pages`, `fair-share-candidates`, `recorded-citation-refresh`), `site-package-check/pinned-package-check`, `dilutor-rebalance-fit/dilutor-page-groups`, `renderer-home-bindings/` (`home-display-render`, `home-rebind-repair`), `replan-link-drift/` (`replan-fit-selection`, `recorded-pair-rederive`).
- Open reports, not imported into this chart, that may touch the same ground: `/home/ivan/Work/infra/tamdoma/framework/issues/seeds/583-satellite-network-plan-draws-each-site-s.md`, `592-changing-a-planned-site-domain-through.md` and `602-satellite-network-v2-first-checks.md` in the same folder. Say whether each belongs to this chart's class.
- Lessons: `/home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md`. Search it for `PLAN_DRIFT`, `drift-locked`, `recorded`, `migrat`, `replan`. The entry dated 2026-10-29 (stored plan values are drift-locked) with its history file `learnings/history/2026-10-29-drift-locked-plan-valu*` and the entries dated 2026-10-24 and 2026-09-29 look related. Lessons are observations, not rules.

## Live surfaces

- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-plan-satellite-network/`: `SKILL.md`, its subroutine documents and `scripts/network-plan.ts` (`checkDrift`, the init and plan routes, the producers it loops).
- `/home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/satellite-network/`: `lib/` (the ledger and its header, `createNetworkLedger`, `newLedgerHeader`), the blueprint and its phases, the update and republish lanes, and `test/fixture-network/README.md` (the recorded fixture and what a re-record costs).
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-satellite-content/scripts/`, `write-network-link-plan/`, `design-satellite-homepage/`, `dev-render-satellite/` and the renderer version folders it pins: the readers of a recorded plan.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/admin-satellite-*/` and `write-satellite-publish-cadence/`: the operator commands that move a network between states (approve, republish, mark handoff, decommission).
- `/home/ivan/Work/infra/tamdoma/framework/package.json`: the `framework:verify:cheap` and verify scripts that make up the merge gate.

These are starting points. Other writers and readers of the recorded plan may exist. Finding them is part of the task.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/slots/map-B.md`. Plain words, short lines, a file and function for each claim.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/slots/map-B.md"
```
