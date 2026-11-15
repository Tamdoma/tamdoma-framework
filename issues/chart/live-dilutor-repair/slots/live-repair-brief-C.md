# Fork notes brief: live-repair (slot C)

You are slot C. Write blind notes on one fork. Do not read A's notes, the merged map (/home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/slots/map-merged.md), the fork file's Findings, or any other slot's notes or maps under /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/slots/ (your own map-C.md stays yours to use).

## Task

Answer every question Q1 to Q7 in section Question of /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/forks/live-repair.md, using the carries in its section Carries. Each question's notes have the five parts defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange" (the paragraph starting "For the opening map"): the pick with its reason and cost; each rejected option with its reason; the evidence with tier, source and date; the pitfalls with what removes each; any question you would ask that the fork does not ask.

Where an answer depends on code, cite the inspected file and function (no line numbers). For Q2, weigh the withdrawal lock (swap-candidate-drain) against what a withdrawal costs for a URL that is live but blocked for the checker. For Q5, say what a done-criterion would observe. For Q6, say whether it belongs in this chart at all under the session signposts and the operator's "do more with less" instruction.

## Permitted context

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/INTAKE.md
- Fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/forks/live-repair.md (sections Question and Carries only)
- Locks and signposts named in Carries; session instructions in /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/CHART.md section Mode record (last two entries).
- The live code at framework HEAD. Read-only. No paid calls; free unauthenticated GETs to public pages allowed. Scratch writes only under /tmp/claude-1000/.
- SECURITY: never read .env files (.env.example included) or any token value.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Return

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/slots/live-repair-C.md, then run:

hc send t3k "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/slots/live-repair-C.md"
