# Fork notes, chart photo-verdict, fork reuse-key, slot C

You are slot C, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Write blind notes on the three questions of one fork, as your own position, not a review of anyone else.

## Permitted context

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-verdict/INTAKE.md
- The fork, sections "## Question" and "### Carries" only: /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-verdict/forks/reuse-key.md
- The session's signposts and needs: /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-verdict/forks/signposts.md, sections "## Taken" and "## Needs"
- The opening map: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/slots/map-merged.md, and your own earlier map /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/slots/map-C.md
- Handed-off leaves that touch the same files: /home/ivan/Work/infra/tamdoma/framework/issues/open/review-records/ (brief.md and design.md of each leaf)
- Live code at HEAD, any file you need. The consumer repos may be read read-only with `gh api`; never write to them. Do not read .env files or Formspark tokens.

Do not read other files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-verdict/slots/ besides this brief.

## Task

For each question Q1 to Q3, write the five parts defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section "## Blind peer exchange" (the paragraph that defines a returned peer file's five parts). Locate that paragraph and read only it. Keep the whole return under 110 lines.

For Q1, list every input the photo relevance rule and the rendered-review subroutine say the judge uses, and for each say whether a current record already holds a stable identity for it (file and field), what changes it, and whether a rebuild with no content change alters it. Say what happens to records already on disk that lack your key.

For Q2, name each function or instruction text that changes, and say which change is model-facing (and so, under the standing design's recorded-output rule, needs a fresh paid call to prove) and which is provable with no model call.

For Q3, say whether naming more photos changes what blocks.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-verdict/slots/reuse-key-C.md, then run:

hc send t3k "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-verdict/slots/reuse-key-C.md"
