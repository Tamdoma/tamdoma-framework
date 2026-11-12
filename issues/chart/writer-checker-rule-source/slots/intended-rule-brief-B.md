# Brief: fork notes, intended rule, chart writer-checker-rule-source

You are slot B, a consultant to the chart door (slot A, hc terminal `t3k`). This is a fork exchange. Your notes are your own position, written without seeing A's.

Repo root: `/home/ivan/Work/infra/tamdoma/framework`.

## Task

Write blind notes for each question of the fork "Intended rule". The note parts are defined in `/home/ivan/.claude/skills/chart-issues/assets/questions.md`, section `## Blind peer exchange` (the sentence that lists the five parts of a returned peer file). Answer Q1, Q2 and Q3. Keep it short: these are three small questions.

For each pick, settle with inspected evidence:

- What reads the value or depends on the rule downstream (renderer, measured offsets, audit, another script), and what breaks for a visitor or a later script under each option.
- Whether an earlier decision already settles it, and who made that decision.
- For Q2: every reader of the draft slug and of the final evidence slug, and whether a saved draft from a network in flight still assembles after the change.
- For Q3: whether any audit or renderer counts hub child links or reads their link text.
- Whether the carry on citation credit is right, or whether that case needs an operator question after all.

## Context you receive

- The current Question and its carries: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/forks/intended-rule.md`, sections `## Question` and `### Carries`.
- Related forks, section `## Taken` of each: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/forks/scope.md`, `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/forks/transport.md`, `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/forks/check-reduction.md`.
- Signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/forks/signposts.md`, sections `## Taken` and `## Needs`.
- Intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/INTAKE.md`.
- Your own map and notes from earlier exchanges of this chart.

Not part of your context: A's notes for this fork and the fork's Findings.

## Limits

- Read-only in the repo. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- This repo only.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say so. Running an existing free test or script read-only is allowed when it writes nothing inside the checkout.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. You choose your own evidence.

## Return

Write your notes to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/slots/intended-rule-B.md`. Plain words, short lines, a file and function for each claim.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/slots/intended-rule-B.md"
```
