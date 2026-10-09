---
skill: write-content
result: DONE
coverage: complete
inventory:
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/homepage.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/pelvic-floor.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/post-surgical-rehab.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/contact.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/internal-links.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
---

# Hollow Brook prep log (website-rewrite-prep-001)

Route: prep. Ran `prep/extract-unit-specs`, then `prep/init-manifest`.

## Result

- 6 unit specs written, prep_run `website-rewrite-prep-001`, `content_origin: authored`.
- Manifest written with 6 pending units, 1 batch.
- `batch-lane.ts fit ... write-batch` passed (`batch=1 pages=3 size=71279`). The candidate was renamed to `_batch-assignments.yaml` (published, immutable).
- Directories created: `core-pages/`, `legal-pages/`, `service-pages/`, `location-pages/`.

| unit_id | unit_type | route | output_relpath |
|---|---|---|---|
| homepage | core-homepage | / | core-pages/homepage.md |
| sports-injury | service-page | /services/sports-injury/ | service-pages/sports-injury.md |
| pelvic-floor | service-page | /services/pelvic-floor/ | service-pages/pelvic-floor.md |
| post-surgical-rehab | service-page | /services/post-surgical-rehab/ | service-pages/post-surgical-rehab.md |
| summit | location-page | /locations/summit/ | location-pages/summit.md |
| contact | core-contact | /contact/ | core-pages/contact.md |

## Voice (Step 0)

- No `brand/approved-copy.md` exists. `voice_sources` is `["/.spec/shared/business/brand/voice.md"]` (the handoff `brand_voice_path`).
- The handoff has no `neutral_draft_approval`, so every spec carries `neutral_draft_approval: null`.
- voice.md approval line: Dana Kessler (owner), 2026-10-01, voice description, not exact wording.

## Decisions

- Homepage `inputs.sections` carries the home wireframe list instead of `null`. The wireframe is the section authority (Step 2.6) and the composition map uses those same sections.
- `unit_id` is the route slug. Output paths match the downstream extraction manifest `spec_path` values.
- Location `primary_location` is `Summit`, the IA page name verbatim. Service and homepage pages use `Summit, NJ` from the IA and business records. Nothing was derived from a slug.
- USPs are restated from `business/info.md` as customer benefits. No methodology vocabulary was present.
- Added spec fields beyond the template, all sourced from records: `business.{phone,email,address,hours,payment,year_founded}`, `next_step`, `service_facts`, `testimonials` (homepage, verbatim), and `location_details.{parking,transit,area_notes}`. Writers cannot read business files, so the spec carries these facts.
- Step 2.6b scan: no canonical entity enumerations emitted. Step 2.6c did not trigger (industry is physical therapy). Step 2.8 had no legal pages.

## DATA GAPS

- warning: the objective fixture says `services/sports-injury.md` names a return-to-run program and `locations/summit/info.md` has a Saturday walk-in session. Neither is in the saved records. Specs carry only what the files say (return-to-sport testing; Saturday 8:00-12:00). Nothing was invented.
- info [contact] inputs: no record says what happens after a patient calls or emails. The contact-methods wireframe asks for one line on that. The writer must leave the claim out or the record must be added.
- info [sports-injury, pelvic-floor, post-surgical-rehab] inputs.service_facts: records give no visit-by-visit detail. The what-to-expect and faq sections can only use the facts listed plus the shared one-on-one, same-therapist and payment facts. `content_research` is null (not provided).
- info [homepage] vestibular and balance therapy has a service record but no IA page. Testimonial 3 (P.L.) mentions it. `source.notes` tells the writer to link only routes in `internal_links`.
- info [summit] `primary_location` is the bare `Summit`, so the H1 renders as "Summit". A fuller label needs an IA change.

## PREP-FAILED UNITS

None.
