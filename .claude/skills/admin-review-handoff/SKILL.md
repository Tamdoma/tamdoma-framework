---
name: admin-review-handoff
description: |
  Cross-checks deliverables before spawning the next agent in Blueprint mode. Verifies the deliverable or change log exists at the expected path, no placeholder text remains, the Handoff Notes section is present, and the QA log exists, reading /.spec/schema.md for agent-specific requirements. Use it between phases to catch incomplete handoffs before they propagate to the next agent.
disable-model-invocation: true
user-invocable: true
---

# admin-review-handoff

Cross-check deliverables before spawning next agent (Blueprint mode).

## Usage

```
/admin-review-handoff [from-agent] [to-agent]
```

## Checks

- Deliverable/change log exists at expected path
- No placeholder text remaining
- Handoff Notes section present
- QA log exists

Read `/.spec/schema.md` for agent-specific requirements.
