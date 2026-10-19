---
skill: dev-build-astro
result: FAILED
status: failed
coverage: complete
inventory:
  - /website/f3-form-marker/public/robots.txt
  - /website/f3-form-marker/public/_headers
  - /website/f3-form-marker/csp-policy.json
  - /website/f3-form-marker/.indexability-intent.json
  - /website/f3-form-marker/.page-bindings.json
  - /website/f3-form-marker/.page-map.json
  - /website/f3-form-marker/page-map-writer.cjs
  - /website/f3-form-marker/astro.config.mjs
  - /website/f3-form-marker/src/utils/section-content.ts
  - /website/f3-form-marker/dist-mpa/
local_plans:
  - finalize/page-assembly-finalize
  - phases/build-verify
  - phases/post-build-gate
---

# dev-build-astro real-site-form-marker-finalize

## Plan

chosen_plan: [finalize/page-assembly-finalize, phases/build-verify, phases/post-build-gate]
rationale: handoff phase `development-page-assembly-finalize` resolves to the `page-assembly-finalize` route, executed in array order.

## Finalize

- Step 1: manifest units home, contact both `complete`. Page assembly batches complete: 2 completed, 0 failed out of 2.
- Step 2: 404 override present: src/pages/404.astro left unchanged (BaseLayout, noIndex={true}).
- Step 5: public/robots.txt absent, written with `Sitemap: http://localhost:8143/sitemap.xml`.
- Step 6: entries collected from batch log `/.spec/development/logs/dev-assemble-batch/2026-10-18-f3-real-site-form-marker-r1-b1.md`.

```yaml
form_entries:
  - provider: formspark
    form_id: "DflCxYxDi"
    form_key: "site/contact"
    name: "Contact"
    owner: "site"
    action: "https://submit-form.com/DflCxYxDi"
    source: "/contact/"
    source_ref: "/.spec/shared/business/integrations/formspark.yaml"
    thank_you_path: "/thank-you/"
    spam_protection: botpoison
```

- Step 7: thank-you.astro and form-error.astro are project-authored and already declare `noIndex={true}`; left unchanged.
- Step 8: generate-status-pages.mjs report: written [], preserved [src/pages/thank-you.astro, src/pages/form-error.astro], skipped [], findings [`STATUS_PAGE_REPAIR:src/pages/thank-you.astro:initStatusLead:page-batch`]. Layout src/layouts/BaseLayout.astro, transport ga4-direct.
- Step 9: no schema verifier or JSON-LD write in finalize.
- Step 10: .indexability-intent.json lists /thank-you and /form-error.
- Step 11: .page-bindings.json has 5 bindings (/, /contact/, /404, /thank-you/, /form-error/). The thank-you binding carries the STATUS_PAGE_REPAIR note.
- Step 12: page-map-writer.cjs installed byte-identical (cmp ok). page-map import and `astro:build:done` hook added to astro.config.mjs.
- Step 13: kit/section-content.ts copied to src/utils/section-content.ts.

## Build verify

- Pre-build CSP: write-policy.ts with --analytics and --font-delivery (no forms.yaml exists yet). Wrote public/_headers and csp-policy.json.
- `npm run build`: exit 0, 5 pages (/, /404, /contact, /form-error, /thank-you) into dist-mpa/. `.build-published.json` built_at 2026-10-18T02:02:33.609Z.
- Sitemap: flat dist-mpa/sitemap.xml with / and /contact.
- Data granularity: largest JSON 881 B. PASS.
- `npx astro check`: 0 errors.

## Post-build gate

- csp-freshness: PASS.
- default-404, composition-coverage, data-granularity, markdown-leak-dist, h1-meta-content, motion-coverage, sitemap-shape, page-map, archetype-intent, consent-lifecycle, analytics-id-presence, script-execution: PASS.
- architecture-compliance: FAIL. Check 16/18: `home: No page file found for custom composition` (verifier maps only `homepage` to index.astro, fixture composition is custom/home.json). `contact: Missing import for comp-hero / comp-section-form` (verifier derives Hero/SectionForm names and ignores the component map's PageHero/CompSectionForm).
- nav-closure: FAIL. `NAV_CLOSURE_SPEC_INVALID: desktop.items must be an array` in the fixture _navigation-spec.json.
- href-gate: FAIL. 9x `HREF_TARGET_MISSING:<route>:/about` from the hardcoded `/about` link in src/components/NavMenu.astro. No /about page exists.
- schema-conformance: FAIL. `SCHEMA_PLANNED_ROUTE_MISSING:/contact/`. Plan key is `/contact/`, built route is `/contact` (trailingSlash never, format file). The verifier matches exactly.
- Manual checks: no writer metadata, only JSON-LD set:html sinks, no Prohibition 6 patterns. verify-metadata-boundary PASS. verify-content-specimen FAIL: fixture library has no comp-rich-text.

## Form-action marker (built /contact)

- `<form method="post" action="https://submit-form.com/DflCxYxDi" data-botpoison-public-key=...>` with hidden `_redirect`, `_error`, `_append`, `_botpoison`.
- No `data-source-fields` marker or source-field hidden inputs (batch residue).
- `_redirect`/`_error` use trailing-slash URLs (/thank-you/, /form-error/) on a trailingSlash never, format file build.
- Botpoison loads from https://unpkg.com, which the compiled CSP script-src does not allow. forms.yaml contributions are absent until finalize/forms-declaration runs, then write-policy and the build must rerun.
- Built thank-you.html has no initStatusLead call.

Final Status: FAIL
