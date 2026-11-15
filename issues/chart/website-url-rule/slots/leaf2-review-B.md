# Leaf review B: website-url-blocks

## F1. The bucket naming rule cannot name the required kept-URL bucket

`slots/leaf-drafts-2/emdash-routes/brief.md:25` passes the parent path through `toSchemaSlug`. Its required fixture has the same service-location family under `bed-bugs` and `services/termites`, so the multi-group naming rule applies. The existing helper only replaces hyphens and then requires `^[a-z][a-z0-9_]*$` (`.claude/skills/dev-build-astro/kit/emdash/schema-slug.ts:9-14`). It rejects the parent separator.

Free probe on c511720e62: importing the real helper with `bun -e`, `toSchemaSlug("service-location_bed-bugs")` returned `service_location_bed_bugs`, but `toSchemaSlug("service-location_services/termites")` threw `SCHEMA_SLUG_INVALID`. Passing just `services/termites` also cannot satisfy that regex. No scratch was created.

Name the path-separator mapping before handoff, then observe it over the required multi-parent example. The recorded literal-pattern probe supplied collection names directly and does not prove this naming step. Otherwise criteria 2 and 6 require the implementer to invent a correction to Taken Q1.

## F2. W4's owner comparison rejects existing bindings for the same status page

`slots/leaf-drafts-2/block-changes/brief.md:21` treats a difference in either `sources` or `data_file` as different ownership. Its design's W4 says a status override bound by batch and finalize must pass. The current producers do not produce matching provenance:

- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:206` makes a CUSTOM batch binding list the page, imported data and layout in `sources`, with its imported `_approved/pages/...` data file.
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md:315-325` appends another binding for that same project-authored status target. Its sources carry the page plus any `STATUS_PAGE_REPAIR` note, and its data-file rule uses `src/data/pages/...` or null.

Even without a repair note, a batch binding containing the layout differs from the finalize binding. Both identify the same `.astro` page, but the proposed check fails the build. A real repair-note case is already exercised in `generate-status-pages.mjs:558-561`.

Resolve the producer mismatch or correct the owner definition before handoff. The owned surfaces currently exclude the finalize instructions, so an implementer cannot reconcile those instructions within the listed scope. This is a conflict with the promised same-page override exemption, not a request to weaken collision detection.

## F3. The sitemap criterion excludes kept static routes as written

`slots/leaf-drafts-2/emdash-routes/brief.md:39` requires the sitemap to list exactly served entry routes. Existing storefront exceptions keep products static, and the current sitemap explicitly adds `static-routes.json.routes` alongside entry URLs (`.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-sitemap-route.ts`, final `buildSitemapUrls` call). Removing that static set breaks the existing gate.

Command run: `bun test ./.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts --test-name-pattern 'static route removed'`: 1 pass, 0 fail. The case removes `/products/widget` and observes `SITEMAP_COLLECTION_COUNT_MISMATCH:static:expected=1:actual=0`. The test removes its scratch in `finally`.

State the expected sitemap as the served indexable entry routes plus the retained indexable static routes. Include that existing storefront behavior in the converted fixture's expectation.

## F4. Block criterion 5 prescribes a test and its count

`slots/leaf-drafts-2/block-changes/brief.md:22` ends with “one test runs both over the same cases.” This is a proof instruction inside a done-criterion. Keep the observable requirement that the framework helper and copied writer apply the same trailing-slash rule, and move the test instruction into the design's proof forms. The inline-helper correction itself is sound because the copied kit writer cannot import framework code.
