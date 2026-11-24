---
skill: write-batch
result: PARTIAL
coverage:
  residue:
    - "homepage repair item 1 (hero line must say Summit, NJ): the line sits inside approved marker hb-a1 and was left byte-identical"
units:
  - unit_id: homepage
    result: failed
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
    findings:
      - "Repair item 1 not applied: flagged hero line is approved text (hb-a1)."
inventory:
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
---

# Write batch log: website-repair-r2-b1

## homepage (repair, violations)

The one repair item flags the hero line "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last." for dropping the state. That line is wrapped in `<!-- approved: client, hb-a1, 2026-10-09 -->`. Approved text is not changed by any repair, so the page was written to its output path with no edits.

The H1 and the paragraph above the approved line already say "Summit, NJ" and "Summit". Only the approved display line omits the state.

Other notes:
- `/.spec/shared/business/voc/research.md` (second `source_paths` entry) does not exist. The repair edits nothing that needs customer words, so this did not affect the unit.

## Approved-text conflicts

- Unit: homepage
- Passage: "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last."
- Flagged item: the hero line drops the state; rewrite it to say Summit, NJ.
- Approval source: `<!-- approved: client, hb-a1, 2026-10-09 -->` in `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md`. The owner must approve new wording for hb-a1 before the line can change.
