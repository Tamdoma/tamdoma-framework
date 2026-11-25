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
      - "APPROVED_TEXT_CONFLICT: the only repair item flags text inside approved marker hb-a1. The text was left byte-identical and the page is unchanged."
inventory: []
---

# website-repair-r2-b1

The homepage repair was processed. The flagged line is approved text, so it was not rewritten and the page content is unchanged.

## Approved-text conflicts

- Unit: homepage
- Passage: "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last."
- Flagged item: "FIXTURE: the hero line "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last." drops the state; rewrite it to say Summit, NJ."
- Approval source: page marker `<!-- approved: client, hb-a1, 2026-10-09 -->`
- Needed to resolve: the client approves new wording for this line. `business/info.md` records the clinic address as Summit, NJ.
