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
      - "Flagged hero line is inside approved text (client, hb-a1, 2026-10-09). It was left byte-identical and the page is unchanged."
---

# website-repair-r2-b1

The one flagged violation was not applied because it targets approved text. The page was written back unchanged.

## Approved-text conflicts

- Unit: homepage
- Passage: "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last."
- Flagged item: the hero line drops the state; rewrite it to say Summit, NJ.
- Approval source: page approved marker `client, hb-a1, 2026-10-09`.
- To resolve: the approver needs to approve a new wording that says "Summit, NJ". The Summit location record gives the address as Summit, NJ 07901.

## Open

- `brand/voice.md` says "Approved copy: none", but the page carries approved markers (hb-a1, hb-a2, hb-a3). The markers were honored.
