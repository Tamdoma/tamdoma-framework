Charting round, fork content-authority, slot B. Work independently. Do not read other slots' files for this fork.

Read:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/INTAKE.md (operator text verbatim)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/CHART.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/content-authority.md (Question, carries, findings)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/runtime-shape.md and forks/deploy-runtime.md (Taken sections and the attach-point revision)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/content-model.md (Taken)
- EmDash 1.0.1 source and docs: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c3ccb36d-3d7d-4981-ab36-6386596d029a/scratchpad/em/repo

Locks, recorded 2026-09-29:
- src/data is the source of truth until import. After import, EmDash is truth, and nothing syncs back.
- The extension attaches after client review, before go-live. Review repairs write src/data before import.
- After go-live the tail runs seo-audit-offer, seo-audit-call, seo-fix-call (invokes .claude/workspaces/website/blueprints/technical-seo-fix.md, which runs dev-build-astro targeted/apply-change on project files), then url-indexing. Advertising-landing-page ends at go-live.
- Operator simplicity constraint, verbatim: "just need to make sure this is not complex and doesn't start increasing complexity, costs or speed. Need an elegant solution for this."

Question: on an EmDash site, how do framework writes after import reach content? The first concrete case is technical-seo-fix: page-title, meta-description, h1, h2, image-alt and internal-link fixes (.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md Astro Remediation Mapping) target content, but src/data edits no longer reach an EmDash page. Also name any other framework phase or skill that writes website content after import.

Facts A found, verify them yourself: `emdash content update` requires `--rev` and rejects unseen changes, auto-publishes unless `--draft`, and respects edit locks (packages/core/src/cli/commands/content.ts:215-270, api/handlers/content.ts:1447-1530). Entry SEO is a separate `seo` body field (api/handlers/content.ts:1168-1199). Check whether the CLI can write it.

Deliver at most 3 options with a recommendation, pitfalls with file:line or doc evidence, and the external operations the leaf would call. Plain language, under 600 words. Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/slots/content-authority-B.md, then print "content-authority-B finished".
