# Brief: convert-fit-parity

## What

`dev-build-emdash` `write-profile.ts` carries every static route's own `application/ld+json` blocks into the generated EmDash layout as one inline route map, and the layout emits the blocks mapped to the route being served. The single first-found `SITE_GRAPH` paste is deleted. The convert fit check (`lib/convert-fit.ts` `replacedFileFindings`) stops advising deletion of an import the kit replacement drops, points an `astro:transitions` import at the existing `dev-build-astro` version-migration router removal, and limits its replaced-file `src/data` exemption to `.json` files so a code module moved under `src/data` cannot hide a loss.

## Why

Convert pastes the first parseable JSON-LD it finds into every page (`write-profile.ts` `findJsonLdGraph`). Kit-built static sites render a per-route `@graph` (`dev-build-astro/libraries/schema-graph-rendering.md` Selection) and pre-kit sites build per-page graphs, so every converted page except one gets the wrong structured data, and crawl-compare then rejects the conversion (#443: a 59-page site whose 27 service pages carry their own MedicalProcedure, FAQPage and BreadcrumbList graphs would all carry the About graph). The fit check's fix text tells the operator to delete live behavior, and its `src/data` exemption let schema builders be moved there to pass the gate while still being dropped.

## Done-criteria

1. A converted fixture site whose static home page and two other routes carry three different JSON-LD blocks serves each route's own static blocks and no other JSON-LD, and crawl-compare reports no `json-ld` mismatch for those routes.
2. A static build whose every page carries the same JSON-LD block converts to pages that each emit that block exactly once.
3. A static route with no JSON-LD converts to a page with no JSON-LD.
4. A valid CMS page whose route has no key in the captured static route map emits no `application/ld+json`, even when other routes have captured blocks. (A,B)
5. The generated layout holds no `SITE_GRAPH` or `[JSON_LD_GRAPH]`, write-profile has no first-found graph selection, and layout-markup extraction carries no `application/ld+json` element.
6. For a project whose `src/layouts/BaseLayout.astro` imports `astro:transitions`, `collectConvertFitFindings` returns a `REPLACED_FILE_EXTRA` finding whose fix names the `dev-build-astro` version-migration router removal; no `REPLACED_FILE_EXTRA` fix text advises deleting the import.
7. A replaced file importing a `.ts` module under `src/data` yields a `REPLACED_FILE_EXTRA` finding naming that import; a replaced file importing a `.json` file under `src/data` yields none.
8. `dev-build-astro/kit/quickref.md` and the `pattern-emdash-layout.astro` header describe the route map instead of a pasted site graph.
