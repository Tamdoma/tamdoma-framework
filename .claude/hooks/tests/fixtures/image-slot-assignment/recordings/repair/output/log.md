---
skill: design-compose-batch
result: DONE
coverage: complete
units:
  - unit_id: service
    result: done
    outputs:
      - /.spec/workspaces/isa/deliverables/design/compositions/templates/service.json
    findings:
      - "page plumbing section hero slot image: filled from assignment manifest with .spec/shared/business/media/photos/team-c.jpg"
inventory:
  - /.spec/workspaces/isa/deliverables/design/compositions/templates/service.json
local_plans:
  - targeted/missing-slots
---

# isa-repair-b1

Repaired `service` template composition. The section with consumer `hero` (order 1) gained `images: [{ slot: "image", media_path: ".spec/shared/business/media/photos/team-c.jpg" }]`, taken verbatim from the assignment manifest entry `page=plumbing, section=hero, slot=image` (`assigned.source_identity`). No suggestion text was used. No other fields changed.
