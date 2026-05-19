# Impeccable Design Contract Exceptions

## zero-entry-default

There are no global exceptions in the framework contract.

Workspace-specific exceptions live at:

```text
.spec/workspaces/<name>/impeccable-exceptions.md
```

Each exception must name one occurrence with `rule_id`, `artifact`, `selector_or_location`, and `justification`. The validator produces findings first, then applies matching waivers so the finding remains visible in `impeccable-audit.json` and `impeccable-audit.md`.

