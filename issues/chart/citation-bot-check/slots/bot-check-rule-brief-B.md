# Fork-notes brief, slot B: citation-bot-check

You are consultant slot B. Work blind: do not read any file under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/citation-bot-check/forks/` or any `*-A.md` / `*-merged.md` in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/citation-bot-check/slots/`. Do not edit code or issue files other than your return file.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Context

- Repo: /home/ivan/Work/infra/tamdoma/framework (HEAD main).
- Intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/citation-bot-check/INTAKE.md` (#310 verbatim, operator words).
- Live surface: `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (`BOT_CHECK_TOKENS`, `citationRejection`), `scripts/probe-source.ts`, `subroutines/discovery/search-pools-citations.md` step 7, `subroutines/finalize/build-pools-file.md`, `test/build-pools.test.ts` describe "probe-gated citation rejection".
- Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.
- Note definition: section "Blind peer exchange" in `/home/ivan/.claude/skills/chart-issues/assets/questions.md` (five parts per question).

## Fork bot-check-rule (#310)

Q1. Which fetched-title tokens should the citation gate add: only the observed "checking your browser", or a wider set of known interstitial titles?

Q2. Where does the one bot-check rule live so the worker instructions and the build cannot drift: two copies plus an agreement test, or one code definition the worker reaches through the probe output or the build halt?

Carries:
- Map lock (A,B): add the observed token and keep title-substring semantics; one rule definition for code and worker doc; proof through the real build CLI with an observations fixture plus a false-positive boundary case; no outside calls.
- Recorded-output rule applies only where a criterion is proven through the model stage.
- Standing design: writer and checker share one rule definition; a kept second copy says why and has an agreement test.

## Return

Write your notes to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/citation-bot-check/slots/bot-check-rule-B.md`, five parts per question. Keep it compact.
