Charting round, fork verification, slot B. Work independently. Do not read other slots' files for this fork.

Read:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/INTAKE.md (operator text verbatim) and /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/CHART.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/verification.md (Question, carries, findings)
- Taken sections of /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/runtime-shape.md (including the attach-point revision), deploy-runtime.md, content-model.md, content-authority.md
- Framework: .claude/skills/dev-build-astro/verification-gates.json (16 gates, 10 read dist: default-404, data-granularity, markdown-leak-dist, h1-meta-content, sitemap-shape, page-map, archetype-intent, consent-lifecycle, analytics-id-presence, script-execution), subroutines/phases/build-verify.md, verification-gates.md
- EmDash 1.0.1 source and docs: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c3ccb36d-3d7d-4981-ab36-6386596d029a/scratchpad/em/repo

Locks, recorded 2026-09-29:
- The extension attaches after client review and before go-live. All 16 gates already passed on the static build, client review ran on the static site, and analytics was applied before the extension.
- Conversion is a deterministic script from src/data. It fills a local EmDash database, compares every page against the static version, then emdash site export / site import into the deployed site. Imported text missing from the static HTML fails the run.
- Live pages with EmDash's Cloudflare cache: cacheCloudflare(), explicit routeRules, Astro.cache.set(cacheHint) on each page.
- Operator simplicity constraint, verbatim: "just need to make sure this is not complex and doesn't start increasing complexity, costs or speed. Need an elegant solution for this."

Questions:
1. What proves the EmDash version matches the approved static site? Name the comparison (what is compared, normalized how, what may differ), and how the local EmDash site is run to fill and crawl it. The latter was Fog: "Local EmDash preview command for filling and crawling". Name the real command from the EmDash docs or source.
2. Which of the 16 gates re-run against the EmDash output, which are covered by the comparison, and which are dropped? What first-boot checks run on the deployed site after site import (import audit, cache tags and purge, draft vs published, booleans, Markdown-to-Portable-Text losses)?

Deliver at most 3 options per question with a recommendation, pitfalls with file:line or doc evidence, and the external operations named. Plain language, under 700 words. Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/slots/verification-B.md, then print "verification-B finished".
