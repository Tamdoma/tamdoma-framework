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

# write-content prep, hollow-brook

## Result

UNIT SPECS GENERATED
- Total: 6 units. Prep run: website-neutral-prep-001. Scope: LOCAL.
- core-homepage 1, core-contact 1, service-page 1, location-page 1, custom-page 2.

MANIFEST INITIALIZED
- Path: /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
- All 6 units pending. 1 batch, parallel_max 5.
- `batch-lane.ts fit ... write-batch` exit 0: `batch=1 pages=3 size=82455`. The candidate was then renamed to `_batch-assignments.yaml`.
- Directories: core-pages, legal-pages, custom-pages, service-pages, location-pages.

## Checks

- Voice: no approved-copy.md or voice.md. `voice.sources: []` under the approval "operator, 2026-10-09, approved a plain neutral draft for the website fixture run".
- Customer words: check-voc-research.ts printed `usable`.
- map-unit-types.ts, carry-wireframe-briefs.ts and carry-page-reviews.ts exit 0. Every unit has 0 reviews (no google-reviews-by-page.md).
- A cross-check of specs, manifest and batches (source_paths match and exist, briefs per section, link targets, unique routes, batch coverage) found 0 problems.

## Decisions

- D1: The IA has no internal linking map and the page plan has no locks. Links were derived: homepage to its IA children plus the service page (its brief asks for service links), and service and location pages to each other. services, new-patients and contact have none. The services brief leaves child listing to composition.
- D2: No client-gallery framing was emitted. No wireframe route has that section.
- D3: Manifest titles are the meta-mapping Title Tags. Specs carry no title or SEO keys.

## DATA GAPS

- warning area_facts: facts/local.md missing, no area facts allocated
- F1 homepage testimonials: the brief cites customers/testimonials.md, which prep rules do not put in record_paths, and reviews is []. The writer has no quote it may use. The file is also marked "invented ... Never publish".
- F2 homepage services-overview and services overview: the briefs cite services/categories.md, which is not in record_paths. The writer has no record naming the four services on these pages.
- F3 summit areas-served: the brief cites locations/summit/geo-areas.md, which never enters record_paths, and there are no area facts. The writer has no town names.
- F4 new-patients body: no listed record says what to bring or what happens after the visit.
- F5 sports-injury what-to-expect and faq: the listed records give limited process detail (one-on-one full hour, same therapist, return-to-sport testing before discharge). Unrecorded steps or answers must stay out.
- F6 meta-mapping.md says prep carries its rows into a spec seo block. The current prep contract writes no SEO keys, and the contract was followed.

## PREP-FAILED UNITS

None.

## AREA FACTS

Step 5b skipped (see warning above).

## BATCH ASSIGNMENTS

- Batch 1: homepage, services, sports-injury, summit, new-patients, contact.
