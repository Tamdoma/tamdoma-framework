Charting round, fork landing-fleet, slot C. Work independently. Do not read other slots' files for this fork.

Read:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/INTAKE.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/CHART.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/landing-fleet.md, and the Taken sections of scope.md, runtime-shape.md, deploy-runtime.md, editor-access.md, seo-surfaces.md and media.md
- /home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md (per-project deliverables, deploy phases, domains, variants, analytics apply) and /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-workers-deploy/ (how a project maps to a Worker, repo and custom domain)
- EmDash 1.0.1 source and docs: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c3ccb36d-3d7d-4981-ab36-6386596d029a/scratchpad/em/repo (multi-site, multiple hostnames, collections, per-entry routes, users)
- Cloudflare limits and pricing for Workers, D1, R2, cron triggers, Access and custom domains (cite URLs)

Operator, verbatim: "3a - but remember that we can be running multiple landing pages at the same time for different offers. They all need to be editable by EmDash"
Operator simplicity constraint, verbatim: "just need to make sure this is not complex and doesn't start increasing complexity, costs or speed. Need an elegant solution for this."

Questions:
1. Does each concurrent offer get its own EmDash site (own admin, login, Access gate, per-site OAuth app, D1, R2, cron, as the Taken forks set per site), or does one EmDash site per client host all offers? For the shared case, say how offers map to domains or paths, how a new offer is added after the first import (content-authority update mode is for fixes), and what happens to each offer's analytics, forms, legal pages and variants. For the separate case, count the per-offer human steps and costs.
2. Account plan and per-offer cost at 3, 10 and 30 concurrent offers across clients. What happens when an offer ends (unpublish, redirect, delete, keep data)?

Deliver at most 3 options per question with a recommendation and pitfalls with file:line or doc evidence. Plain language, under 500 words. Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/slots/landing-fleet-C.md, then print "landing-fleet-C finished".
