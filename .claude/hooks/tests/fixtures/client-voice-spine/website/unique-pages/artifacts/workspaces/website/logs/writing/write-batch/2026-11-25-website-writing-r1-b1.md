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
      - "No record on this unit states that Summit is a served town: no inputs.primary_location, and locations/summit/geo-areas.md is not on source_paths."
  - unit_id: bed-bugs
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/bed-bugs.md
    findings:
      - "Same-day treatment left out: services/bed-bugs.md does not say the same day as what."
      - "No record states a guarantee or free re-treatment. The guarantee section is general only."
      - "locations/summit/geo-areas.md is not on source_paths. Served towns are not listed, and the New Providence and Chatham links make no served-town claim."
      - "Spec has a sections.client-gallery entry that is not in inputs.sections. Not written."
  - unit_id: new-providence-nj
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/new-providence-nj.md
    findings:
      - "Same-day treatment left out: services/bed-bugs.md does not say the same day as what."
      - "locations/summit/geo-areas.md is not on source_paths. No record describes bed bug calls from New Providence homes."
      - "Area rows new-providence-01, new-providence-02 and new-providence-03 left out: no tie to bed bugs or this work. Landmarks, community and history are not covered."
  - unit_id: chatham-nj
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/chatham-nj.md
    findings:
      - "Same-day treatment left out: services/bed-bugs.md does not say the same day as what."
      - "locations/summit/geo-areas.md is not on source_paths. No record describes bed bug calls from Chatham homes."
      - "Area rows chatham-01, chatham-02 and chatham-03 left out: no tie to bed bugs or this work. The page states no local facts."
      - "No review assigned. The testimonials section has no quote."
---

# Write batch b1

All four pages were written. Every unit was drafted without customer words under this approval: operator, 2026-11-25, approved drafting without customer words for the website fixture run.

Prep follow-up: add `locations/summit/geo-areas.md` to `source_paths` for the units whose briefs cite it, confirm the same-day timing and any guarantee terms, and assign a Chatham review if one exists.
