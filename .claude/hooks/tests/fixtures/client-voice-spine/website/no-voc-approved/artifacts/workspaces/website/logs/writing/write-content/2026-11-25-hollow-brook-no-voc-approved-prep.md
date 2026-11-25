---
skill: write-content
result: DONE
coverage: complete
units: []
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
inventory:
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/homepage.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/services.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/new-patients.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/contact.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/internal-links.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml
  - .spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
---

# write-content prep: hollow-brook

Handoff `website-no-voc-approved-prep-001`, route `prep`. Ran `prep/extract-unit-specs`, then `prep/init-manifest`.

## Open issues before page writing

Four required topics name a record that is not in the unit's `source_paths`. Writers may only use facts from `source_paths`, and a section brief is not a record. Prep Step 2.5 adds none of these files, so they were not added.

| Code | Unit | Section | Missing record | Effect |
|------|------|---------|----------------|--------|
| F1 | homepage | services-overview | services/categories.md | The writer cannot list the services |
| F2 | homepage | testimonials | customers/testimonials.md | No quotes are available, and `inputs.reviews` is `[]` |
| F3 | services | overview | services/categories.md | The writer cannot name the service categories |
| F4 | summit | areas-served | locations/summit/geo-areas.md | No nearby towns are available, because `facts/local.md` is also missing |

- F5: The homepage brief asks for one paragraph per service page. The IA has one service page (sports injury), while the business offers four services.
- F6: The new-patients `body` brief asks what to bring and what happens after the visit. No record on that unit's `source_paths` states either.

## Judgment calls

- D1: The IA has no internal link map. Links come from the page hierarchy and the service/location link rules. `/services/` gets no link to its child page, because its brief leaves the child listing to composition.
- D2: No `client-gallery` framing was emitted, because no route's wireframe has that section. No `service-area-grid` framing applies to physical therapy.
- D3: Manifest titles are the IA page names, because specs carry no title or SEO keys.

## Approvals and sources

- Customer words: `check-voc-research.ts` returned `FILE_MISSING` for `voc/research.md`. Approval used: "operator, 2026-11-25, approved drafting without customer words for the website fixture run".
- Voice: `/.spec/shared/business/brand/voice.md`. There is no `approved-copy.md`.

## Unit specs generated

- Total: 6. Scope: LOCAL. Prep run: website-no-voc-approved-prep-001.
- core-homepage 1, core-contact 1, service-page 1, location-page 1, custom-page 2.

## Data gaps

- warning area_facts: facts/local.md missing, no area facts allocated
- Page reviews: `customers/google-reviews-by-page.md` is absent, so every unit has `reviews: []`.

## Prep-failed units

None.

## Batches and manifest

- `batch-lane.ts fit` exit 0: `batch=1 pages=3 size=82388`. The candidate was published as `_batch-assignments.yaml`.
- Manifest: 6 units, all pending, 1 batch, `parallel_max` 5.
- Output directories: core-pages, legal-pages, custom-pages, service-pages, location-pages.
- Post-write check: unit ids and routes are unique, batch assignments match the manifest, spec sections match their briefs, link targets are IA routes, and every source path exists.
