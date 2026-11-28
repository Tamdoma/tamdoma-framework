---
version: "1.0.0"
skill: test-audit-technical-seo
bindings:
  - path: libraries/severity-classification.md
  - path: libraries/crawling-indexation-guide.md
  - path: libraries/international-seo-guide.md
  - path: libraries/mobile-indexing-guide.md
  - path: libraries/on-page-elements-guide.md
  - path: libraries/schema-structured-data-guide.md
  - path: libraries/security-technical-guide.md
  - path: libraries/site-architecture-guide.md
---

# Technical SEO Quick Reference

Default-loaded context for `test-audit-technical-seo`. This quickref anchors the advertised mode set (setup, crawl, planning, validation), the kit templates, and the bound libraries.

## Modes

- **Setup mode** (`setup`): Run SEO Spider doctor-first preflight until the environment is ready or a real blocker remains.
- **Crawl mode** (`crawl`): Run the remote crawl and verify latest, manifest, and raw export artifacts.
- **Planning mode** (`planning`): Generate title tags, meta descriptions, and schema recommendations from IA deliverables.
- **Validation mode** (`validation`, `full`, `crawl-only`, `architecture-only`, `security-only`): Audit a live site or codebase for crawlability, indexation, canonicals, redirects, security, and mobile readiness.

## Kit Templates

- `kit/planning-meta-mapping-template.md` (planning output format)
- `kit/meta-mapping-template.md` (implementation mapping format)
- `kit/schema-recommendations-template.md` (schema recommendations output)
- `kit/audit-report-template.md` (findings report output)

## 80/20 Execution Checklist

For `apply-change`, validate the inputs declared by `targeted/apply-change` and follow that procedure. Use this checklist for the modes listed above.

1. **Input validation (blocking):** confirm `scope` and required inputs for the selected mode.
2. **Decide target type:** rendered URL (`connectors/browser-automation`), raw resource (honest HTTP without a browser User-Agent), or local project (Glob/Grep/Read).
3. **Run core checks:** robots/sitemap/canonicals/redirects/status codes/security headers/mobile.
4. **Schema self-containment:** Ensure every page includes the organization entity on-page in a `@graph` array; no cross-page `@id` references. Organization `@id` must be consistent (`[Home_URL]#organization`). See `subroutines/planning/schema-recommendation.md` for canonical templates.
5. **Classify findings:** use `libraries/severity-classification.md` to assign severity and verdict.
6. **Write outputs:** use kit templates and include actionable remediation steps.

## Bound Libraries

`context_loading.targets` loads the libraries mapped to the resolved route's subroutines. The whole-skill phases load all eight libraries listed in `bindings:` above; leaf routes load only their mapped subset. Use the injected libraries directly, and read any additional library needed for the selected procedure.
