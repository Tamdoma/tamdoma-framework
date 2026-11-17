---
skill: write-batch
result: PARTIAL
coverage:
  residue:
    - "homepage: repair item on the hero line not applied, the line sits inside an approved marker (hb-a1)"
units:
  - unit_id: homepage
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
    findings:
      - "Hero line is inside approved marker hb-a1 and was left byte-identical. See Approved-text conflicts."
      - "voc source path /.spec/shared/business/voc/research.md does not exist, so it was not read. The repair did not need customer words."
---

# Write batch log: website-repair-r2-b1

Batch b1, one repair unit (kind: violations).

## Homepage

The repair item asked to rewrite the hero line "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last." so it says Summit, NJ. That line is wrapped in `<!-- approved: client, hb-a1, 2026-10-09 -->`. Approved text cannot be changed by a repair, so the page is written to the output path unchanged. The bare H1 already says "Summit, NJ".

Read: the existing artifact, the unit spec, brand/voice.md. Not read: voc/research.md (file missing).

## Approved-text conflicts

- Unit: homepage
- Passage: "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last."
- Flagged item: the hero line drops the state; rewrite it to say Summit, NJ.
- Approval source: `<!-- approved: client, hb-a1, 2026-10-09 -->` marker on the page. The owner must approve new wording, or the item must be withdrawn.
