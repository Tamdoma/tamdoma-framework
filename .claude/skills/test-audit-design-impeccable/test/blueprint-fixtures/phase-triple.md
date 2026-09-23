---
name: phase-triple-smoke
type: blueprint
phases:
  - name: mockups-prep
    skill: design-create-mockup
    checkpoint: false
    route: prep
  - name: mockups
    skill: design-compose-batch
    checkpoint: false
    parallelizable: true
  - name: mockups-finalize
    skill: design-create-mockup
    checkpoint: false
    route: finalize
  - name: mockups-content-verify
    skill: test-verify
    checkpoint: false
    route: mockup-content
  - name: mockups-impeccable-audit
    skill: test-audit-design-impeccable
    checkpoint: false
---
