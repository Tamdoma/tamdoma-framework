---
skill: design-create-compositions
result: FAILED
coverage: complete
halt: COMPONENT_SHAPE_UNDECLARED
local_plans:
  - finalize/composition-validator
inventory:
  - /.spec/workspaces/website/deliverables/design/compositions/spine/_secondary-units.txt
  - /.spec/workspaces/website/deliverables/design/compositions/spine/_composition-notes.md
  - /.spec/workspaces/website/deliverables/design/compositions/spine/_vocabulary-manifest.json
---

# design-create-compositions: spine finalize

## Summary

Every composition-validator gate ran over `custom/home.json` and `templates/service.json`. The run halts at Gate 4.7 with `COMPONENT_SHAPE_UNDECLARED: //hero shape=body-prose component=comp-section-content`. No entry in `_component-map.json` declares `consumes_shape`, so every bound section fails membership: `comp-section-content`, `comp-section-stats` and `comp-section-cta`, plus `comp-hero-service` in the map sweep. All other gates pass: 0, 1, 2, 3, 4, 4.5, 4.6, 8, 9, 10, 11, 12 and 13. Gates 5 and 6 have nothing to check.

## Deliverables Created

- `_secondary-units.txt`: rewritten with comments only. The IA SECONDARY row `/contact/` has no writer unit.
- `_composition-notes.md`: the full validation report.
- `_vocabulary-manifest.json`: 6 consumer rows. The compositions are valid apart from the map gap, so these rows will not change after the map repair.

## Decisions

- The validator did not edit the component map. The fix belongs to its producer.
- `service-extras` lists only `plumbing` in the manifest because the conditional section is absent on `drain-cleaning`.
- Gate 13 used the main phone and email from `business/info.md`. `facts/gbp-profiles.yaml` is absent.

## Handoff Notes

- Route the repair to `design-create-components`: add `consumes_shape` to `comp-section-content` (`body-prose`, `list-items`), `comp-section-stats` (`stats`), `comp-section-cta` (`cta`) and `comp-hero-service`. Then rerun this finalize.
- Send to the writer: the copy says "Spine Plumbing Co" in Harrison, but `business/info.md` says "Spine Fixture Plumbing" in Fairbrook.
