# Brief: fork notes, fork fit, chart topic-theme-fit

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). This is the fork-notes step for one fork. You already wrote the map for this chart.

## Task

Write blind notes for the four questions in the fork file. Blind means your own position: you do not see A's view, and this is not a review of A. The note has five parts per question: your pick with its reason and cost; each rejected option with its reason; the evidence with tier, source and date; the pitfalls with what removes each; and any question you would ask that the fork does not ask.

Evidence tiers, highest first: `operator` (material the operator placed or named), `practitioner` (a named person or team with a track record), `better-than-training` (primary documentation, source code, a measured result), `model-knowledge` (only with the searches that found nothing stronger).

Answer these as part of your picks, because the leaves are written from them:

1. For question 1 under 1a: where exactly the judgment is made (inside the pool search step `subroutines/discovery/search-pools-citations.md`, or a finalize step beside `dilutor-fit` and `topic-facts`), which file holds it and its literal shape, which script freezes and checks it, and where the planner reads it (`previewSiteDraws`, `generateSitemap`, `buildPages`). Name the smallest change that does the job. Say what the script checks about the judgment and nothing more: checks of function only (ids exist, site ids are valid, ownership is disjoint, counts and groups work), no check of meaning.
2. For question 2: what happens to a record no site owns, to a site whose theme is broad, and to `excluded_record_ids` and the QA exclusions once ownership exists. Say whether any existing guard has nothing left to do and can go with the part it guarded, and what still catches the failure.
3. For question 3: for each kind pair (`topic_hub`/`article`, `topic_cluster`/`question_detail`, `topn_list`/`comparison`), whether a site's theme can be narrow for that kind in practice, what the record shape gives the judgment to work with (QA topics are plain strings and questions carry a group), and what covering it costs. Say which kinds you would leave out and why.
4. For question 4 under 4a: the exact steps a planned, never-deployed network takes from today's state to a fitted plan, naming each command or phase and which open leaf under `/home/ivan/Work/infra/tamdoma/framework/issues/open/predeploy-replan/` owns it. Say what research on a recorded network does today (`finalize/build-pools-file.md` Procedure: citations only) and what has to change so stock and the judgment can be added for a network that is not live while a live network keeps today's behavior. Say whether this needs anything the replan leaves do not already promise.
5. The effect on a new plan's other picks: filtering a site's stock changes how much of the random sequence the site uses (your map, R1). Say which other picks of a new plan can move, whether anything recorded moves, and whether that matters.
6. The observable results a leaf would have to show, as results and not as test names or counts, and the free proof for each. Say which existing tests, fixtures or recordings turn red under your picks and why.
7. The split into leaves under your picks: each leaf's bounded change, its own proof, and which leaf waits on which. A part that can merge with its own proof is its own leaf. Say which leaf waits on which open predeploy-replan leaf.
8. What the operator gives up with each option, in one plain sentence each. The operator wants less deterministic code that constrains a capable model, and a model's judgment where the question is one of meaning.

## Context you receive

- The fork file, sections `## Question` and `### Carries`: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/forks/fit.md`. Its `## Findings` is empty until the exchange ends.
- The intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/INTAKE.md`.
- The merged map: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/slots/map-merged.md`.
- The signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/forks/signposts.md`, sections `## Taken` and `## Needs`.
- Your own map: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/slots/map-B.md`.

Do not read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/slots/map-A.md`.

Out of this fork: what happens when a site has too few on-theme records, and the paid recording. Both go to the operator in a later fork. Note anything your picks assume about them.

## Limits

- Read-only in the repo and in akrogon. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- Do not run `bun run framework:verify` or any whole verify lane. Running one existing free test file or script is allowed when it writes nothing inside the checkout.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say so.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. This brief cites no process text. You choose your own evidence.

## Return

Write your notes to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/slots/fit-B.md`. Plain words, short lines, a file and function for each claim.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/slots/fit-B.md"
```
