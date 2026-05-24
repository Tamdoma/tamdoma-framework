# Subroutine: validation/markdown-field-coverage

## Purpose

Validate that `_component-map.json` marks writer-authored prose props with `markdownFields` before `dev-build-astro` consumes the component map.

## Rule

Every component that renders writer-content prose props declares a non-empty `markdownFields` array. Container components that only arrange child blocks omit `markdownFields` entirely. Do not use `markdownFields: []`.

## Inputs

| Field | Type | Required | Description |
|---|---|---|---|
| `component_map_path` | path | Yes | Path to `_component-map.json`. |
| `component_library_path` | path | Yes | Path to `_component-library.html` used as the component source. |

## Validation

- [ ] Every listed `markdownFields` value names a prop rendered by that component.
- [ ] Components with writer prose examples in the component library declare `markdownFields`.
- [ ] Components without markdown-bearing props omit `markdownFields` entirely.
- [ ] No component declares `markdownFields: []`.

The positive fixture intentionally keeps the block-populated and container-omitting cases in one component-map file so the validator proves both halves of the rule in the same library context.

## Halt

`MARKDOWN_FIELD_COVERAGE_FAILED: [component id] [reason]`
