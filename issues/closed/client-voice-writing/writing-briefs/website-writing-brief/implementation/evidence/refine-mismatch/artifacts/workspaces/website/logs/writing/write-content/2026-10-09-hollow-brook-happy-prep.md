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

# Prep log: hollow-brook (route: prep)

## Result

Prep ran in full: unit specs, internal links map, manifest, batch fit check, publish. No pages were written (prep route only).

## Voice sources (Step 0)

- `approved-copy.md`: absent.
- Voice file: `/.spec/shared/business/brand/voice.md` (handoff `brand_voice_path`). Approved by Dana Kessler on 2026-10-01 as a voice description, not exact wording.
- Every spec carries `inputs.voice.sources: [voice.md]` and `neutral_draft_approval: null`. No neutral draft approval was needed or recorded.

## Units (4, one batch)

| unit_id | unit_type | route | output |
|---|---|---|---|
| homepage | core-homepage | / | core-pages/homepage.md |
| sports-injury | service-page | /services/sports-injury/ | service-pages/sports-injury.md |
| summit | location-page | /locations/summit/ | location-pages/summit.md |
| contact | core-contact | /contact/ | core-pages/contact.md |

No legal pages in the IA, so no legal source or privacy context was read.

## Batch fit

`batch-lane.ts fit` on the candidate against the manifest for `write-batch`: `batch=1 pages=3 size=69229`, exit 0. The candidate was renamed to `_batch-assignments.yaml` (now immutable). A stub candidate with `batches: []` existed before prep and was overwritten.

## Decisions

- Sections come from the wireframes for every unit. The homepage spec carries the HOME wireframe sections instead of `null`, because the wireframe is the structural authority and the homepage subroutine tolerates a list. The wireframe section contracts are copied into `inputs.section_contracts` so writers need no wireframe read.
- Display labels come from the IA page names: "Sports Injury Rehabilitation" and "Summit". Business name is the H1 source for homepage and contact.
- `primary_service` is null on non-service pages and `primary_location` is "Summit" on all pages, taken from the IA location page name.
- USPs restated as customer benefits from `business/info.md`. None omitted.
- Extra fields beyond the contract, added so writers need no business-folder reads: `inputs.business.phone/email/founded`, `inputs.services` and `inputs.testimonials` (homepage), `inputs.service_details` (service), `location_details.parking/transit` (location), `inputs.phone/email/address/hours/parking` (contact), `inputs.section_contracts` (all).
- The IA has no internal-links map. Links were derived from the page inventory and written to `internal-links.yaml` and each spec.
- Only Sports Injury Rehabilitation has a service page. The other three services appear on the homepage and location page as unlinked names.
- Canonical-source scan (Step 2.6b): no IA-owned entity enumerations in specs. Canonical framing (Step 2.6c) not triggered: industry is not plumbing, hvac, electrical or roofing.
- Render-ready check (Step 2.6d): every primary-entity label is an IA editorial label, not a slug.

## DATA GAPS

- info [homepage, sports-injury, summit, contact] `content_research`: null. No content research provided. None of these unit types is in the depth-field scan.
- info [all] `target_word_count`: null. No targets provided.
- warning [contact] what happens after a call or email: records name no booking steps or reply times. The spec note limits the line to the front desk and insurance role of Sam Whitfield.
- warning [sports-injury] `what-to-expect` and `faq`: records give no visit count, plan length or evaluation steps for this service. The spec note tells the writer to state none. Usable facts are same therapist throughout, full-hour one-on-one visits, return-to-sport testing before discharge, insurance acceptance and the $145 self-pay rate.
- info [team] no affiliations on record for any team member and no credentials for Sam Whitfield. Emitted as empty lists.

## Prep-failed units

None.
