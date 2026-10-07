# docs-identity brief (Round 20)

Framework HEAD 09f8b8047, 2026-10-06. Write your view blind to issues/chart/analytics-setup/slots/docs-identity-B.md. Do not read docs-identity-A.md.

## Intake
- #150 issues/seeds/150-*.md: context7 connector resolves gtm -> /gtm-api/docs, ga4 -> /jeffersongoncalves/laravel-ga4, tailwindcss -> /jamiebuilds/tailwindcss-animate, @astrojs/sitemap -> /ekalinin/sitemap.js, and records them as evidence. Seed asks for pinned IDs or rejection.

## Live observation (A, 2026-10-06, unauthenticated GET /api/v2/libs/search)
- libraryName=tailwindcss: first result /jamiebuilds/tailwindcss-animate; /tailwindlabs/* not in top 4. Results carry id, title, description, stars, trustScore, benchmarkScore, versions.
- libraryName=gtm: nuxt-gtm, react-gtm-module, laravel-gtm. No Google source.
- libraryName=astro: /withastro/docs first, /withastro/astro third.
- node_modules/astro/package.json repository: git+https://github.com/withastro/astro.git (directory packages/astro). tailwindcss is not installed in the framework repo.

## Question
How does a lookup get the right library for the exact installed package, or the official source for non-package products (GTM, GA4, Clarity), without a hardcoded ID table? What happens to a wrong match?

## Carries
- Standing lens: issues/chart/composition-contract/forks/shape-acceptance.md Taken (scripts check function, agent judges form). Operator 2026-10-06 (surfaces Round 16): nothing hardcoded, newer models need less deterministic scripting.
- Related HEAD: _shared/subroutines/connectors/context7.md:15-71 (search, first result whose versions contain the request else first result, primary URL fallback, DOCS_UNAVAILABLE warns and continues), callers: arch-create-analytics-config api/fetch-docs.md:54-95,162-165, dev-build-astro environment-check.md, plugin-dependency-setup.md, component-build.md, whole-skill-default.md, dev-cf-workers-deploy SKILL.md, dev-assemble-batch SKILL.md.

## Ask
Inspect HEAD. Answer: (1) what identity facts are available without a table (installed package.json name/repository/version, official doc URLs, context7 result metadata); (2) who chooses among candidates, the script or the calling agent, and what the function check is; (3) what a rejected or absent match produces (evidence vs unavailable), and how evidence tables avoid listing rejected sources. 2-3 options, one recommended, with later failure modes. Cite file:line and context7 API docs.
