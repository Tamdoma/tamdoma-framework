# Fresh-clone SITE source

## Question

Q1: When someone clones a kit-built site and runs a production build with no SITE or CF_PAGES_URL set, what should happen: keep the halt with a message that says how to supply SITE, or commit the production URL in a URL-only `.env.production` that the build reads?

### Carries

- forks/check-strictness.md, forks/existing-site-upgrade.md (taken).
- Operator: 3b, one chart, #422 is the second leaf, after #421.
- Map positions: keep halt + actionable message (C); committed URL-only `.env.production` replacing the `.env` writer, only if clone builds with no input are wanted (B); `.env.development` fallback rejected by all (ships localhost canonicals).
- Cost noted by A and C: any text change to `pattern-site-url.cjs` makes every downstream byte-equal copy stale under Check 27.
- Open probe (B): static Workers preview trigger creation (dev-cf-workers-deploy/scripts/deploy-core.ts:3246) shows no SITE-setting call in the inspected block.

## Findings

Full notes: slots/fresh-clone-site-source-{A,B,C}.md, merged in slots/fresh-clone-site-source-merged.md, rebuttals slots/fresh-clone-site-source-rebuttal-{B,C}.md.

- Static Workers preview trigger gets no SITE: dev-cf-workers-deploy/scripts/deploy-core.ts:3245 sets SITE on production only, :3246 creates the preview trigger with no variable call; Workers Builds default variables include neither SITE nor CF_PAGES_URL (developers.cloudflare.com/workers/ci-cd/builds/configuration/#default-variables, 2026-10-27). (A,B,C) Not proven on a live build.
- EmDash covered (deploy-core.ts:2943, :3044, :3639) and deletes preview triggers (:2932). Pages skill uploads prebuilt output. (B,C)
- B probe, Vite 8.3.2 + unchanged resolver: committed `.env.production` beats generic `.env` SITE; process SITE and CF_PAGES_URL override it; development mode still gets localhost; no source still halts. (B)
- C dissent kept: rejects the committed file until the existing-site value source and the domain-change owner are named; wants preview SITE decided separately. Both were stated as costs in the round.

Q2: What SITE should static Workers preview builds use?

- Door check, 2026-10-27, Q2 preview noindex (A): `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:71` (`WORKERS_DEV_RULE = 'https://:version.:subdomain.workers.dev/*'`) and `:448` (`X-Robots-Tag: noindex`) write the noindex rule into every static site's `public/_headers`. Probe P-headers, 2026-10-16 ([record](../../workers-deploy-run/forks/headers-owner.md)), observed it on the workers.dev host and a version URL. Static previews on `*.workers.dev` are noindex, so a production canonical on a preview is not indexed there. Limits: custom-domain previews are not covered; the probe did not exercise a branch-alias preview host, which the `:version.:subdomain` pattern also matches by shape.

## Taken

2026-10-27, operator: "1a | 2a"

Q1 (1a): commit a URL-only `.env.production` (`SITE=<canonical URL>`). Setup writes it from the handoff `site_url` instead of writing SITE to the gitignored `.env`. Process SITE and CF_PAGES_URL keep precedence; no source still halts `SITE_URL_MISSING`; helper bytes unchanged. Binding avoidance mechanisms: a check rejects any key other than SITE in `.env.production`; `.env.production` is whitelisted in `pattern-gitignore`; the migrator writes the file only from an approved canonical value and never from its injected localhost, otherwise the halt stays. Accepted costs: a domain change edits one committed line; existing sites gain the file at their next upgrade when the value is supplied. Foreclosed: halt with remedy message, `.env.development` fallback, deriving the URL from repo metadata.

Q2 (2a): static previews use the production canonical URL, which the committed file supplies with no deploy-code change. Accepted cost: preview sitemaps and canonicals name the production host. Before handoff the door checks whether static Workers preview URLs are served noindex. Foreclosed: deferring previews.
