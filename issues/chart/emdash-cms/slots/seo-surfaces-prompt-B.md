Charting round, fork seo-surfaces, slot B. Work independently. Do not read other slots' files for this fork.

Read:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/INTAKE.md (operator text verbatim) and /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/CHART.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/seo-surfaces.md (Question, carries, findings)
- Taken sections of /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/runtime-shape.md (including the attach-point revision), deploy-runtime.md, content-model.md, content-authority.md, verification.md, editor-access.md
- Operator field reports: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/emdash-extension-pitfalls.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/emdash-big-picture-pitfalls.md (section 2 and 3)
- Framework: .claude/skills/dev-build-astro/kit/pattern-sitemap-finalizer.cjs, kit/pattern-astro-config-template.mjs, the redirect-continuity extension (.claude/workflow extensions, extension.yaml:47 writes website/public/_redirects), schema/JSON-LD generation in dev-build-astro, any _headers or CSP the kit ships
- EmDash 1.0.1 source and docs: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c3ccb36d-3d7d-4981-ab36-6386596d029a/scratchpad/em/repo (guides/seo.mdx, redirects, sitemap and robots routes)

Locks, recorded 2026-09-29:
- Live pages with EmDash's Cloudflare cache. One Worker. The extension runs after client review and before go-live. SEO audit, SEO fixes and URL indexing run on the EmDash site after go-live.
- Every page and family is an EmDash entry. Per-page meta is each entry's SEO panel (content-model 2a). Clients get the Editor role; native settings (including default SEO) stay agency-managed.
- Post-import framework content fixes go through the content-authority REST path; code fixes go through Builds.
- The verification gates sitemap-shape, schema-conformance and nav-closure rerun on the crawl.
- Operator simplicity constraint, verbatim: "just need to make sure this is not complex and doesn't start increasing complexity, costs or speed. Need an elegant solution for this."

Questions:
1. Who owns sitemap.xml and robots.txt on an EmDash site: EmDash's own routes (check the homepage-missing report #3426 against 1.0.1 source), the framework finalizer, or a kit route? What must url-indexing (dev-index-urls, index-from-sitemap) read?
2. Redirects and headers: do public/_redirects and public/_headers apply to Worker-rendered responses? Where do redirect-continuity's redirects and the security headers live, and does EmDash's redirect admin (and its auto-redirect on slug change) replace or join them?
3. Per-page SEO: should client editors be able to change titles, meta descriptions, canonical and noindex in each entry's SEO panel (field report: hasSeo on by default lets clients edit metas from day one)? And what does the editor toolbar or admin need from CSP?

Deliver at most 3 options per question with a recommendation, pitfalls with file:line or doc evidence, and external operations named. Plain language, under 700 words. Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/slots/seo-surfaces-B.md, then print "seo-surfaces-B finished".
