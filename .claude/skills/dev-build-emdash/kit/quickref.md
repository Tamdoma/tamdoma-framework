---
version: "1.0.0"
skill: dev-build-emdash
---

# Build EmDash Quick Reference

## Scripts

Convert route, in order:

1. `scripts/write-profile.ts` copies kit patterns, fills config slots from the registry, merges the baseline, rewrites chrome to props, moves dist to dist-static.
2. `scripts/build-seed.ts` writes seed and fill seeds, block registry, static routes, worker redirects, media plan.
3. `scripts/fill-local.ts` starts the local site, uploads media, round-trips entries with PUT, writes entry IDs and the page map.
4. `scripts/crawl-compare.ts` crawls every route into dist-emdash and writes the compare report and the publish record (`dist-emdash/.build-origin.json` plus the project `.build-published.json`).
5. `scripts/run-gates.ts` runs every gate in verification-gates.json with template substitution.
6. `scripts/export.ts` runs site export and writes the conversion receipt.

Import route:

7. `scripts/import.ts` exports runSiteImport, guards the target, maps principals on analyze, confirms on the digest, writes the import receipt.

Content-fix route:

11. `scripts/run-content-fix-plan.ts` reads the fixes list and entry map, writes content-fix-plan.json.
12. `scripts/run-content-fix-apply.ts` reads the approved plan, writes content-fix-receipt.json.
13. `scripts/verify-content-fix-receipt.ts` checks the receipt against the plan with `--self-test` coverage.

Add-offer routes:

14. `scripts/add-offer.ts check` writes add-offer-check.json (route `add-offer-check`).
15. `scripts/add-offer.ts schema` writes add-offer-receipt.json (route `add-offer-schema`).
16. `scripts/add-offer.ts routes` updates add-offer-receipt.json (route `add-offer-routes`).
17. `scripts/add-offer.ts publish` writes preview-compare.json and served-checks.json (route `add-offer-publish`).
18. `scripts/end-offer.ts` writes end-offer-receipt.json and ended-checks.json (route `end-offer`).

Runner and gates:

8. `scripts/spine.ts` runs stage 1 conversion and stage 2 local import with real or recorded marking.
9. `scripts/gate-script-execution.ts` starts the production-built twin of the local site and runs script-execution against it.
10. `scripts/verify-emdash-compare.ts` reads dist-emdash compare report and exits non-zero on issues.

Pure libraries:

- `scripts/lib/redirect-split.ts` splits approved redirects into seed and worker lists.
- `scripts/lib/block-mapping.ts` maps sections to collection schema via mapSectionsToSchema.
- `scripts/lib/labels.ts` resolves collection, block, and field labels by html lang.
- `scripts/lib/markdown-roundtrip.ts` wraps markdown to Portable Text round trip.
- `scripts/lib/normalize.ts` applies the documented compare normalizer only.
- `scripts/lib/compare.ts` captures pages and compares them with capturePage and comparePages.
- `scripts/lib/contrast.ts` checks logo contrast with contrastRatio and assertLogoContrast.
- `scripts/lib/emdash-api.ts`, `scripts/lib/offer-content.ts`, and `scripts/lib/offer-routes.ts` are the add-offer REST helpers, offer content planning, and offer route generation libraries.
- `scripts/content-update.ts` plans, applies, publishes, proves, and writes menu, setting, media, and SEO overrides through shared REST helpers.

## Failure codes

write-profile: `USAGE` for missing or invalid arguments, `ENV_MISSING` names the registry variable, `CONVERT_UNFIT` lists every conversion fit finding before any write. See [the finding-code fix table](../subroutines/convert.md) for codes including `BRAND_FILE_MISSING`, `DATA_IMPORT_REMAINS`, and `MIDDLEWARE_EXISTS`.

build-seed: `SEED_OPTION_NOT_STRING` for non-string select options, `IMAGE_TOO_LARGE` over 20 MB, `REDIRECT_LOOP` on loops, `REDIRECT_CHAIN` on chains, `REDIRECT_DUPLICATE_SOURCE` on duplicate sources, `LOSSY_MARKDOWN` on round-trip drift, `METADATA_IN_CONTENT` past the boundary, `BLOCK_RENDERER_MISSING` for unregistered block types, `ROLE_UNMAPPED` for unknown section roles.

fill-local: `MANIFEST_COLLECTION_MISSING` when a seed slug is absent from the manifest.

crawl-compare: `COMPARE_MISMATCH` names route and aspect, `TEXT_NOT_ON_STATIC` for prose only on EmDash.

sitemap-shape reports `SITEMAP_MISSING_ROUTE` for a missing indexable pathname, `SITEMAP_EXTRA_ROUTE` for an unexpected pathname, `SITEMAP_NOINDEX_LISTED` for a listed noindex page, and `SITEMAP_COLLECTION_ROUTE_SERVED` when a collection sitemap answers with a status other than 404.

e2e: `LOGO_CONTRAST_LOW` below the minimum ratio.

import: `TARGET_NOT_EMPTY` when the target holds redirects, `PRINCIPAL_UNMAPPED` before confirm, `IMPORT_BLOCKED` on blockers, `IMPORT_NOT_VERIFIED` on unverified receipt, `ENTRY_ID_MISSING` on unresolvable IDs.

run-content-fix-plan: `FIX_PLAN_FAILED` on plan errors, `ENTRY_MAP_INVALID` on bad entry map, `USAGE` on bad input.

run-content-fix-apply: `FIX_APPLY_FAILED` on apply errors, `USAGE` on bad input.

verify-content-fix-receipt: `RECEIPT_*` on receipt rule failures.

content-update: `ENTRY_LOCKED` return (not a throw) on held locks, `CONTENT_UPDATE_FAILED` on transport errors.
