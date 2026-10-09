---
skill: write-content
result: DONE
coverage: complete
units: []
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

# Prep log: hollow-brook (website-happy-prep-001)

Route: prep. Ran `prep/extract-unit-specs`, then `prep/init-manifest`.

## Voice (Step 0)

`brand/approved-copy.md` does not exist. The voice file `/.spec/shared/business/brand/voice.md` exists, so every spec carries `inputs.voice.sources: ["/.spec/shared/business/brand/voice.md"]` and `neutral_draft_approval: null`. The voice file is not digested into the specs. Writers read it whole through `source_paths`.

## Units (4)

| unit_id | unit_type | route | batch |
|---|---|---|---|
| homepage | core-homepage | / | 1 |
| sports-injury | service-page | /services/sports-injury/ | 1 |
| summit | location-page | /locations/summit/ | 1 |
| contact | core-contact | /contact/ | 1 |

Scope LOCAL, PLB, no ecommerce. No legal pages in the IA, so no legal sources were read. The `legal-pages/` directory was still created because the contract lists it for all scopes.

## Checks

- Render-ready labels (Step 2.6d): IA page names supply `primary_service` ("Sports Injury Rehabilitation") and `primary_location` ("Summit"). No halt.
- Canonical source check (Step 2.6b): no city, county or service-category arrays. `location_details.neighborhoods` and `.services` are the allowed writer-owned fields.
- Local-business framing (Step 2.6c): the industry is physical therapy, not plumbing, HVAC, electrical or roofing, so no framing block was emitted.
- Team: `team/overview.md` read and emitted as `inputs.team`. The records give no affiliations or aliases, so both are `[]`.
- USPs restated as customer benefits from the owner's intake words. None omitted.
- Batch fit: `bun .claude/skills/_shared/scripts/batch-lane.ts fit .../manifest.yaml .../_batch-assignments.candidate.yaml write-batch` exited 0 with `batch=1 pages=3 size=69272`. The candidate was renamed to `_batch-assignments.yaml`.

## DATA GAPS

- info [homepage] (core-homepage) `inputs.content_research`: null, no `content_research_path` was handed off. Same for the other three units.
- info [all units] `target_word_count`: null, no word-count targets handed off.
- No USPs were omitted. No prep-failed units.

## Decisions for the orchestrator

1. Homepage `inputs.sections` is populated from `wireframes/home.md` (hero, what-makes-us-different, services-overview, testimonials, cta). `kit/contracts.md` says null for core-homepage and `units/core-homepage.md` describes a hardcoded structure with different sections. The wireframe is the single structural authority per Step 2.6, so the wireframe list was used.
2. Fields added beyond the contract tables so units need no shared reads:
   - `inputs.business.phone` and `.email` on homepage, service and location specs.
   - `inputs.page_job` (audience, topic, next_step) on all specs, per writer-brief section 4.
   - `inputs.testimonials` on the homepage (the three sourced quotes, verbatim, for the testimonials section).
   - `inputs.service_details` on the service spec (covers, includes, works_with).
   - `location_details.parking` and `.area_notes` on the location spec.
   - Top-level `phone`, `email`, `address`, `hours`, `parking` on the contact spec, matching `units/core-contact.md`.
3. The homepage `services` list holds only the one service with an IA page. The other three services in the records (post-surgical, pelvic floor, vestibular) have no IA page, so no link targets exist. `location_details.services` on the location spec lists all four by name.
4. The location H1 source `primary_location` is "Summit", the IA page name. This is a short H1, so the hook line carries the persuasion.
5. Fixture notes in the business records say the data is invented and never to be published. Specs copy facts as recorded.
