---
skill: write-content
result: DONE
coverage: complete
status: success
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
inventory:
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/homepage.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/contact.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/internal-links.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
---

# Hollow Brook prep log (neutral draft)

Route: prep (extract-unit-specs, then init-manifest). No pages written.

## Voice

Step 0: `/.spec/shared/business/brand/` is empty. No `approved-copy.md` and no `voice.md`, so `voice_sources` is empty. The handoff carries `inputs.neutral_draft_approval`, so prep continued with `sources: []`.

Approval recorded: "operator, 2026-10-09, approved a plain neutral draft for the website fixture run". Every spec carries it in `inputs.voice`; every manifest unit has `source_paths: []`. Writers write plainly and must name this approval in their batch log.

## Units (4, one batch)

| unit_id | unit_type | route | output |
|---|---|---|---|
| homepage | core-homepage | / | core-pages/homepage.md |
| sports-injury | service-page | /services/sports-injury/ | service-pages/sports-injury.md |
| summit | location-page | /locations/summit/ | location-pages/summit.md |
| contact | core-contact | /contact/ | core-pages/contact.md |

Batch assignments: 1 batch, 4 units (cap 8). `batch-lane.ts fit ... write-batch` passed (`batch=1 pages=3 size=68993`, exit 0). The candidate was renamed to `_batch-assignments.yaml` and is now immutable. Manifest status: all 4 units pending.

## Decisions

- Homepage sections come from the HOME wireframe (hero, what-makes-us-different, services-overview, testimonials, cta) instead of `sections: null`, because wireframes are the single structural authority (Step 2.6).
- Each spec adds `section_contracts` (the wireframe contract line per section), `audience` (goals/audience.md) and `next_step` (contact route). Unit writers may not read the wireframes or business files, and the writer brief expects the spec to name audience and next step.
- Service and contact facts the unit writers need are carried as `service_details` (sports-injury), `contact`, `location_details.parking`, `location_details.area_notes`, `services` and verbatim `testimonials` (homepage only).
- Display labels come from IA page names: primary_service "Sports Injury Rehabilitation", location page primary_location "Summit". Homepage, service and contact use "Summit, NJ" taken from the record address. No slug was title-cased.
- USPs were restated as customer benefits from `business/info.md` only. All three translated, none omitted.
- `homepage` services-overview lists only Sports Injury Rehabilitation, the only service page in the IA. The other three services in the records have no page, so they are not given links.
- `team` is copied from `team/overview.md`. Aliases and affiliations are empty because the record names none.
- Step 2.6c (local-business framing) skipped: industry is physical therapy, not plumbing, hvac, electrical or roofing.
- No `legal/` folder and no IA legal pages, so no legal specs.

## DATA GAPS

- info content_research: null for all four units. No `_content-research.yaml` was provided.
- info target_word_count: null for all four units. No targets file was provided.
- warning sports-injury (service-page): the records give no visit schedule, plan length, step list or recovery timeline for sports injury. The `what-to-expect` steps can use only: evaluation, one-on-one visits with the same therapist, return-to-sport testing, discharge. Writers must not borrow the post-surgical plan (2 visits per week for 8 to 12 weeks).
- warning contact: the records do not say what happens after a call or email. The writer must not invent a follow-up process.
- warning all units: no brand voice file, so copy is plain neutral draft.
- info sports-injury: no sports-specific testimonial in the records.

## PREP-FAILED UNITS

None.
