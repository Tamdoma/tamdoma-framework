# Fork brief: form-uploads / declaration

You are slot B or C, named in the one-line prompt. Slot A (pane wA:pMT) runs the chart. Work blind: do not read slot A's notes, the fork's Findings section, any `declaration-*` file other than this brief, or the other slot's return. Do not edit any repository file. Write only your return file.

## Permitted context

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/INTAKE.md (#111 with the working prototype, F8 on contracts, operator notes, agent findings)
- Taken in this chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/forks/botpoison-csp.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/forks/deploy-shape.md, section "Taken" in each
- Locks and related forks, read as needed:
  - /home/ivan/Work/infra/tamdoma/framework/issues/closed/forms-declaration-route/forms-declaration-route/design.md (forms.yaml single writer, finalize route)
  - /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/forks/storage-abuse.md, review-composition.md, emdash-scope.md (Question and Carries only)
- Live code: /home/ivan/Work/infra/tamdoma/framework at main, starting with .claude/skills/_shared/schemas/forms-config.md, .claude/skills/_shared/libraries/formspark/INDEX.md, .claude/skills/_shared/subroutines/forms/formspark.md, .claude/skills/dev-build-astro/subroutines/phases/page-assembly.md, .claude/skills/_shared/libraries/csp/scripts/write-policy.ts and the dev-cf-workers-deploy data schemas (project-deploy, deploy-handoff)
- Outside sources you find yourself (Formspark file-upload docs, HTML form encoding). Give URL and date.

## Current question

Q1: Where is a file field declared (forms-config field, version bump) and which build step reads it, given page-assembly passes no field_mapping today?

Q2: How does the deploy skill learn that a site has uploads: a `worker.uploads` entry in project-deploy.yaml, or a manifest the build emits from the declaration, keeping one authoritative source? The bucket name defaults to `<worker.name>-uploads`.

### Carries
- forms.yaml has a single writer (finalize route, see the lock above). Page batches never write it.
- The Formspark `named-inputs` rule needs a file-picker exception: the prototype's picker has no `name`, so no file bytes reach Formspark.
- deploy-shape Taken 2026-10-15 "1a |": the deploy capability turns on only for sites whose forms declare a file field, and an upload declaration contributes `connect-src 'self'`.

### Verbatim operator notes
- 2026-10-01: "Let's chart everything that we need to chart. Use slot B conusltant (exists)."
- 2026-10-15: "I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster."
- 2026-10-15 on botpoison-csp: "1a | 2a |". On deploy-shape: "1a |".

## Task

Return blind notes per question in the five parts defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section "Blind peer exchange" (pick with reason and cost, each rejected option with reason, evidence with tier, source and date, pitfalls with what removes each, questions the fork does not ask). Trace the path from the business intake (who says "this form takes drawings") to the emitted form markup, the CSP contribution and the deploy config, and name every file that would change. Keep it short.

## Return path

- Slot B writes: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/slots/declaration-B.md
- Slot C writes: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/slots/declaration-C.md

Write the whole file in one go when you finish. An empty or partial file reads as unfinished.
