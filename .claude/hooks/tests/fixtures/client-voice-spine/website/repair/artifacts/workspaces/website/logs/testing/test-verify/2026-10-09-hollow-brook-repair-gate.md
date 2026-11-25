---
skill: test-verify
result: DONE
status: failure
coverage: complete
local_plans:
  - verify/content-writing-coverage
inventory:
  - /.spec/workspaces/website/logs/testing/test-verify/website-repair-gate-001/findings.json
  - /.spec/workspaces/website/logs/testing/test-verify/website-repair-gate-001/repairs.json
---

# FIXTURE content-writing-verify log: website-repair-gate-001

## Summary

FAIL. One violation on `core-pages/homepage.md`.

## Findings

- homepage (violations): the hero line "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last." drops the state; rewrite it to say Summit, NJ.
