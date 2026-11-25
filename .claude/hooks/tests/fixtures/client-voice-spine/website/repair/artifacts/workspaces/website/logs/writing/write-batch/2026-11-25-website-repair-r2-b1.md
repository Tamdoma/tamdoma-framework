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
      - "The flagged hero line is inside approved text, so it was left byte-identical and the page content is unchanged."
---

# Write batch b1: website-repair-r2-b1

The homepage repair was processed. Its one flagged item targets approved text, so the requested rewrite was not applied.

## Approved-text conflicts

- Unit: homepage
- Passage: "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last."
- Flagged item: "FIXTURE: the hero line drops the state; rewrite it to say Summit, NJ."
- Approval source: page marker `<!-- approved: client, hb-a1, 2026-10-09 -->` in the hero section.
- Needed: the approver has to approve a changed line before it can say "Summit, NJ".
