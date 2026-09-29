Charting round, fork landing-hub, slot C. Work independently. Do not read other slots' files for this fork.

Read:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/INTAKE.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/CHART.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/landing-hub.md, and the Taken sections of landing-fleet.md, scope.md, runtime-shape.md, deploy-runtime.md, content-authority.md, verification.md, editor-access.md and seo-surfaces.md
- /home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md (named workspace, per-project deliverables, design system, components, variants, forms, analytics apply, deploy phases), and the skills it calls for landing builds and analytics (dev-build-astro landing routes, arch-create-analytics-config, dev-cf-workers-deploy)
- The extension mechanism: /home/ivan/Work/infra/tamdoma/framework/issues/chart/extension-routing/ (how an extension phase attaches, if present)
- EmDash 1.0.1 source and docs: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c3ccb36d-3d7d-4981-ab36-6386596d029a/scratchpad/em/repo (content create API, schema create, seed on a live site, redirects)

Operator, verbatim: "3a - but remember that we can be running multiple landing pages at the same time for different offers. They all need to be editable by EmDash" and the landing-fleet answer "1b | 2a | 3a" (one EmDash site per client for all its offers, one landing domain, each offer at /{offer-slug}).
Operator simplicity constraint, verbatim: "just need to make sure this is not complex and doesn't start increasing complexity, costs or speed. Need an elegant solution for this."

Questions:
1. First offer vs later offer: how does the blueprint know an offer joins an existing client EmDash site, and what does the add-offer path run (code merge into the client repo, Builds deploy, schema and entry creation through REST, compare of the new offer only, publish), without touching running offers or reimporting? Where does the client landing repo live relative to the named workspace?
2. Offer isolation in one Astro codebase: per-offer design tokens, fonts, CSS, components, routes, variants and variant manifest. The smallest convention that stops clashes and keeps each offer's approved look byte-comparable.
3. Shared per client vs per offer: legal pages, forms.yaml and provider keys, analytics container and conversion events, consent, sitemap, landing domain, ad URLs, and what a client with both a website and landing offers gets (same EmDash site or separate).

Deliver at most 3 options per question with a recommendation and pitfalls with file:line or doc evidence. Plain language, under 550 words. Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/slots/landing-hub-C.md, then print "landing-hub-C finished".
