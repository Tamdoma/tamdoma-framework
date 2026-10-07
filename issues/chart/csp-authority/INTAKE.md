# Intake: csp-authority

## Scope
Production CSP contains only origins the live site uses; review and staging origins never ship.

Botpoison/unpkg part of #175 is owned by open chart form-uploads fork botpoison-csp. Territory code M15 in the 2026-10-06 opening map (Stopsol build, release dbfc9b7db, framework HEAD 09f8b8047).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#175
- Operator: 2026-10-06 chart-issues note "I just pulled a new series of issues that were found during the project build in a consumer repo. We need to consolidate and chart them all out." Split approved 2026-10-06.

## Source: Tamdoma/tamdoma-framework#175
# Deploy CSP is copied only from analytics-config, so form/anti-bot origins are missing and staging origins ship to production

Source: Tamdoma/tamdoma-framework#175
URL: https://github.com/Tamdoma/tamdoma-framework/issues/175

Unverified intake.

## Observation
The deployed CSP has a single source: `dev-cf-workers-deploy` prep copies `security.headers` from the analytics config verbatim into `public/_headers` (`subroutines/prep/emit-deploy-config.md` step 2). That header is produced by `arch-create-analytics-config` and only knows analytics origins, which causes two problems.

1. Sources that other phases add are missing. Stopsol's contact form (from forms-declaration) loads Botpoison from `https://unpkg.com/@botpoison/browser` and calls `https://api.botpoison.com`. The analytics CSP has neither in `script-src` or `connect-src`, so the spam check would be blocked in production and the form could not submit.
2. Review and staging origins ship to production. `security.csp_hints` and the CSP header include `https://lens.tamdoma.ai`, `*.pages.dev` and `*.workers.dev` for every environment. In seo-validation, `test-audit-technical-seo` security-audit kept them in its proposed production CSP only because the analytics CSP completeness check requires every oracle entry.

The seo-validation audit wrote a correct proposed CSP (MED-001 in `deliverables/testing/seo-validation/stopsol/technical-seo-audit.md`), but nothing feeds it into prep.

## Location
Stopsol, blueprint local-business-website. Producer: `arch-create-analytics-config` (`security.headers`, `security.csp_hints`). Consumers: `dev-cf-workers-deploy` prep (`public/_headers`) and `test-audit-technical-seo` `validation/security-audit` (completeness oracle). Forms come from `dev-build-astro` forms-declaration (`deliverables/development/forms/forms.yaml`).

## Reproduction
Run a local-business-website blueprint with a Formspark + Botpoison form through seo-validation. Compare `analytics-config.yaml` `security.headers.Content-Security-Policy` with the script and fetch origins the built site uses. Found before deployment-prep on 2026-10-06.

## Expected behavior
The production CSP is assembled from every phase that adds origins (analytics, forms and anti-bot, fonts, embeds), and review and staging origins are scoped to non-production hosts.

## Urgency
High for any site with a form protected by a third-party script. The form breaks at go-live without any gate failing. Workaround: hand-add the Botpoison and form-provider origins to `security.headers` before prep, and accept the staging origins in production.

## Agent findings
- Staging origins lens.tamdoma.ai, *.pages.dev, *.workers.dev reach production; security-audit.md:149-161 forces them (A).
- Cross-cutting: Stopsol's local framework patches target release dbfc9b7db and several conflict with HEAD; leaves are designed from HEAD, never ported from the Stopsol diff (A,B).
