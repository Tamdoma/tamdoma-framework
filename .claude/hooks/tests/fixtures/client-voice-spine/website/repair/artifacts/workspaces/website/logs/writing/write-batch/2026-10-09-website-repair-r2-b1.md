---
skill: write-batch
result: PARTIAL
coverage:
  residue:
    - "homepage: repair item (hero line drops the state) not applied because the flagged text is inside an approved marker"
units:
  - unit_id: homepage
    result: failed
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
    findings:
      - "Flagged hero line sits inside approved marker hb-a1 (client, 2026-10-09). Left byte-identical."
inventory:
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
---

# Write batch log: website-repair-r2-b1

Batch b1, one repair unit (`repair.kind: violations`).

## homepage

The single repair item asks to rewrite the hero line "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last." so it says Summit, NJ. That line is wrapped in `<!-- approved: client, hb-a1, 2026-10-09 -->`. Approved text is not changed by any repair. The page was rewritten to `output_path` with no changes. The H1, the approved passages and all other content are unchanged.

## Approved-text conflicts

- Unit: homepage
- Passage: "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last."
- Flagged item: the hero line drops the state; rewrite it to say Summit, NJ.
- Approval source: `<!-- approved: client, hb-a1, 2026-10-09 -->` marker on the page (client approval, 2026-10-09).
- Needed to resolve: the client approves a revised passage that includes "NJ", or the violation is waived.
