---
name: admin-review-handoff
description: Cross-check deliverables before spawning next agent (Blueprint mode) - verifies deliverable/change log, placeholder text, handoff notes, and QA log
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
