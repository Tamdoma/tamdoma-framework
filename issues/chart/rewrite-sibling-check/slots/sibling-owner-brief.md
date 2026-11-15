# Fork notes brief: sibling-owner (rewrite-sibling-check, #617)

You are a consultant slot on chart `rewrite-sibling-check` in /home/ivan/Work/infra/tamdoma/framework. Your slot letter is in the one-line prompt that pointed you here. Work alone; do not read other slots' notes or A's draft.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when you read process text. You choose your own evidence and may locate other needed sections under the same rule. Do not read `.env` files (including `.env.example`) or any token value.

## Permitted context

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/rewrite-sibling-check/INTAKE.md
- Fork, Question, Carries and Taken only (not its Findings): /home/ivan/Work/infra/tamdoma/framework/issues/chart/rewrite-sibling-check/forks/sibling-owner.md
- Related forks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/rewrite-sibling-check/forks/recording.md (Question and Carries)
- Locks: forks/signposts.md in the same chart, section Taken (1a, 3a, 4a, 5a) and the N4 late item 2026-11-14 with the operator's answer "D2 yes" in section Needs.
- Verbatim operator corrections: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant." (2026-11-12, whole session); "D1 yes any failure | D2 yes | D3 yes | D4 all as recommended" (2026-11-14T08:38:23Z; D2 approves removing `sibling_heroes` and `SIBLING_HERO_MISSING` and adding the copy review step to Selected-page rewrite).
- Live surface (HEAD of main): `.claude/workflow/orchestrator/parallel.md` section Selected-page rewrite; `.claude/skills/_shared/scripts/batch-lane.ts` (rewrite, sync); `.claude/skills/_shared/scripts/batch-size-fit.ts` (siblingHeroes, rewriteBatchItems); `.claude/skills/_shared/scripts/unit-outcomes.ts` (revisionsMatch, unitStatus); `.claude/skills/write-review-copy/` (SKILL.md, subroutines/lanes/website.md, scripts/check-review-edit.ts); `.claude/skills/write-batch/SKILL.md`; `.claude/skills/write-content/subroutines/prep/init-manifest.md` (Rewrite Mode); the website blueprints under `.claude/workspaces/website/blueprints/` (phase content-writing-review); tests under `.claude/hooks/tests/` that read `sibling_heroes`.

## Task

Q1 is answered by the operator. Write blind notes on Q2 to Q5 of the fork, per question, using the five-part note definition in /home/ivan/.claude/skills/chart-issues/assets/questions.md section Blind peer exchange (the paragraph beginning "Each returned peer file is blind notes per question"). Name the key parts (existing behavior the leaf relies on) that need a real observation before handoff and the smallest call that observes each. Cite path and line for every repository claim.

## Return

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/rewrite-sibling-check/slots/sibling-owner-<your slot letter>.md (for example `sibling-owner-B.md`), then run:

hc send t3k "done <your slot letter>: <return path>"
