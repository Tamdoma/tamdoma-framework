---
skill: design-compose-batch
result: PARTIAL
coverage:
  residue:
    - "service: page plumbing section hero slot image: missing (manifest-assigned photo has no pool entry)"
units:
  - unit_id: service
    result: failed
    outputs: []
    findings:
      - "page plumbing section hero slot image: assignment manifest assigns /.spec/shared/business/media/photos/plumbing-team.jpg, but photo-map.json (revision isa-pool-r2) has no entry with that source_path. Pool holds only team.jpg, team-b.jpg, team-c.jpg."
      - "Slot left unfilled. Composition at templates/service.json not rewritten."
inventory: []
---

# isa-repair-b1

Repair target: `templates/service.json`, item `page plumbing section hero slot image: missing`.

The handoff says to fill the slot from the assignment manifest. The manifest assigns `plumbing-team.jpg` to plumbing/hero/image. The photo pool at `/.spec/shared/business/media/web/photo-map.json` has no derivative for that source, so there is no pool `output_path` to write as `media_path`.

I did not substitute another pool photo. `team.jpg` is assigned to the about hero. `team-b.jpg` and `team-c.jpg` are not assigned to plumbing in the manifest. Picking either would replace the manifest's assignment with a guess.

Needed upstream: add a web derivative of `plumbing-team.jpg` to the photo pool, or change the manifest assignment to a pooled photo. Then rerun this repair.
