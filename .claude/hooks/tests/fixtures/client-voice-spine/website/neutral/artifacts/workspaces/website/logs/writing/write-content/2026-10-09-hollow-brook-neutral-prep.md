---
skill: write-content
result: DONE
coverage: complete
inventory:
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/homepage.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/contact.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/internal-links.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
---

# Prep log: hollow-brook (neutral draft)

Handoff: website-neutral-prep-001. Route: prep. Blueprint: local-business-website. Scope: LOCAL, PLB.

## Voice sources (Step 0)

`/.spec/shared/business/brand/` holds no `approved-copy.md` and no `voice.md`, so the voice source list is empty. The handoff carries a neutral draft approval, so prep continued with `inputs.voice.sources: []`.

Neutral draft approval recorded in every spec: "operator, 2026-10-09, approved a plain neutral draft for the website fixture run".

## Customer words (Step 0b)

`check-voc-research.ts` on `/.spec/shared/business/voc/research.md` printed `usable` (exit 0). Every spec carries `inputs.voc.research_path: /.spec/shared/business/voc/research.md` and `no_customer_words_approval: null`. The handoff has no no-customer-words approval and none was needed. Each manifest unit has `source_paths: ["/.spec/shared/business/voc/research.md"]` (no voice entries, then the research file).

The research file states that no client reviews exist and every quote is tagged `competitor` or `market`. Writers must not present those quotes as Hollow Brook patient words.

## Units

Four IA pages became four specs, one batch.

| unit_id | unit_type | route | output |
|---|---|---|---|
| homepage | core-homepage | / | core-pages/homepage.md |
| sports-injury | service-page | /services/sports-injury/ | service-pages/sports-injury.md |
| summit | location-page | /locations/summit/ | location-pages/summit.md |
| contact | core-contact | /contact/ | core-pages/contact.md |

## Decisions

- Homepage `sections` carries the HOME wireframe list (hero, what-makes-us-different, services-overview, testimonials, cta) instead of null. The wireframe is the single structural authority (Step 2.6), and null would send the writer to the hardcoded homepage structure that does not match it.
- The wireframe section contracts are copied into each spec's `source.notes`, because writers may not read wireframes and the contracts name each section's job.
- Display labels come from IA page names: "Sports Injury Rehabilitation" and "Summit". Nothing was derived from a slug (Step 2.6d passes).
- Records had no service description field for the service page or parking and transit fields for the location page. Prep added `inputs.service_details` (sports-injury) and `location_details.parking`, `transit`, `area_notes` (summit) from the business records, plus `parking` and contact fields on the contact spec, so writers need no business-folder reads.
- Homepage carries `inputs.testimonials` (three sourced quotes from `customers/testimonials.md`) and one `inputs.services` entry for the one IA service page.
- Internal links were derived from the four IA pages. The IA gives no explicit link map.
- USPs were restated as customer-visible benefits from `business/info.md`. None used blocklisted vocabulary, none were omitted.
- `team/overview.md` exists. `inputs.team` lists Dana Kessler (PT, DPT, OCS), Maya Ortiz (PT, DPT) and Sam Whitfield. The records name no affiliations.
- The business folder is marked as an invented fixture, "never publish".

## Checks

- Step 2.6b (canonical entity enumeration): no offending fields.
- Step 2.6c (local-business framing): not triggered, the industry is physical therapy.
- Step 2.8 (legal sources): the IA has no legal pages, so nothing to read.
- Step 6.5 (data gaps): no depth-field gaps for these unit types. No source USP was omitted.
- `content_research` is null in every spec, because no `content_research_path` was given. `target_word_count` is null for the same reason.

## Batch fit

`bun .claude/skills/_shared/scripts/batch-lane.ts fit .../manifest.yaml .../_batch-assignments.candidate.yaml write-batch` exited 0 with `batch=1 pages=3 size=70310`. The candidate was renamed to `_batch-assignments.yaml`. That file is now final and immutable.

Manifest: `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml`, 4 units, all pending, 1 batch. Output directories created: core-pages, legal-pages, service-pages, location-pages.
