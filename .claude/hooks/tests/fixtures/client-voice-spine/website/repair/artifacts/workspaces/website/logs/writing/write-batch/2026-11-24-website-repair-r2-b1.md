---
skill: write-batch
result: PARTIAL
coverage:
  residue:
    - "Read source_paths entry /.spec/shared/business/voc/research.md (file does not exist at that path)"
units:
  - unit_id: homepage
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
    findings:
      - "Repair item (hero line drops the state, rewrite to say Summit, NJ) targets text inside an approved marker (hb-a1). Text left byte-identical. See Approved-text conflicts."
inventory:
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
---

# Write batch log: website-repair-r2-b1

Unit homepage (repair, kind violations). The one repair item flags the hero line "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last." That line sits inside `<!-- approved: client, hb-a1, 2026-10-09 -->`. Approved text is not changed, so the page was written to `output_path` with no edits.

The H1 already reads "One-on-One Physical Therapy in Summit, NJ", so the state appears in the hero. Only the approved line omits it.

Source read note: `/.spec/shared/business/brand/voice.md` was read. `/.spec/shared/business/voc/research.md` was not found, so it was not read. The repair did not depend on it.

## Approved-text conflicts

- Unit: homepage
- Passage: "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last." (hero section)
- Flagged item: the hero line drops the state; rewrite it to say Summit, NJ.
- Approval source: client, hb-a1, 2026-10-09 (page approved marker). The owner must approve any change to the wording.
