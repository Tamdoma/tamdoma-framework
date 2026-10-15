# Fork notes brief, slot B: headers owner

You are slot B. Write blind fork notes as defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section "Blind peer exchange" (the five parts per question). Your own position, not a review of anyone.

Return path (write exactly here): /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/slots/headers-owner-B.md

## Permitted context
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/INTAKE.md, Source #254 (lines 152-190) and the two operator sources after it (lines 192-198). Code is at main 3bbc65b06.
- Lock: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md Taken (all items).
- Taken in this chart, section Taken only: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/forks/remote-source-proof.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/forks/review-deploy-route.md.
- Code: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/csp/ (write-policy.ts and its callers), /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-workers-deploy/ (prep, review deploy, go-live, deploy-core.ts header and config writers), the website blueprints under /home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/website/blueprints/, and any other writer or reader of `_headers`.
- Outside: Cloudflare Workers static assets `_headers` documentation (developers.cloudflare.com), read today, with URL and date.
- Do not open forks/headers-owner.md, other slots/ files or CHART.md. Do not open any .env file.

## Question
Which step owns `_headers`, carrying the CSP, the security headers and a host-scoped preview noindex rule from prep through review and go-live?

### Carries
- One declared owner for `_headers`.
- Off route: output_dir meaning, locked by closed leaf workers-subfolder-deploy D3/D9.

## Also answer
- Every writer and reader of `_headers` today, in run order across prep, build, review deploy, bring-up and go-live, with path:line, and which one wins.
- Which hosts serve the site at each stage (workers.dev, version preview URLs, review/staging host, canonical and redirect hosts) and which must get noindex, and where each host name is known at the time the rule is written.
- Whether `_headers` rules reach responses produced or rewritten by a Worker (the review deploy's Worker-first routing, EmDash), per the Cloudflare docs.
