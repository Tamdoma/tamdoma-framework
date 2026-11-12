# Brief: fork notes, fork suffix-promise, chart review-metadata-suffix

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). This is the fork-notes step for one fork. You already wrote the map for this chart.

## Task

Write blind notes for the two questions in the fork file. Blind means your own position: you do not see A's view, and this is not a review of A. The note has five parts per question: your pick with its reason and cost; each rejected option with its reason; the evidence with tier, source and date; the pitfalls with what removes each; and any question you would ask that the fork does not ask.

Evidence tiers, highest first: `operator` (material the operator placed or named), `practitioner` (a named person or team with a track record), `better-than-training` (primary documentation, source code, a measured result), `model-knowledge` (only with the searches that found nothing stronger).

Answer these as part of your pick, because the leaf is written from them:

1. The exact wording you would leave in `lanes/website.md` Process step 3 and in `kit/quickref.md` Edit rules under 1a. Say whether any other file repeats the suffix promise and must change with them (the skill's SKILL.md, the writer brief, contracts, other lanes, docs).
2. The observable results a leaf would have to show for 1a, as results and not as test names or counts. Say what free proof shows each, and whether any existing test, recording or gate turns red.
3. Whether 1a needs a fresh paid review recording. The lane text is a model-facing input. The session's precedent (writer-checker-rule-source, forks/paid-proof.md, Findings C4) dropped the paid run for a text change that changes no script acceptance, with a free test that the text reaches the worker. Say whether that precedent fits here and what the free test would be (for example the real context builder, `_shared/scripts/inject-context.ts`, rendering the website route of `write-review-copy`).
4. For Q2, what a reviewer does with a false writer note under 2a once the freeze is gone, judged from the skill's Step 4 text, and whether that is acceptable with no promise made.
5. What the operator gives up with each option, in one plain sentence each. The operator has said checks block too much and wants less pointless deterministic code.

## Context you receive

- The fork file, sections `## Question` and `### Carries`: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-metadata-suffix/forks/suffix-promise.md`. Its `## Findings` is empty until the exchange ends.
- The intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-metadata-suffix/INTAKE.md`.
- The merged map: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-metadata-suffix/slots/map-merged.md`.
- The signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-metadata-suffix/forks/signposts.md`, sections `## Taken` and `## Needs`.
- Your own map: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-metadata-suffix/slots/map-B.md`.

Do not read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-metadata-suffix/slots/map-A.md`.

## Limits

- Read-only in the repo and in akrogon. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- Do not run `bun run framework:verify` or any whole verify lane. Running one existing free test file or script is allowed when it writes nothing inside the checkout.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say so.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. The note's five parts are defined above. You choose your own evidence.

## Return

Write your notes to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-metadata-suffix/slots/suffix-promise-B.md`. Plain words, short lines, a file and function for each claim.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-metadata-suffix/slots/suffix-promise-B.md"
```
