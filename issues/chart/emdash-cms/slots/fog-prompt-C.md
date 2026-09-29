Charting round, fog items, slot C. Work independently. Do not read other slots' files for this round.

Read:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/INTAKE.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/CHART.md (Fog section)
- The Taken sections of every fork file in /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/ (especially runtime-shape, content-model, content-authority, verification, seo-surfaces, landing-hub, landing-multi-offer, scope)
- Fog sources: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/slots/map-C.md lines around 115 (Q5) and 230 (G9)
- Operator field reports: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/emdash-extension-pitfalls.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/emdash-big-picture-pitfalls.md
- EmDash 1.0.1 source and docs: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c3ccb36d-3d7d-4981-ab36-6386596d029a/scratchpad/em/repo (query API, D1 adapter, collection listing and pagination, packages/plugins/forms, sandboxed plugin requirements)
- Framework forms: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md, .claude/skills/_shared/schemas/forms-config.md, .claude/skills/_shared/subroutines/forms/formspark.md, .claude/skills/_shared/subroutines/validation/form-integration.md
- Cloudflare D1 limits (cite URLs)

Locks: pages render live on request (runtime-shape). Forms stay in code as block components (content-model 1a, scope 3a). EmDash is the source of truth after import. Operator simplicity constraint, verbatim: "just need to make sure this is not complex and doesn't start increasing complexity, costs or speed. Need an elegant solution for this."

Questions:
1. National-brand sites with many locations (hundreds). Do D1 and EmDash query limits (bound parameters, rows per query, query count per request, pagination) break location pages, location listings, the kit sitemap route or menus? Give the real numbers from source and docs, and what size breaks. Is a material question left for the operator, or is this fixed by one rule in the brief (for example paginated listing)?
2. Forms under live pages. Does the framework's forms declaration (forms.yaml, provider key env, `form-integration` validation, action URLs) keep working when pages are server-rendered by EmDash, or does anything read `dist` or build-time HTML that no longer exists? Is `@emdash-cms/plugin-forms` a better fit, given it is sandboxed? Is a material question left for the operator?

For each question: say "no operator question, brief rule: ..." with evidence, or give at most 3 options with a recommendation. Cite file:line or doc URL. Plain language, under 450 words. Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/slots/fog-C.md, then print "fog-C finished".
