# Brief: astro-prep-and-extraction

## What
Give dev-build-astro a shared-data prepass, a deterministic template-family extraction script, brand asset handling and named prep outputs.

## Why
Intake A72, A82, A88, A90, A92. Content extraction halts on a missing `navigation.json`, extracts near-identical pages one agent at a time, copies photos but not brand assets, hardcodes the logo path, and names prep outputs loosely.

## Done-criteria
1. `subroutines/prep/shared-data-prepass.md` produces `navigation.json` and `site-chrome.json` (header, footer, logo, contact chrome) before any batch; `compute-content-batch-assignments.md` consumes them and no longer HALTs on their absence; the blueprint prep phase lists the prepass.
2. `dev-build-astro/scripts/extract-template-family.ts` deterministically extracts content for every page of a template family from the writer deliverable; `compute-content-batch-assignments.md` assigns only CUSTOM pages to agents plus one representative per family for review.
3. `phases/media-asset-integration.md` copies brand assets (logo, favicon, og image) from the design-system deliverable and `phases/content-extraction.md` reads the logo path from `site-chrome.json`.
4. `prep/compute-batch-assignments.md` names its output by the `batch-assignments` lane in `validate-spec-path.ts`.
5. A fixture run over a three-family, one-CUSTOM site yields one script extraction per family and one agent unit; existing dev-build-astro tests pass.
