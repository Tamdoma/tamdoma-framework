# Fork brief: form-uploads / emdash-scope

You are slot B or C, named in the one-line prompt. Slot A (pane wA:pMT) runs the chart. Work blind: do not read slot A's notes, the fork's Findings section, any `emdash-scope-*` file other than this brief, or the other slot's return. Do not edit any repository file. Write only your return file.

## Permitted context

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/INTAKE.md (#111 with the working prototype)
- Taken in this chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/forks/deploy-shape.md, declaration.md, storage-abuse.md and review-composition.md, section "Taken" in each
- This fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/forks/emdash-scope.md (Question and Carries only)
- Related charts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-fit/CHART.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-live-adoption/CHART.md (scope only)
- Live code: /home/ivan/Work/infra/tamdoma/framework at main, starting with .claude/skills/dev-cf-workers-deploy/SKILL.md ("Join Mode", `offer_slug`, `join_stage`), scripts/libraries/hub-check.ts, scripts/libraries/emdash-profile.ts, scripts/deploy-core.ts (prep, join and runtime branches), scripts/libraries/halt-codes.ts, and any EmDash conversion routine you find
- Outside sources you find yourself. Give URL and date.

## Current question

Q1: Which sites get uploads now: EmDash sites, offers joined onto a hub Worker (Join Mode), and what happens when an upload site converts from static to EmDash (refused before conversion, or preserved)?

### Carries
- deploy-shape Taken: the upload capability lives in the static site Worker. EmDash renders its own `main` and MEDIA bucket (`emdash-profile.ts:93-119`), which the upload entry must not overwrite.
- declaration Taken: prep halts when `runtime: emdash` meets an upload declaration, and when a recorded `worker.uploads` matches no declaration. The bucket name stays fixed once recorded.
- storage-abuse Taken: one bucket per site with a 30-day lifecycle rule, rate limit keys include the host. A hub-joined offer would share the hub's bucket, rule and Worker request budget.
- review-composition Taken: two kit files copied to the project root and byte-checked (`UPLOAD_KIT_MISMATCH`), upload fields only in the static renderers, plain sites byte-identical.
- Build one capability, not a plugin system. Prefer refusing with a clear halt over a second code path when no site needs it yet.

### Verbatim operator notes
- 2026-10-15: "I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster."
- 2026-10-15 answers: botpoison-csp "1a | 2a |", deploy-shape "1a |", declaration "1a | 2a |", storage-abuse "1a | 2a | 3a | 4a |", review-composition "1a | 2a".

## Task

Return blind notes in the five parts defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section "Blind peer exchange" (pick with reason and cost, each rejected option with reason, evidence with tier, source and date, pitfalls with what removes each, questions the fork does not ask). For each of the three cases (EmDash site, joined offer, static-to-EmDash conversion), say what deploy does today, whether any current or planned site needs uploads there, and which halt or test enforces your pick. Keep it short.

## Return path

- Slot B writes: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/slots/emdash-scope-B.md
- Slot C writes: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/slots/emdash-scope-C.md

Write the whole file in one go when you finish. An empty or partial file reads as unfinished.
