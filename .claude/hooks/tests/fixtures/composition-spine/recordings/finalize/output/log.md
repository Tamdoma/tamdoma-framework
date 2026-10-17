---
skill: design-create-compositions
result: FAILED
coverage: complete
inventory:
  - /.spec/workspaces/website/deliverables/design/compositions/spine/_composition-notes.md
  - /.spec/workspaces/website/deliverables/design/compositions/spine/_vocabulary-manifest.json
local_plans:
  - finalize/composition-validator
---

# design-create-compositions finalize: spine

## Summary

Ran every composition-validator gate (0 through 13) over `templates/service.json` and `custom/home.json`. The service template passes all gates. The home composition halts on three gates.

## Deliverables Created

- `_composition-notes.md`: validation report.
- `_vocabulary-manifest.json`: 4 rows from the service template (`service-body`, `trust-stats`, `service-extras`, `cta`). The home rows `home-intro` and `home-cta` are withheld because they fail Gate 8.

## Decisions

```yaml
execution_log_entry:
  chosen_plan: ["finalize/composition-validator"]
  rationale: "Handoff route is finalize and the objective names the validator gates."
```

- All gates ran in order instead of stopping at the first halt, so the report lists every failure. The validator does not change composition files.
- Gate 8 used `section.props` as the resolved props, matching `extract-template-family.ts` and `verify-composition-rules-fixtures.js`.
- Gates 12 and 13 ran without `--mockup` (no composition `manifest.yaml`), without `--phone`/`--email` (`/.spec/shared/business/` is missing) and without `--forms-config` (no project `forms.yaml`).

## Handoff Notes

Blocking findings:

1. Gate 8 `SECTION_FIELD_EMPTY` (producer: composer). The home sections `home-intro` and `home-cta` are props-only but have no `props` object. Their values live only in `binding.props`.
2. Gate 11 `ORPHAN_SECTION [home]` (producer: writer). The writer manifest has no unit for route `/`.
3. Gate 4 item 5 (producer: composer). `custom/home.json` uses `content_mapping` where `composition-v1` requires `content_source`.

Warning: the home copy says "Spine Fixture Plumbing" in "Fairbrook, OH". The IA and writer pages say "Spine Plumbing Co" in Harrison.
