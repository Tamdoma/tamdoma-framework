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
      - "page plumbing section hero slot image: manifest entry found, assigned source_identity .spec/shared/business/media/photos/team-c.jpg (derivative_hash oh-team-c, pool_revision isa-pool-r2)"
      - "TEMPLATE page: nothing written into the shared template section; the slot binds per entity through the manifest entry"
inventory:
  - /.spec/workspaces/isa/deliverables/design/compositions/templates/service.json
local_plans:
  - targeted/missing-slots
---

# isa-repair-b1

Repair kind `missing_slots` on template unit `service`.

The item `page plumbing section hero slot image: missing` matches the assignment manifest entry for page `plumbing`, section `hero` (the section's `consumer`), slot `image`. The assigned photo is `.spec/shared/business/media/photos/team-c.jpg`.

`service` is a template composition, so no `media_path` was written into the shared hero section. Writing one member's photo there would apply it to every family member. Content extraction resolves each member's `images[]` from the manifest. The composition was written back unchanged.
