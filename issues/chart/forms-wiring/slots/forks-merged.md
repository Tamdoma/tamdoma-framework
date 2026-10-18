# Merged map: forms-wiring

Sources: [forks-map-A.md](forks-map-A.md), [forks-map-B.md](forks-map-B.md). Tags name the slots whose own map holds the line. Repo at origin/main fabb2d1be.

## System
- Output sensors require every declared output (`validate-handoff-schema.ts:286-371`, `deliverable-verification.ts:95-130`), while forms-declaration writes conditionally in prose (`forms-declaration.md:21`, `:55`, `:79`). No output can be conditional today (A,B).
- A missing collection block and an explicit empty block are treated the same (`forms-declaration.md:55`) (B).
- Shown-field coverage reads top-level fields instead of resolved props (`section-contract.js:135`). The resolver exists (`candidate-binding.js:1080`, `:898`) (A,B).
- Gate 12 checks the pre-provision `formspark` marker as a URL (`candidate-binding.js:859`, `:869-873`). Action provenance has its own check (`action-check.js:80`) (A,B).
- Status pages: no producer for page data or a status component, so the generator emits inline tags Check 2 rejects (`generate-status-pages.mjs:268`, `:330`, `scan-helpers.js:4-10`). The tag scanner also reads script and comment text (`scan-helpers.js:98`). Page data is looked up by basename, so two offers' thank-you pages can share copy (`:268`) (A,B).
- Formspark has no update operation (`index.ts:7`, `provision-run.ts:208`). PATCH and the local receipt save cannot be atomic (`receipt.ts:65`) (A,B).
- EmDash refuses declared forms (`convert-fit.ts:563`), add-offer declares none (`add-offer.ts:958`), and the fixture form is a CTA (A,B).
- The satellite form is an inert GET with unnamed inputs, and the templates claim receipt (`render.js:17650`, `render-page.ts:403`, `:428`, `page-kind-contact.md:20`, `page-kind-thank_you.md:17`). Bundles are frozen per version and networks keep their pin (`freeze-renderer.ts:64`, `render-sites.ts:149-166`) (A,B).
- Proof tools: the Formspark wiring proof has a fixed declaration handoff (`run-formspark-build-wiring-proof.ts:1140`) and a Blepsis browser submit (`:1311`), not Playwright. The lead-trigger runner stubs POST (`dev-build-astro/test/lead-trigger/run.js:120`). EmDash has a Playwright suite (`dev-build-emdash/test/e2e.spec.ts:10`) (B).

## Forks
- Q-empty (#245). A: always write `forms.yaml` (`forms: []` when empty) and declare `offers.yaml` only on the offer route. B: scope the route by operation (empty, site merge, offer merge), with no output obligation for a proven empty run. Both: a missing block fails, an explicit empty block passes with no provider call, an empty run never clears earlier declarations, and no generic conditional-output language (A,B).
- Q-shown (#248): the producer lists only rendered props, and coverage validates them through the existing resolver. No skip list, no duplicated top-level fields (A,B).
- Q-update (#238): explicit `update` command, provider-writable fields from the provider schema, read-back then receipt save, with a saved intent before PATCH for interrupted runs. Provision stays create and verify (A,B; intent B).
- Q-status (#247): finalize produces missing page data and a project status component before page emission, keyed by full route. Check 2 unchanged. The tag scanner ignores script and comment text but still finds real tags (A,B; route key and scanner B).
- Q-marker (#248): the marker is accepted only before provisioning, on a form action with its submit binding. Final HTML and provenance require the real endpoint (A,B).
- Q-emdash (#269): a fixed form component outside CMS editing, bound by route and form key to the same declaration and receipt as static builds, carried through build, conversion and add-offer. Upload refusal stays (A,B).
- Q-satellite (#297): new renderer version with no form, templates without delivery claims, existing pins kept until an explicit upgrade (A,B). A: new sitemaps drop the thank-you page, since the form was its only entry. B: keep existing routes unless a sitemap change is chosen.

## Proposed leaves
1. forms-capture-cases (no seed, prerequisite): case selection in the wiring proof for the scoped declaration and first-form status cases, with a good and a broken case (B, A adopts).
2. forms-declaration-scope (#245), after 1.
3. shown-prop-coverage (#248).
4. deferred-form-action (#248).
5. project-status-pages (#247), after 1.
6. formspark-settings-update (#238). Needs a new operator grant for one disposable form (G1) (A,B).
7. emdash-forms (#269), after 4 and 5. A real browser submit through Formspark and Botpoison needs a submission grant (G2) and Playwright (B).
8. satellite-no-inert-form (#297). Full satellite replay for the template change (A,B).
