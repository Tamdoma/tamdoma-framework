# Fork notes brief: recording (rewrite-sibling-check, #617)

You are a consultant slot; your letter is in the one-line prompt. Work alone; do not read other slots' notes or A's draft.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when you read process text. Do not read `.env` files or any token value.

## Permitted context

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/rewrite-sibling-check/INTAKE.md
- Fork, Question and Carries only (not Findings): /home/ivan/Work/infra/tamdoma/framework/issues/chart/rewrite-sibling-check/forks/recording.md
- Related fork, Taken only: /home/ivan/Work/infra/tamdoma/framework/issues/chart/rewrite-sibling-check/forks/sibling-owner.md
- Locks: forks/signposts.md section Taken (3a, 5a) and section Needs (N1 supplied and its resolution lines). Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md, the bullet beginning "A proof with a model or outside stage".
- Verbatim operator corrections: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant." (2026-11-12); "n1 - yes, just make sure to use opus 5.5 medium for that testing. Look at how custom models works in akrogon for specific issues. You can also use claude -p, but I'd rather you used claude opus 5.5 medium for that entire issue" (2026-11-12); "D2 yes" (2026-11-14).
- Live surface: `.claude/hooks/tests/fixtures/client-voice-spine/` (website/README.md, website/rewrite/, review/website/, ecommerce/, local/recording/, scripts/capture-website.ts), `.claude/hooks/tests/client-voice-spine.test.ts`, `.claude/hooks/tests/website-rewrite.test.ts`, `.claude/hooks/tests/batch-lane-rewrite.test.ts`, `.claude/hooks/tests/output-dir-identity.test.ts`.

## Task

Write blind notes on Q1 to Q3 per question, using the five-part note definition in /home/ivan/.claude/skills/chart-issues/assets/questions.md section Blind peer exchange (the paragraph beginning "Each returned peer file is blind notes per question"). For any paid capture you pick, name the exact command, the sessions it starts with their pins, a run limit, and the smallest free observation that must pass before it runs. Run no paid call. Cite path and line for every repository claim.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/rewrite-sibling-check/slots/recording-<your slot letter>.md, then run:

hc send t3k "done <your slot letter>: <return path>"
