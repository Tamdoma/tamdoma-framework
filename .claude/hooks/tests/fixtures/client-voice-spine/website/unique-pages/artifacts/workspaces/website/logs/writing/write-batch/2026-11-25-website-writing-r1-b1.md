---
skill: write-batch
result: DONE
coverage: complete
units:
  - unit_id: homepage
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
  - unit_id: bed-bugs
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/bed-bugs.md
  - unit_id: new-providence-nj
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/new-providence-nj.md
  - unit_id: chatham-nj
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/chatham-nj.md
inventory:
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/bed-bugs.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/new-providence-nj.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/chatham-nj.md
---

# Write batch log: website-writing-r1-b1

Four units written: homepage, bed-bugs, new-providence-nj, chatham-nj.

## Voice and customer words

- Voice source for every unit: `/.spec/shared/business/brand/voice.md` (approval: Marta Velez, owner, 2026-11-02, website, tone example). No `approved-copy.md` was in `source_paths`.
- Every spec carries an operator approval (2026-11-25) for drafting without voice-of-customer research. No `voc/research.md` quotes were used.
- Review quotes used word for word from `inputs.reviews`: R.K. on bed-bugs, D.M. on new-providence-nj. chatham-nj has no review.

## Open items

- bed-bugs: no guarantee terms, free re-treatment terms or price range are recorded. The guarantee and cost sections state only what the records give. `locations/summit/geo-areas.md` was not in the spec, so the service-area section names only New Providence and Chatham. "Whole-room heat treatment the same day" is written as the same day in order after the inspection. The start point needs owner confirmation.
- new-providence-nj: area rows new-providence-01, -02 and -03 left out for no tie to bed bugs or the work. Row -04 used.
- chatham-nj: area rows chatham-02 and chatham-03 left out for no tie. Row chatham-01 used. The testimonials section holds the owner's credential because no Chatham review exists.
- homepage: only bed bug control is named because no other service is recorded.

## Checks

- H1 on each page equals `inputs.seo.h1` word for word.
- One section marker per `inputs.sections` id, in spec order.
- Every `inputs.internal_links` entry placed at its `to_route`.
- No headings or questions repeat across the four pages, apart from the hero CTA line and client-fact text (phone, address, hours).
