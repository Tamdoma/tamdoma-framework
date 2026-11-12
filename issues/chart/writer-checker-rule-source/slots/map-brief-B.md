# Brief: opening map, chart writer-checker-rule-source

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The door turns operator notes into work orders ("leaves") that other agents implement later. Before any question goes to the operator, A and you each draw a map of this chart on your own. A does not see your map until both are finished, and you do not see A's.

Repo root: `/home/ivan/Work/infra/tamdoma/framework` (HEAD `d41fd0ce3f`).

## Task

Write your own territory map for this chart. Working statement: a content rule is defined once, in the checker's rule table, and writer and repair briefs are generated from it, so the checker cannot refuse output the writer was told to produce.

The map holds, grounded in code you inspected:

1. A real inventory. Every rule that is stated in a writer-facing text (a brief, a subroutine document, a template, a repair brief, a library) and enforced again by a script checker, in every lane you find: satellite content, website content, design, build. For each pair give the writer text (file and section), the checker (file and function), whether both read one shared definition today or each holds its own copy, and whether the two copies agree right now.
2. The same for producer and consumer scripts that each hold their own copy of one rule with no model in between (the open issue #584 is this shape). Say whether that shape belongs in this chart or is a different class.
3. Which of the delivered issues #440, #549, #554, #559, #566, #572 were a writer text and a checker that disagreed, which were a checker that was simply wrong, and which were something else. Say what each fix did: moved the rule to one place, or patched one side.
4. What already generates writer text from checker data today (the repair-brief-projection and brief-plan-projection leaves are named starting points), how far that reaches, and what it leaves hand-written.
5. The material forks: choices that change the outcome, with the options and what each could break or invite later, not only now.
6. The questions a practitioner would ask.
7. The pitfalls over the lifetime of the change. One to answer directly: changing a writer brief changes model-facing input, so which recordings and frozen fixtures would have to be re-recorded, and at what recorded cost.
8. The split you would propose: which independently checkable outcomes exist, and which actually depend on another.
9. Whether the working statement is the right change at all. Name a simpler change that removes the same class of failure if you find one. Say which rules cannot be generated from a table (judgment rules a script cannot check) and what should happen to those.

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

- Operator intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/INTAKE.md`. Its `## Agent findings` came from a fact agent and are not all rechecked.
- Session signposts (the operator's priorities and limits): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/forks/signposts.md`, sections `## Taken` and `## Needs`. In short: remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded. A network still being built must be able to receive fixes, and a live network stays as it is. Cheap paid tests are allowed with operator approval per call. This repo only.
- Earlier charts that look related by name. Their taken decisions may stand as locks. Each is a folder under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/` with a `CHART.md` whose `## Forks taken` section lists the settled answers: `brief-plan-projection`, `checker-false-reports`, `check-accuracy`, `satellite-check-latitude`, `copy-bound-accept`, `verifier-boundaries`, `shared-contracts`, `repair-owners`. Other related charts may exist among the 275 folders there. Say which decisions bind this chart and which this chart would have to change.
- Delivered work: leaf folders under `/home/ivan/Work/infra/tamdoma/framework/issues/closed/`. A leaf's `state.yaml` `sources` names the GitHub issue it closed. Known owners: #440 `satellite-design-lane/` (three leaves), #549 `form-copy-stance/form-topic-silence`, #554 and #559 `claim-gate-scope/` (`inline-claim-credit`, `page-noun-builder`), #566 `ranking-label-total/category-total-credit`, #572 `repair-client-link/repair-brief-projection`. Also `satellite-network-simplify/satellite-content/brief-plan-projection`.
- Open report, not imported into this chart: `/home/ivan/Work/infra/tamdoma/framework/issues/seeds/584-write-satellite-content-content-prep.md`.
- Lessons: `/home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md`. Search it for `writer`, `checker`, `brief`, `repair round`, `implemented twice`. Entries dated 2026-11-06 (first-failure validator feeds a repair lane), 2026-11-05 (a writer contract omits a field its assembler requires) and 2026-09-29 (integration deferred to the last leaf: one rule implemented twice and drifted, checks the generator cannot satisfy) look related. Lessons are observations, not rules.

## Live surfaces

- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-satellite-content/scripts/`: `prepare-briefs.ts` (writes briefs and batch handoffs), `assemble-page.ts`, `content-weaver-contract.ts`, `verify-network.ts`, `check-chrome-set.ts`, `check-editorial-direction.ts`, `check-home-display.ts`, `home-display-contract.ts`, `update-units.ts`.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-satellite-content/` and `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-satellite-batch/`: the `SKILL.md` files, subroutine documents and libraries the writer reads, including the repair subroutines.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-discover-providers/scripts/build-providers.ts`: the producer side of #584.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-content/`, `write-batch/`, `write-review-copy/`, `test-check-batch/`, `test-verify/`, `test-audit-deliverable/`: the website writing lane and its checks.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/design-satellite-homepage/`, `design-create-mockup/`, `design-variant-batch/`, `test-audit-design-impeccable/`: the design lane and its checks.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/satellite-network/`: `lib/`, the blueprint, and `test/fixture-network/README.md` (the recorded fixture and what a re-record costs).
- `/home/ivan/Work/infra/tamdoma/framework/package.json`: the `framework:verify:cheap` and verify scripts that make up the merge gate.

These are starting points. Other writer texts and checkers may exist. Finding them is part of the task.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/slots/map-B.md`. Plain words, short lines, a file and function for each claim.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/slots/map-B.md"
```
