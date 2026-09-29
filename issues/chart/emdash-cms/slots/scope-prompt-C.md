Charting round, fork scope, slot C. Work independently. Do not read other slots' files for this fork.

Read:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/INTAKE.md (operator text verbatim, including "It doesn't contain the ecommerce aspect in the first iteration, so products and selling is usually done with Shopify or something else." and the landing-pages note "clients oftentimes want to change or add their stuff inside. But this should also only be an extension, not a rule.") and /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/CHART.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/scope.md, and the Taken sections of runtime-shape.md, content-model.md, content-authority.md, editor-access.md and seo-surfaces.md
- Blueprints: /home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/website/blueprints/ecommerce-website.md, national-brand-website.md, local-business-website.md, /home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md, and the IA and entity skills they call (arch-create-ia, arch-define-entity) for how products, blog posts and families are modeled in src/data
- EmDash 1.0.1 source and docs: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c3ccb36d-3d7d-4981-ab36-6386596d029a/scratchpad/em/repo (collections, taxonomies, blog template, seed files)

Operator simplicity constraint, verbatim: "just need to make sure this is not complex and doesn't start increasing complexity, costs or speed. Need an elegant solution for this."

Questions:
1. Ecommerce blueprint: which content moves to EmDash and which stays out? Look at how the ecommerce build represents products, categories, prices and cart or checkout links today. Does product copy (descriptions, images) become editable in EmDash while price, stock and checkout stay with the shop platform, or do products stay entirely out? Name the drift risk when the same product lives in two systems.
2. Blog: does every EmDash site get a blog collection even when the approved IA has none? Consider that the conversion is deterministic from src/data, the sitemap, templates and the verification crawl, and what the client does when they later want a blog.
3. Advertising landing page: anything different for a one-page or few-page site (collections, forms, tracking parameters, cost of a Worker plus D1 plus R2 per landing page, many landing pages per client)?

Deliver at most 3 options per question with a recommendation and pitfalls with file:line or doc evidence. Plain language, under 500 words. Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/slots/scope-C.md, then print "scope-C finished".
