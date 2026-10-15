# Fork brief: form-uploads / deploy-shape

You are slot B or C, named in the one-line prompt. Slot A (pane wA:pMT) runs the chart. Work blind: do not read slot A's notes, the fork's Findings section, any `deploy-shape-*` file other than this brief, or the other slot's return. Do not edit any repository file. Write only your return file.

## Permitted context

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/INTAKE.md (#111 with the working prototype, #246, operator notes, agent findings)
- Taken in this chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/forks/botpoison-csp.md section "Taken"
- Locks and related forks, read as needed:
  - /home/ivan/Work/infra/tamdoma/framework/issues/closed/emdash-cms/emdash-runtime/emdash-deploy-profile/design.md section "deploy-runtime" (runtime static|emdash lock)
  - /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/forks/review-composition.md, declaration.md, storage-abuse.md, emdash-scope.md (Question and Carries only)
  - /home/ivan/Work/infra/tamdoma/framework/issues/chart/video-range/forks/media-delivery.md (Question and Carries only). It may also want a Worker on static sites after go-live.
  - /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/CHART.md (owns review deploy and header persistence)
- Live code: /home/ivan/Work/infra/tamdoma/framework at main, starting with .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts, .claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts, .claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs and .claude/skills/_shared/libraries/cf-workers-deploy/index.ts
- Outside sources you find yourself (Cloudflare Workers static assets, routes and custom domains, R2 bindings, Workers Builds). Give URL and date.

## Current question

Q1: Does the upload handler live in the site Worker through an explicit deploy capability, or in a separately deployed upload Worker?

### Carries
- emdash deploy 1a: `runtime: static|emdash` in the existing skill, static default unchanged, separate deploy skill foreclosed.
- Static deploy today proves no Worker at go-live (`main_absent`, `assets_binding_absent`). Review mode sets the Lens wrapper as `main` with `run_worker_first`.
- Upload links are written into a hidden form field and must reach Formspark. The CSP grants `connect-src 'self'` today.

### Verbatim operator notes
- 2026-10-01: "Let's chart everything that we need to chart. Use slot B conusltant (exists)."
- 2026-10-15: "I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster."
- 2026-10-15 on botpoison-csp: "1a | 2a |"

## Task

Return blind notes per question in the five parts defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section "Blind peer exchange" (pick with reason and cost, each rejected option with reason, evidence with tier, source and date, pitfalls with what removes each, questions the fork does not ask). Cover how each option behaves on the workers.dev review host, on the production custom domain, at go-live, and for sites without an upload field. Say whether the answer settles or removes the review-composition fork. Keep it short.

## Return path

- Slot B writes: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/slots/deploy-shape-B.md
- Slot C writes: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/slots/deploy-shape-C.md

Write the whole file in one go when you finish. An empty or partial file reads as unfinished.
