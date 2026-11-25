---
skill: design-compose-batch
result: DONE
coverage: complete
units:
  - unit_id: service
    result: done
    outputs:
      - /.spec/workspaces/isa/deliverables/design/compositions/templates/service.json
    findings: []
inventory:
  - /.spec/workspaces/isa/deliverables/design/compositions/templates/service.json
local_plans:
  - targeted/missing-slots
---

# isa-repair-b1

Repaired `page plumbing section hero slot image: missing` on the service template.

The fill comes from the assignment manifest, which assigns `/.spec/shared/business/media/photos/plumbing-team.jpg` to plumbing/hero/image. The photo map's entry for that source gives the web derivative `/.spec/shared/business/media/web/photos/plumbing-team.webp` at 1920x1280. It was written as a `by_page` member fill under `images[]` on the hero section. No shared `media_path` was written. There are no photo notes, so the alt text follows the wireframe brief.

No other section or field changed, apart from a sentence added to the hero rationale explaining the pick.
