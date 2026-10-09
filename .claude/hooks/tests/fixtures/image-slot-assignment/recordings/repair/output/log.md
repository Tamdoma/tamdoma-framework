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

Repaired one missing_slots item on the service template composition. The hero section (identity `hero` via `consumer`) gained `images: [{ slot: "image", media_path: ".spec/shared/business/media/photos/team-c.jpg" }]`, copied verbatim from the assignment manifest entry for page `plumbing`, section `hero`, slot `image`. No suggestion text was used. No other fields changed.

Note: the manifest `source_identity` has no leading slash. It was copied verbatim per the repair contract.
