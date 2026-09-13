# Brief: astro-assembly-and-seo

## What
Make assembly join on slug, mandate typed nav, and move JSON-LD, robots.txt, 404 canonical and CSP into declared phase outputs.

## Why
Intake A93, A96, A94, A104-A107. Assembly joined pages by position and silently dropped keys; typed nav templates exist but nothing requires them; JSON-LD, robots.txt and the 404 rule were blueprint prose that never ran; the 404 layout emitted a canonical alongside noindex; CSP was re-derived at deploy; `spa_mode` was an operator input.

## Done-criteria
1. The `dev-assemble-batch` skill (landed by batch-skills) joins content to templates on page slug and lists every unrendered key in its log; a fixture with one unmatched key fails.
2. `component-build` mandates the typed header and mobile nav kit templates and `test-verify/subroutines/verify/component-coverage.md` greps the typed-nav markers.
3. Phase YAML in `local-business-website.md` declares JSON-LD (from schema-recommendations), `public/robots.txt` with the Sitemap line, and the 404 noindex rule as outputs of `finalize/page-assembly-finalize.md`; the prose paragraphs at LBW:936-941 are removed.
4. Kit `BaseLayout` suppresses canonical and `og:url` when `noIndex` is set; robots meta lives only in the layout.
5. `arch-create-analytics-config` decides CSP posture once and writes the header set to `analytics-config.yaml`; `dev-cf-workers-deploy/prep/emit-deploy-config` copies it. `spa_mode` is derived from `astro.config.mjs` (ClientRouter present) in `prep/analyze-requirements.md` and removed as an input.
6. A `deployment-intake` step writes `deploy-accounts.yaml` and `infrastructure/deploy.yaml` from operator answers before build phases start.
7. hooks:verify and the dev-build-astro fixture tests pass.
