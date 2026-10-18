---
skill: dev-build-astro
result: FAILED
status: failed
coverage: complete
inventory:
  - website/f3-form-marker/public/robots.txt
  - website/f3-form-marker/public/_headers
  - website/f3-form-marker/csp-policy.json
  - website/f3-form-marker/.indexability-intent.json
  - website/f3-form-marker/.page-bindings.json
  - website/f3-form-marker/.page-map.json
  - website/f3-form-marker/page-map-writer.cjs
  - website/f3-form-marker/src/utils/section-content.ts
  - website/f3-form-marker/astro.config.mjs
  - website/f3-form-marker/dist-mpa/
local_plans:
  - finalize/page-assembly-finalize
  - phases/build-verify
  - phases/post-build-gate
---

# dev-build-astro: real-site-form-marker-finalize

## Plan

Locked route `page-assembly-finalize`, executed in order with no substitution: finalize/page-assembly-finalize, phases/build-verify, phases/post-build-gate. `offer_slug` is unbound.

## page-assembly-finalize

1. Batch completion: manifest units `home` and `contact` both `complete`, 0 failed, 0 pending.
2. 404: `src/pages/404.astro` override present, left unchanged.
3. robots.txt: written to `public/robots.txt` with `Sitemap: http://localhost:8143/sitemap.xml`.
4. Form entries collected from batch `f3-real-site-form-marker-r1-b1`:

```yaml
form_entries:
  - provider: formspark
    form_id: "DflCxYxDi"
    form_key: "site/contact"
    name: Contact
    owner: site
    action: "https://submit-form.com/DflCxYxDi"
    source: /contact/
    source_ref: /.spec/shared/business/integrations/formspark.yaml
    thank_you_path: /thank-you/
    spam_protection: botpoison
```

5. Archetype stamping: `thank-you.astro` and `form-error.astro` are project-authored and already declare `noIndex={true}`. Left unchanged.
6. Status-page generator: `written: []`, preserved `src/pages/thank-you.astro` and `src/pages/form-error.astro`. Layout `src/layouts/BaseLayout.astro`, landmark `main-content`, transport `ga4-direct`. Finding: `STATUS_PAGE_REPAIR:src/pages/thank-you.astro:initStatusLead:page-batch` (thank-you page has no lead script, so the `?form=site/contact` lead marker is never captured). Recorded on the `/thank-you` binding.
7. Schema: no verifier run and no JSON-LD written in finalize.
8. `.indexability-intent.json`: `/thank-you`, `/form-error`.
9. `.page-bindings.json`: 5 bindings (`/`, `/contact`, `/404`, `/thank-you`, `/form-error`).
10. `page-map-writer.cjs` and `src/utils/section-content.ts` copied byte-identical. `astro.config.mjs` gained the `page-map` import and `astro:build:done` hook.

## build-verify

- Pre-build CSP: `write-policy.ts` with analytics-config and font-delivery inputs. No `forms.yaml` exists yet (forms-declaration has not run), so `form-action https://submit-form.com` is absent from the CSP. Running forms-declaration will make this build `CSP_STALE`.
- `SITE=http://localhost:8143 npm run build`: exit 0, 5 routes, `dist_root` = `website/f3-form-marker/dist-mpa/`, `.page-map.json` written.
- Data granularity: largest JSON 881 B. PASS.
- Composition coverage: 5/5 sections mapped. PASS.

## post-build-gate

| gate | result | finding |
|---|---|---|
| csp-freshness (pre-check) | PASS | |
| default-404 | PASS | |
| composition-coverage | PASS | |
| data-granularity | PASS | |
| architecture-compliance | FAIL | Check 16: `home: No page file found for custom composition`; `contact` imports `PageHero`/`CompSectionForm` but the check expects `Hero`/`SectionForm` names. Check 18: `home: No dedicated .astro file found` although `src/pages/index.astro` exists |
| markdown-leak-dist | PASS | |
| h1-meta-content | PASS | |
| motion-coverage | PASS | |
| sitemap-shape | PASS | |
| page-map | PASS | |
| archetype-intent | PASS | |
| nav-closure | FAIL | `NAV_CLOSURE_SPEC_INVALID`: fixture `_navigation-spec.json` has `pages[]`, no `desktop.items` |
| href-gate | FAIL | 9x `HREF_TARGET_MISSING` to `/about` from `BaseLayout.astro:114` and `NavMenu.astro:12`. No `/about` page exists |
| consent-lifecycle | PASS | |
| analytics-id-presence | PASS | |
| schema-conformance | FAIL | `SCHEMA_PLANNED_ROUTE_MISSING:/contact/`. The plan key is `/contact/` and the built route is `/contact` (`trailingSlash: never`). The verifier looks up keys raw (`verify-schema-conformance.js:264`), so the contact graph is never checked |
| script-execution | PASS | |

Manual checks: `astro check` 0 errors. Metadata boundary PASS. No writer metadata, truncation, `blocks[0]`, `<p set:html={md`, or RichBlocks. The only non-md `set:html` sinks are JSON-LD scripts. `verify-content-specimen.js` exits 1 (fixture library has no `comp-rich-text`, not applicable).

Final status: FAIL (4 blocking gates).
