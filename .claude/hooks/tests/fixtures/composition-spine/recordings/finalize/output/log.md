---
skill: design-create-compositions
result: FAILED
status: failed
coverage: complete
local_plans:
  - finalize/composition-validator
inventory:
  - /.spec/workspaces/website/deliverables/design/compositions/spine/_composition-notes.md
  - /.spec/workspaces/website/deliverables/design/compositions/spine/_vocabulary-manifest.json
---

# Spine compositions finalize

## Summary

The composition-validator ran Gates 0-13 over `templates/service.json`. The run HALTs at Gate 1. The IA site tree marks Home (`/`) as CUSTOM, and `custom/home.json` is missing. Every other gate passes.

## Deliverables Created

- `_composition-notes.md`: the validation report
- `_vocabulary-manifest.json`: version 2 with rows service-body, trust-stats, service-extras and cta

## Decisions

- Route: `finalize`. Plan: `finalize/composition-validator`, chosen because the objective names validator gates only.
- Gates after Gate 1 ran read-only so the report lists every issue at once. They found no other issues.
- Gate 13 ran without `--phone`/`--email`/`--forms-config` because there is no business profile and no `forms.yaml` in the workspace.
- The SECONDARY list is the staged `_secondary-units.txt` (contact).

## Handoff Notes

- HALT: Gate 1 missing CUSTOM composition `custom/home.json` for `/`. Home has no writer unit in `manifest.yaml`. A writer must add the home unit, or the planner must reclassify Home in the IA, before the composer can build it. Then rerun finalize.
- `templates/service.json` itself is valid and needs no change.
