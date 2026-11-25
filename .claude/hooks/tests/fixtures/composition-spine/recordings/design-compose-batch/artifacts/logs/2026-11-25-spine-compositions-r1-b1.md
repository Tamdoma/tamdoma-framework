---
skill: design-compose-batch
result: DONE
status: success
coverage: complete
units:
  - unit_id: about
    result: done
    outputs:
      - /.temp/composition-spine-2905450/compositions-out/custom/about.json
    findings:
      - "Hero CTA conflict: mockup 'Book a plumber' -> /plumbing-repair/ vs writer 'Talk With Our Team' (no target). CTA props left unfilled and reported in rationale."
      - "Mockup hero display line 'Fixed right the first time, priced before we start.' has no writer or record backing. Not carried."
      - "Mockup H2 text for story, team and cta differs from writer headings. Writer source kept as content authority."
  - unit_id: service
    result: done
    outputs:
      - /.temp/composition-spine-2905450/compositions-out/templates/service.json
    findings:
      - "Writer hero CTA lines have no target and design evidence shows no hero button. No hero CTA shown."
      - "_component-library.html is a stub, so shown props follow the wireframe and writer content."
inventory:
  - /.temp/composition-spine-2905450/compositions-out/custom/about.json
  - /.temp/composition-spine-2905450/compositions-out/templates/service.json
---

# design-compose-batch spine-compositions-r1-b1

Wrote one CUSTOM composition (about, 4 sections in wireframe order) and one template composition (SERVICE, 5 sections, pages lists all 5 members, pageCount 5).

Notes for finalize:

- `_component-map.json` entries declare no `consumes_shape` and no prop names. Declared shapes (hero, body-prose, process-steps, list-items, cta) and prop keys (heading, body, steps, items, eyebrow, ctaText, ctaHref) follow the wireframe, writer content and mockup. The component-shape gate may report `COMPONENT_SHAPE_UNDECLARED` against the map itself.
- Backgrounds use the declared names `default` and `card` from tokens.yaml.
- No photo map was provided, so all sections use the base variant with no images.
- No geo surface on either composition.
