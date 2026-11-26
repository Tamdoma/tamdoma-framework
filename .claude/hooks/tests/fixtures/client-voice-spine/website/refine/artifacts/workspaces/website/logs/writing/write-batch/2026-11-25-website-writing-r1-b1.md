---
skill: write-batch
result: DONE
coverage: complete
units:
  - unit_id: homepage
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
    findings:
      - "Assigned R.S. review conflicts with voc/research.md, which says no client reviews or public listing exist. Verify before publishing."
      - "services/categories.md is not on source_paths. Service list is limited to what the team record supports."
      - "Post-surgical rehabilitation not named: only the research scope snapshot lists it as an offer."
  - unit_id: services
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/custom-pages/services.md
    findings:
      - "services/categories.md is not on source_paths. Categories come from the team record only."
      - "Post-surgical rehabilitation not named for the same reason as on the homepage."
      - "No record on how a patient chooses a service or what the clinic's first visit includes."
  - unit_id: sports-injury
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md
    findings:
      - "Spec sections map has a client-gallery entry that is not in inputs.sections. Not written."
      - "No record on recovery time, visit frequency, testing contents, referral need or accepted plan names."
  - unit_id: summit
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/location-pages/summit.md
    findings:
      - "Hours come from business/info.md, not the location record the brief points to."
      - "No Sunday hours recorded. Parking entrance wording is ambiguous."
  - unit_id: new-patients
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/custom-pages/new-patients.md
    findings:
      - "No record on first-visit requirements, visit frequency or accepted plan names. What to bring is general advice."
  - unit_id: contact
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/contact.md
    findings:
      - "No record on what happens after a call or email."
      - "Hours come from business/info.md. No Sunday hours recorded."
inventory:
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/custom-pages/services.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/location-pages/summit.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/custom-pages/new-patients.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/contact.md
---

# Batch b1: website-writing-r1-b1

Six pages written in create mode. Voice follows `brand/voice.md`. No neutral draft approval was needed.

## Check before publishing

1. The homepage quotes the assigned R.S. review, but the research file says the clinic has no client reviews.
2. Prep did not put `services/categories.md` on any unit's source_paths.
3. `business/info.md` says the business is an invented test fixture and must never be published.

Each page lists its remaining gaps under Open in its Handoff Notes.
