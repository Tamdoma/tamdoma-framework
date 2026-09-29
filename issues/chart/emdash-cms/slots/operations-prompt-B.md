Charting round, fork operations, slot B. Work independently. Do not read other slots' files for this fork.

Read:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/INTAKE.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/CHART.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/operations.md (Question and Carries), and the Taken sections of every other fork file in /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/ (especially deploy-runtime, editor-access, media, landing-fleet, landing-hub, landing-multi-offer)
- Operator field reports: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/emdash-extension-pitfalls.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/emdash-big-picture-pitfalls.md
- EmDash 1.0.1 source and docs: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c3ccb36d-3d7d-4981-ab36-6386596d029a/scratchpad/em/repo (guides/backups.mdx, site-transfer.mdx, deployment/cloudflare.mdx, schema-evolution.mdx, reference/cli.mdx `migrate`, secrets.mdx, upgrade and release notes, cron and scheduled tasks, alert emails)
- Cloudflare D1 Time Travel and export, R2 versioning or lifecycle, Workers Builds (cite URLs)
- The framework's registry and deploy: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-workers-deploy/ (accounts registry, secrets from env)

Operator simplicity constraint, verbatim: "just need to make sure this is not complex and doesn't start increasing complexity, costs or speed. Need an elegant solution for this."

Questions:
1. Backups and restore: what actually restores an EmDash site (D1 Time Travel, D1 export, `site export`, R2 media), which of them can be restored, where `EMDASH_ENCRYPTION_KEY` and the other secrets are kept, and who runs and tests a restore after handoff? Name one restore drill that proves it.
2. Upgrades and migrations: who upgrades EmDash across client sites, how core migrations run on D1 (`emdash migrate --check`, on deploy or first request), how CLI and server versions stay pinned together, and how a bad upgrade rolls back without losing client edits made since.
3. Monitoring and alerts: what the agency watches after go-live (scheduled task, errors, alert emails, Images and D1 usage), where alerts go, and bulk-publish alert bursts.

Deliver at most 3 options per question with a recommendation and pitfalls with file:line or doc evidence. Plain language, under 550 words. Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/slots/operations-B.md, then print "operations-B finished".
