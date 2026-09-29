Charting round, fork landing-multi-offer, slot C. Work independently. Do not read other slots' files for this fork.

Read:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/INTAKE.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/CHART.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/landing-multi-offer.md (Question and Carries only), and the Taken sections of landing-fleet.md, landing-hub.md and scope.md
- Workflow: /home/ivan/Work/infra/tamdoma/framework/.claude/workflow/orchestrator/ (workspace-activation.md, state-and-modes.md, blueprint-call.md, input-resolution.md, extension-composition.md) for how a named workspace holds state, how a blueprint walk starts, ends and could start again, and how `[project]` is resolved
- /home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-workers-deploy/ (prep resolve-deploy-target, deploy.yaml, bringup, go-live), /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-astro/ landing routes, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-create-analytics-config/ apply

Operator, verbatim: " 1a - but this should be done even in the non-EmDash landing page builds. Does this already exist or not?" (1a = a later offer joins the client's existing landing site: one client repo, one [project] per offer, join-mode deploy with no new Worker or domain.)
Operator simplicity constraint, verbatim: "just need to make sure this is not complex and doesn't start increasing complexity, costs or speed. Need an elegant solution for this."

Questions:
1. Confirm or refute with file:line: does any path today let a second landing offer join an already deployed landing site (same repo, Worker, domain)? What happens today if a second offer is run in the same landing workspace?
2. How does a second offer's walk start in a workspace whose first walk finished: per-offer walk state inside one workspace, one workspace per offer sharing a deploy target, or another shape? Name the smallest workflow change.
3. Static join: how does a new offer enter the one Astro project and Worker (offer folders, routes `/<slug>` and `/<slug>/v/<variant>`, shared legal pages, forms.yaml merge, analytics add-without-removing), and what proves running offers' built output is unchanged (for example, a before/after compare of the other offers' dist files)?
4. Existing standalone landing projects: move into a client site, or leave them? Is static multi-offer its own issue that the EmDash join depends on?

Deliver at most 3 options per question with a recommendation and pitfalls with file:line evidence. Plain language, under 550 words. Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/slots/landing-multi-offer-C.md, then print "landing-multi-offer-C finished".
