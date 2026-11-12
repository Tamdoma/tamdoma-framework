# Brief: fork notes, named-removals, chart framework-check-review

You are slot B, consultant to the chart door (slot A, hc terminal `t3k`). This is the fork-notes exchange for one fork. A writes its own notes at the same time and you do not see them.

Repo root: `/home/ivan/Work/infra/tamdoma/framework`.

## Task

Write blind notes for the fork `/home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/forks/named-removals.md`. Read its sections `## Question` and `### Carries`. Answer questions Q1 to Q7.

The note shape is defined in `/home/ivan/.claude/skills/chart-issues/assets/questions.md`, section `## Blind peer exchange`, the sentence that begins "Each returned peer file is blind notes per question". Follow it for each question.

Three things the round needs from you beyond the pick:

1. For each option you pick, the survivor: what still catches the defect once the refusal is gone, by file and function, or the plain statement that nothing does and why that is acceptable.
2. For each option you pick, what the leaf must prove before it may delete anything, as observable results. For Q3 that is the list of command forms that must pass and the forms that must stay refused, and the boundary that can tell them apart. For Q4 it is the kept case that a planted defect turns red. For Q1 and Q2 it is every place the duty is written (script, wrapper, fixture, instruction text, authoring skill), so nothing returns as a mandatory instruction.
3. For Q1, Q2, Q6: whether the change alters a model-facing input (instruction text, lane text, context a writer receives) and whether a recording could go stale and need a paid re-record. Name the capture command if one exists. No paid call may be run.

Q6 and Q7 carry an option that is not asked of the operator. Say whether each question should be put to the operator at all, given the check-retirement rule that a review starts on a confirmed block on valid work, a replaced boundary, a removed guarded path or the quarterly listing.

Also say which questions, if any, do not belong in one operator round, and any question the fork does not ask.

## Permitted context

- The fork file named above.
- The intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/INTAKE.md`.
- The signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/forks/signposts.md`, sections `## Taken` and `## Needs`.
- Your own map: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/slots/map-B.md`.
- The related fork files the Carries name.
- Any code, test, fixture or record in the repo. You choose your own evidence.

Not permitted: `slots/map-A.md`, `slots/map-merged.md`, and any other file under this chart's `slots/` that you did not write.

## Limits

- Read-only in the repo and in akrogon. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- Do not run any whole verify lane. Running one existing free test file or script is allowed when it writes nothing inside the checkout.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say so.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. This brief cites one process text, by section, above.

## Return

Write your notes to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/slots/named-removals-B.md`. Plain words, short lines, a file and function for each claim.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/slots/named-removals-B.md"
```
