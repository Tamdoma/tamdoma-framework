# Workspace Impeccable Exceptions

## Purpose

Workspace exceptions allow an operator-approved design choice to waive one specific Impeccable audit finding without hiding the finding from review.

## Runtime Path

The validator reads:

```text
.spec/workspaces/<name>/impeccable-exceptions.md
```

The file is optional. Missing files mean no waivers.

## Required Shape

Use one row per occurrence:

| rule_id | artifact | selector_or_location | justification |
|---|---|---|---|
| side-tab | .spec/workspaces/website/deliverables/design/mockups/home.html | section[data-alert] | Legacy brand warning component retained for contractual parity. |

`rule_id`, `artifact`, and `justification` are required. `selector_or_location` is required when the artifact can contain more than one finding for the same rule.

## Validator Behavior

The validator produces findings first, then applies matching waivers. Matched waivers appear under `waivers` in `impeccable-audit.json` with the justification text intact. Waived findings remain visible in both JSON and Markdown reports and do not block phase advancement.

Unmatched waiver rows do not create success-shaped output. They remain review evidence that the exception file has drifted from the artifact.
