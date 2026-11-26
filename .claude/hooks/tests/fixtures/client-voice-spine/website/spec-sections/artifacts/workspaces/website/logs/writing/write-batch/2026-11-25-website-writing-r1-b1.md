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
      - "services/categories.md is not on source_paths, so the service list may be incomplete"
      - "Only one service link was supplied"
      - "Booking process is not recorded"
  - unit_id: sports-injury
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md
    findings:
      - "services/categories.md is not on source_paths, so related services may be incomplete"
      - "Evaluation content, clinic rehab steps, return-to-sport tests and the sports rehab lead are not recorded"
      - "Insurance plan names, Sunday hours and booking process are not recorded"
      - "The J.T. Google review conflicts with the research note that no public review page exists for the clinic"
  - unit_id: privacy
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/legal-pages/privacy.md
    findings:
      - "No record states the clinic's privacy practices, so the copy describes general practice"
      - "Needs owner facts and legal review before publishing"
---

# Write batch b1

All three pages were written. Details are under Open in each page's Handoff Notes.

## Open

- Privacy: do not publish until the owner supplies actual data practices and legal review approves the text.
- Sports injury: confirm the J.T. review. `voc/research.md` says no public review page exists for the clinic.
- Homepage and sports injury: prep should add `services/categories.md` to `source_paths`.
- `business/info.md` marks the business as an invented test fixture that must never be published.
