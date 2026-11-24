---
skill: write-batch
result: DONE
coverage: complete
units:
  - unit_id: homepage
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
  - unit_id: sports-injury
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md
    findings:
      - "location: parking and distance from the train station are not in the spec, so they are left out"
      - "testimonials: no quote written because inputs.reviews is empty"
  - unit_id: privacy
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/legal-pages/privacy.md
    findings:
      - "Standard privacy wording needs owner or counsel confirmation. No privacy_context present."
inventory:
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/legal-pages/privacy.md
---

# Write batch log: website-writing-r1-b1

Voice: all three specs name `/.spec/shared/business/brand/voice.md` (approved by Dana Kessler, voice description, not exact wording). No `approved-copy.md` was listed. No neutral draft approval applies.

Customer words: `voc/research.md` holds only competitor and market quotes, none from Hollow Brook. No quote was used on any page. All three specs have `reviews: []`.

## Units

- homepage: 3 sections (hero, services-overview, cta). One internal link placed (sports injury). H1 matches `inputs.seo.h1`.
- sports-injury: 18 sections in spec order. H1 matches `inputs.seo.h1`. Specs carry no internal links. Required topics without a record in the spec (parking, train distance, patient quote) are omitted per the facts-only rule and listed under Open in the page Handoff Notes.
- privacy: 6 sections in spec order. No `legal_source`, so standard content was written. Effective date and contact details come from the spec.
