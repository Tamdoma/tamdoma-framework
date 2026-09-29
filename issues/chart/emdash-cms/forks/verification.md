# Verification

## Question
Q1. Which static checks that read `dist` HTML get a crawl-based replacement, and which stay on the static build before conversion?
Q2. What proves conversion: page-by-page diff against the archived static dist, imported text must appear in static HTML, cache headers and tags per page, edit-publish-purge on the deployed site?

### Carries
- Locks: runtime-shape Taken (`runtime-shape.md`): 1a EmDash cache, 2a deterministic conversion, 3a after `deployment-bringup`, 4a OAuth first admin, src/data truth until import then EmDash.
- Operator 2026-09-29 corrections, verbatim in `../INTAKE.md`.

## Findings
- 16 gates read dist HTML (verification-gates.json, build-verify.md:137, verify-page-map.js:34).
- The local EmDash database used for filling is the verify database (C).
- B rebuttal: name the affected checks, source invariants still matter.
- Cache purge only works with `Astro.cache.set` plus explicit `routeRules` per page (C R3).
