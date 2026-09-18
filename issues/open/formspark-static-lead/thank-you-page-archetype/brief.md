# Brief: thank-you-page-archetype

## What
Whenever `dev-build-astro` page assembly wires a Formspark form, the build emits `/thank-you/` and `/form-error/` as fixed archetype pages, noindex and sitemap-pruned, and every wired form carries hidden `_redirect`, `_error` and `_append=false` inputs. The default is one shared thank-you page per site with the form name carried as a query key on the redirect URL; the forms declaration accepts an optional per-form thank-you path as the alternative shape.

## Why
The reporter hand-built thank-you handling because no IA template lists such pages and page assembly has no emission hook (GitHub Tamdoma/tamdoma-framework#23). Without `_append=false`, Formspark appends submitted values, including email, to the redirect URL and GA4 records them in `page_location`.

## Done-criteria
1. `subroutines/phases/page-assembly.md:131` and `subroutines/finalize/page-assembly-finalize.md` emit `src/pages/thank-you.astro` and `src/pages/form-error.astro` from kit templates when any batch returned a form entry, and emit neither when none did.
2. `kit/nonindexable-archetypes.json` gains `form-error`; both routes are stamped `noIndex={true}` and listed in `.indexability-intent.json`; `prune-sitemap-noindex.js` removes them from the sitemap.
3. `forms/formspark.md` Step 3 static markup carries `_redirect` = `<site>/thank-you/?form=<form-key>`, `_error` = `<site>/form-error/`, `_append` = `false`; `forms-config.md` gains optional `thank_you_path`; when present, `_redirect` uses that path plus the same `form` query key and page assembly emits that page instead of the shared one.
4. Staging measurement, recorded in the implementation report with the observed final URL: a real submission through a Formspark form id whose `_redirect` already carries `?form=x` lands on that URL with `form=x` intact and no submitted field values appended. If Formspark drops the query, the report says so and criterion 3 switches the default carrier to per-form paths, with the query key removed.
5. Playwright on the skill's materialized fixture (headless Chromium, trace on, no video): the built site contains both pages with `noindex`, the sitemap omits them, the wired form's hidden control inputs are present, and a submission to the local stub redirects to the thank-you URL carrying the form key.
6. `bun run test:nonindexable-archetypes && bun run test:sitemap-finalizer && bun run hooks:parity && bun run contracts:verify` pass.
