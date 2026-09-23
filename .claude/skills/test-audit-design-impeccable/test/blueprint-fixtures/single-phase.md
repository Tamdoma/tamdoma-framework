---
name: single-phase-smoke
type: blueprint
phases:
  - name: mockups
    skill: design-create-mockup
    checkpoint: false
    route: variant-planner
  - name: mockups-content-verify
    skill: test-verify
    checkpoint: false
    route: mockup-content
  - name: mockups-impeccable-audit
    skill: test-audit-design-impeccable
    checkpoint: false
---
