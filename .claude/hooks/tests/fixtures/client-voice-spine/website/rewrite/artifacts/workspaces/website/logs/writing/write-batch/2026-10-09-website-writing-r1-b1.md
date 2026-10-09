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
  - unit_id: pelvic-floor
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/pelvic-floor.md
  - unit_id: post-surgical-rehab
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/post-surgical-rehab.md
  - unit_id: summit
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/location-pages/summit.md
  - unit_id: contact
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/contact.md
inventory:
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/pelvic-floor.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/post-surgical-rehab.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/location-pages/summit.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/contact.md
---

# Batch log: website-writing-r1-b1

All six units written in create mode.

## Voice

Every unit read `/.spec/shared/business/brand/voice.md` whole. The file is approved by Dana Kessler on 2026-10-01 as a voice description, not exact wording, and lists no approved copy. No approved-copy lines or approved markers were used, so there are no approved-text conflicts.

## Notes

- Homepage testimonials are the three spec quotes, word for word, with the recorded attributions.
- H1 values: homepage uses the business name, service pages use `inputs.primary_service`, the location page uses `inputs.primary_location` ("Summit"), and the contact page uses the conventional title "Contact Hollow Brook Physical Therapy", which matches the spec SEO title.
- Links use only routes from each spec's `internal_links`, plus a `tel:` link on the contact page and `mailto:` on the contact page, both built from the recorded phone and email.
- Vestibular care has no IA page, so it is mentioned on the homepage in text with no link. The Berkeley Heights balance program is mentioned the same way.
- No timelines were given for sports injury or pelvic floor because the records have none. Post-surgical uses the spec's typical plan only.
