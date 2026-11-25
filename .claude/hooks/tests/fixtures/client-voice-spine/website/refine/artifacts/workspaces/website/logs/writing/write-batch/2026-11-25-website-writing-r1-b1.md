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
      - "services/categories.md is not on source_paths, so the full service list is unconfirmed"
      - "customers/testimonials.md is not on source_paths and reviews is empty, so testimonials has no quotes"
  - unit_id: services
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/custom-pages/services.md
    findings:
      - "services/categories.md is not on source_paths, so service categories are unconfirmed"
      - "No record states what the clinic's first visit covers or how a patient is routed to a service"
  - unit_id: sports-injury
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md
    findings:
      - "No record states what return-to-sport testing involves, visit frequency or recovery timelines"
      - "Accepted insurance plans are not named in any record"
  - unit_id: summit
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/location-pages/summit.md
    findings:
      - "locations/summit/geo-areas.md is not on source_paths, so areas-served names no towns"
      - "Parking record does not say whether the Maple Street entrance is for the lot or the building"
  - unit_id: new-patients
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/custom-pages/new-patients.md
    findings:
      - "No record states items to bring, referral requirement, intake forms, arrival time or follow-up steps"
      - "Accepted insurance plans are not named in any record"
  - unit_id: contact
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/contact.md
    findings:
      - "No record states what happens after a call or email"
inventory:
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/custom-pages/services.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/location-pages/summit.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/custom-pages/new-patients.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/contact.md
---

# Write batch b1

All six pages were written. No page quotes a customer, because the research holds only competitor and market quotes and no unit has assigned reviews. Voice follows voice.md, approved by Dana Kessler on 2026-10-01. No approved copy exists.

## Open before publishing

- Prep should add services/categories.md, customers/testimonials.md and locations/summit/geo-areas.md to the affected units. The homepage testimonials and Summit areas-served sections carry only general guidance until then.
- The homepage, sports-injury and summit specs hold a client-gallery entry that is not in inputs.sections. It was not written, and its project wording does not fit a physical therapy clinic.
- business/info.md marks this business as an invented test fixture that must never be published.
