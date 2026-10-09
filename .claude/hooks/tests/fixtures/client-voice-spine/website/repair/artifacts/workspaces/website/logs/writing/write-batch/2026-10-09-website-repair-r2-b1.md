---
skill: write-batch
result: PARTIAL
coverage:
  residue:
    - "homepage: violation on hero line not repaired because the flagged text is inside an approved block (hb-a1)"
units:
  - unit_id: homepage
    result: failed
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
    findings:
      - "Flagged hero line sits inside approved block hb-a1; left byte-identical. Page rewritten unchanged."
inventory:
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
---

# Write batch log: website-repair-r2-b1

Batch b1, one repair unit (kind: violations). Voice source read: `/.spec/shared/business/brand/voice.md`.

## homepage

The repair item asks to rewrite the hero line "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last." to say Summit, NJ. That line is wrapped in `<!-- approved: client, hb-a1, 2026-10-09 -->`. No repair changes an approved passage, so the text stays byte-identical. The artifact was written back to `output_path` with no other change.

## Approved-text conflicts

- Unit: homepage
- Passage: "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last."
- Flagged item: the hero line drops the state; rewrite it to say Summit, NJ.
- Approval source: approved marker `client, hb-a1, 2026-10-09` on the page.
