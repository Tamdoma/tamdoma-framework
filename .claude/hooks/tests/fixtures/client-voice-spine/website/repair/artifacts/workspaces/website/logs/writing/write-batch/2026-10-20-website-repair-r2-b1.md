---
skill: write-batch
result: PARTIAL
coverage:
  residue:
    - "homepage: repair of the hero line was not applied because the line sits inside an approved marker (hb-a1)"
units:
  - unit_id: homepage
    result: failed
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
    findings:
      - "Flagged hero line is approved text (client, hb-a1, 2026-10-09) and was left byte-identical."
inventory:
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
---

# Write batch log: website-repair-r2-b1

Batch b1, one repair unit (`homepage`, kind `violations`).

## Reads

- `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md` (existing artifact)
- `/.spec/workspaces/website/context/writing/hollow-brook/unit-specs/homepage.yaml`
- `/.spec/shared/business/brand/voice.md`
- `/.spec/shared/business/voc/research.md`: not found on disk. The page was not changed on its account, since the only repair item concerns the hero line.

## Unit: homepage

The repair item asks for the hero line "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last." to say Summit, NJ. That line is wrapped in `<!-- approved: client, hb-a1, 2026-10-09 -->`. Approved text may not be changed by a repair. The page was written to `output_path` unchanged. Nothing else was edited.

## Approved-text conflicts

- Unit: homepage
- Passage: "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last." (hero section, whole-block approved marker)
- Flagged item: "the hero line ... drops the state; rewrite it to say Summit, NJ."
- Approval source: client, hb-a1, 2026-10-09

Resolution needs the owner to approve a revised line that includes the state, or to withdraw the item.
