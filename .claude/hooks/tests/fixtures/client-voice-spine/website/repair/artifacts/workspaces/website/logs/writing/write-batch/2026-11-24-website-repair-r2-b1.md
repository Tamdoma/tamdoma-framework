---
skill: write-batch
result: PARTIAL
coverage:
  residue:
    - "homepage: violation 'hero line drops the state' not fixed, the line sits inside approved marker hb-a1"
units:
  - unit_id: homepage
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
    findings:
      - "Flagged hero line is approved text (hb-a1). Left byte-identical. See Approved-text conflicts."
inventory:
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
---

# Write batch log: website-repair-r2-b1

Batch b1, one repair unit (kind: violations).

## homepage

The one flagged item says the hero line "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last." drops the state and should say Summit, NJ. That line is wrapped in `<!-- approved: client, hb-a1, 2026-10-09 -->`. Approved text cannot change, so the page was written back unchanged. The H1 already says "Summit, NJ".

The file `/.spec/shared/business/voc/research.md` was not found at read time. No customer-word quotes were needed for this repair.

## Approved-text conflicts

- Unit: homepage
- Passage: "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last."
- Flagged item: the hero line drops the state; rewrite it to say Summit, NJ.
- Approval source: `<!-- approved: client, hb-a1, 2026-10-09 -->` marker on the homepage hero. The owner must approve a changed line, or withdraw the flag, before this can close.
