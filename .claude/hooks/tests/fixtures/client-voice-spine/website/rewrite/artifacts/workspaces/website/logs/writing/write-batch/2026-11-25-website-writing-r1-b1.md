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
---

# Write batch b1

Six pages written in create mode. Voice came from `brand/voice.md`. No approved-copy file was on any source list.

## Check before publishing

- F1. The homepage R.S. review conflicts with `voc/research.md`, which says no client reviews or public listing exist for the clinic. It is quoted as the spec carries it.
- F2. The business records are marked as an invented test fixture that must never be published.

## Missing records (prep defects)

- F3. `services/categories.md` and `customers/testimonials.md` are cited by homepage briefs but are not on its source list.
- F4. `locations/summit/geo-areas.md` is not on the Summit source list. No nearby towns are named.
- F5. Post-surgical progress notes have no recorded recipient. The detail is left out.
- F6. Next step after a call or email is not recorded.
- F7. Not recorded: what return-to-sport testing involves, the pelvic floor evaluation, referral rules, and plan length for sports and pelvic floor care.

## Spec notes

- Five specs carry a `client-gallery` block that is not in `inputs.sections`. It was not written.
- Frontmatter routes keep the trailing slash as the specs write them. The contract's default URL form is slash-free, and no project URL policy file was on a read list.
