# SEO surfaces

## Question
Q1. Who owns sitemap and robots.txt: EmDash (homepage missing from its sitemap, #3426) or the framework's finalizer?
Q2. Do `_redirects` and `_headers` still apply under a Worker with `main`, or do redirects move to EmDash's redirect admin?
Q3. What CSP change does the editor toolbar need?

### Carries
- Locks: runtime-shape Taken (`runtime-shape.md`): 1a EmDash cache, 2a deterministic conversion, 3a after `deployment-bringup`, 4a OAuth first admin, src/data truth until import then EmDash.
- Operator 2026-09-29 corrections, verbatim in `../INTAKE.md`.

## Findings
- Redirect-continuity extension writes `website/public/_redirects` for a static site (extension.yaml:47).
- `kit/pattern-sitemap-finalizer.cjs` owns the sitemap today.
