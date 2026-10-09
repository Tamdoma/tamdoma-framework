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
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/location-pages/summit.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/contact.md
---

# Write batch log: website-writing-r1-b1

Four pages written in create mode: homepage, sports-injury, summit, contact.

## Voice

Every unit read `/.spec/shared/business/brand/voice.md` whole. It is approved by Dana Kessler (owner) on 2026-10-01 for all website page copy, kind voice description. It has no exact wording and no approved copy exists, so no line was applied word for word. Tone: plain, warm, direct, short sentences, no hype or guarantees, jargon paired with a plain word (OCS and orthopaedic explained on the service page).

## Decisions

- H1 values follow the Render-Ready Field Contract: homepage and contact use `inputs.business.name`, the service page uses `inputs.primary_service`, the location page uses `inputs.primary_location`. The spec section contracts say "H1 from unit spec title", which conflicts with the contract. The contract was followed.
- Only Sports Injury Rehabilitation has an IA page, so it is the only service linked. The other homepage services are plain text.
- Testimonials are verbatim from the spec. The homepage uses two of three.
- The records give no visit count, plan length, evaluation details, booking steps or reply times. None are stated.
- Hours were converted from 24-hour to 12-hour times.

## Approved-text conflicts

None.
