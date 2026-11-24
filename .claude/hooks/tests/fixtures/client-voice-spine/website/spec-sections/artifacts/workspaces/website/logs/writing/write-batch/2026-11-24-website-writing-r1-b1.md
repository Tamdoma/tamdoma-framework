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
      - "No booking method (phone, email, form) in the homepage spec; CTA names none."
  - unit_id: sports-injury
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md
    findings:
      - "Records do not say what the evaluation covers or what return-to-sport testing measures; none stated."
      - "injury-signs and self-care-vs-therapy are generic education with no record behind them; owner or clinician check advised."
      - "No area_facts in spec; no area claim written."
  - unit_id: privacy
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/legal-pages/privacy.md
    findings:
      - "No legal_source or privacy_context; standard wording kept to spec facts. Owner or counsel review advised before publishing."
inventory:
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/legal-pages/privacy.md
---

# Batch log: website-writing-r1-b1

Three pages written from their unit specs: homepage, sports-injury, privacy.

## Voice

Each spec carries `voice.sources: [voice.md]` and no approved-copy.md. Voice was applied as tone only (plain, warm, short sentences, no hype or guarantees). No exact-wording lines exist, so none were used.

## Customer words

`voc/research.md` holds only competitor and market quotes, none from this client, so none appear on any page. The one page-assigned review (J.T., Google review, Chatham) is quoted word for word in the sports-injury `testimonials` section.

## Notes

- Homepage links only `/services/sports-injury/`, the only internal link in its spec.
- Sports-injury home link has no section named, so it sits in `one-on-one-care`.
- Hours list only the days the record gives.
- No approved-text conflicts.
