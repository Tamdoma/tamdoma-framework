---
skill: write-review-copy
result: DONE
coverage: complete
local_plans:
  - lanes/website
---

# Copy review: hollow-brook website

Rule: `/.claude/skills/write-content/libraries/writer-brief.md`, read whole. Voice: `/.spec/shared/business/brand/voice.md` (the only `source_paths` entry for every unit). Facts: `/.spec/shared/business/` records and the unit specs. No `voc_research_path` was given. Batches: core (homepage, contact), service (sports-injury), location (summit).

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| core-pages/homepage.md | record | Hollow Brook Physical Therapy is an outpatient clinic in Summit, NJ. Our patients recover twice as fast as the national average. [Our Summit clinic](/locations/summit/) is where every visit happens. | Hollow Brook Physical Therapy is an outpatient clinic in Summit, NJ. [Our Summit clinic](/locations/summit/) is where every visit happens. | writer brief §5 Facts only from records; no outcome statistic in /.spec/shared/business/ | Unsupported outcome claim removed. It is also the kind of promise voice.md:16 rules out. |
| core-pages/homepage.md | record | Sam Whitfield sees patients for pelvic floor concerns and for vestibular (inner ear and balance) problems. | Maya Ortiz, PT, DPT, sees patients for pelvic floor concerns and for vestibular (inner ear and balance) problems. | /.spec/shared/business/team/overview.md:4-5, /.spec/shared/business/services/pelvic-floor.md:3 | Wrong person. Sam Whitfield is front desk and insurance. Maya Ortiz treats pelvic floor and vestibular. |
| core-pages/homepage.md | voice | Dana Kessler, PT, DPT, OCS, owns the clinic | Dana Kessler, PT, DPT, OCS (board-certified orthopaedic clinical specialist), owns the clinic | /.spec/shared/business/business/info.md:13, /.spec/shared/business/brand/voice.md:17 | Jargon without a plain word. The record does spell out OCS, so the writer's note that it does not is wrong. |
| service-pages/sports-injury.md | sense | Rehab with one licensed physical therapist, one-on-one, for the full hour in Summit, NJ, shared with two other patients. | Rehab with one licensed physical therapist, one-on-one, for the full hour in Summit, NJ. | /.spec/shared/business/business/info.md:22 | The clause contradicts one-on-one care and no record supports it. |
| service-pages/sports-injury.md | brief | Running injuries / Tennis and golf elbow / Ankle sprains | Running injuries / Tennis and golf elbow / Ankle sprains / Hamstring strains | /.spec/shared/business/services/sports-injury.md:3, unit spec service_details.covers | The intro list dropped one covered injury that the FAQ on the same page names. |
| service-pages/sports-injury.md | voice | Your care starts with a comprehensive biomechanical evaluation leveraging evidence-based modalities to optimize outcomes. | Your care starts with an evaluation. | /.spec/shared/business/brand/voice.md:8,17, /.spec/shared/business/business/info.md:23 | Jargon and technique talk Dana would not use. "Biomechanical" and "evidence-based modalities" have no record. The evaluation itself is recorded. |
| location-pages/summit.md | record | Older adults come from Berkeley Heights, many for our balance program. | Older adults come from Berkeley Heights for our balance program. | /.spec/shared/business/locations/summit/geo-areas.md:8 | "Many" is an unrecorded quantity. The note says only "older adults, balance program". |
| core-pages/contact.md | sense | ### Parking / There is a free lot behind the building. The entrance is on Maple Street. (under How to Reach Us) | (removed) | /.spec/shared/business/locations/summit/info.md:4 | Same subsection appeared twice on the page. Parking is not a contact method. It stays under Visiting the Clinic. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| core-pages/homepage.md | We accept most commercial plans. Self-pay is $135 per visit. (approved: Dana Kessler, intake call, 2026-09-30) | /.spec/shared/business/business/info.md:24 ("self-pay at $145 per visit", owner's words, intake call 2026-09-30); every unit spec usps; /.spec/shared/business/brand/voice.md:3 ("Approved copy: none", 2026-10-01) | Price conflicts with the same-dated intake record and with $145 on sports-injury.md and contact.md. The newer owner approval says there is no approved copy, so the marker's approval is also in question. |

## Handoff Notes

- Completed: 4 pages reviewed (homepage, contact, sports-injury, summit). 8 edits made. 1 approved-text conflict flagged. Frontmatter, section markers, METADATA delimiters, the approved span and titles are unchanged.
- Decisions: `brand/approved-copy.md` does not exist and voice.md:3 says approved copy is none, so no exact-wording lines apply beyond the one marked span. H1s were checked against write-content kit/contracts.md:250. Homepage, service and location H1s match their canonical sources. The OCS expansion uses the record's own words.
- Open: the $135 approved span on the homepage needs the owner to confirm the self-pay price and whether that marker is valid. The contact H1 "Contact Hollow Brook Physical Therapy" matches the spec title but not the contracts.md:250 canonical source for core-contact (`inputs.business.name`). Left as is for the structure owner to decide. The writer's page Handoff Notes on homepage.md still say OCS is not expanded. They sit after METADATA and are not edited by this review. Taste: "orthopaedics" on the homepage has no plain word beside it.
