# Intake: hsts-header

## Scope

Destination: a framework-built static site serves `Strict-Transport-Security` from its generated `_headers`, so the framework's own technical SEO audit no longer rates every URL as an HSTS error (#329). Part of the autopilot handed list (#313-#341). The chart's opening map confirms or regroups.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#329
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT


A new set of issues was pulled. Give me the overview of all of them and What they are all about and if we already tackled them, remove all the issues that were already tackled in the recent merges. Then I will decide whether we go to autopilot mode.

Let's do everything. Continue using slot b and slot c consultants. Do it all on autopilot.

bring them back
it's a must

And consult with them across all charts.

## Source: Tamdoma/tamdoma-framework#329

# Generated _headers has no Strict-Transport-Security, so the framework technical SEO audit rates every URL of a built site as an HSTS error

Source: Tamdoma/tamdoma-framework#329
URL: https://github.com/Tamdoma/tamdoma-framework/issues/329

Origin repo: MDConsultingNY/lily-oak-wellness-spa

Unverified intake.

## Observation

A website built and deployed by the framework (dev-build-astro, then dev-cf-workers-deploy to Workers static assets, then go-live) serves no `Strict-Transport-Security` header. The framework's own technical SEO audit (technical-seo-audit blueprint, seo-analysis phase run by `test-audit-technical-seo`) then reported 140 HSTS errors, one per internal URL (46 HTML pages, images, fonts, JS, CSS, sitemap). A live `curl` against the custom domain confirmed the header is absent. The other baseline headers (CSP, X-Content-Type-Options, Referrer-Policy, X-Frame-Options) are present.

## Location

- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` (`BASELINE_HEADERS`, lines 54-59), the single author of a project's `public/_headers`
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` (line 108 severity, line 169 fixability)
- `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` (HSTS section after "Other Security Headers")

## Reproduction

1. Build a website with dev-build-astro so `write-policy.ts` compiles `public/_headers`.
2. Deploy and go live with dev-cf-workers-deploy.
3. Run the technical-seo-audit blueprint through seo-analysis.
4. Every internal URL gets a `security-header` error for missing HSTS.

Seen once, on every URL of one site. Deterministic given the baseline list.

## Expected behavior

The generated `_headers` baseline includes HSTS (for example `Strict-Transport-Security: max-age=31536000; includeSubDomains`, without `preload`), so a framework-built site passes the framework's own audit without a manual fix.

## Urgency

Every framework-built static site ships without HSTS and fails its own audit with one error per URL. Workaround: add the header per project through analytics-config `security.headers` (the writer merges extra headers) or enable HSTS in the Cloudflare zone.

## Suspected cause

`write-policy.ts` documents itself as "the single author of the whole _headers file" and its `BASELINE_HEADERS` list holds only X-Content-Type-Options, Referrer-Policy and X-Frame-Options. The build guide `csp-security-guide.md` shows HSTS only as SSR middleware code (`response.headers.set(...)`), which never runs for a static Workers-assets site, so no step adds HSTS for static builds. The triage table (line 108) rates missing HSTS as `error` and (line 169) as auto-fixable "using exact framework/config values", so the audit expects a framework default that the writer does not produce.
Whose view: both (reporter observed, agent traced the files).
Files read: `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`, `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`, `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`, `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`, the site's generated `public/_headers`. These are the installed copies in the consumer repo, not the framework source repo.
Not inspected: whether `preload` or `includeSubDomains` is acceptable for every deploy target; `media-worker.mjs` worker-first responses, which `_headers` does not cover.
Related reports: none found (searched Tamdoma/tamdoma-framework, all states, "HSTS header" limit 5, and the filing account's reports since 2026-10-18 limit 20).
