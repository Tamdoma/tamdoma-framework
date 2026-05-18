# Mini-Blueprint Quick Reference

## Phase Plan

```yaml
phases:
  - name: update-hero-copy
    skill: write-content
    objective: "Apply one approved hero-copy change to existing website copy."
    subroutines:
      - targeted/apply-change
    inputs:
      content_path: "/.spec/workspaces/website/deliverables/writing/pages/example/core-pages/homepage.md"
    outputs:
      deliverable_path: "/.spec/workspaces/website/deliverables/writing/pages/example/core-pages/homepage.md"
    checkpoint: false

  - name: update-home-mockup
    skill: design-create-mockup
    objective: "Reflect the approved hero-copy change in the existing homepage mockup."
    subroutines:
      - targeted/apply-change
    parallel-with: update-hero-copy
    inputs:
      mockup_path: "/.spec/workspaces/website/deliverables/design/mockups/example/home.html"
    outputs:
      deliverable_path: "/.spec/workspaces/website/deliverables/design/mockups/example/home.html"
    checkpoint: false

  - name: verify-copy-and-mockup
    skill: test-audit-deliverable
    objective: "Audit the updated copy and mockup deliverables."
    inputs:
      target_skill: design-create-mockup
      deliverable_paths:
        - "<filled-by-orchestrator:update-hero-copy>"
        - "<filled-by-orchestrator:update-home-mockup>"
    checkpoint: false

  - name: update-service-pages
    skill: write-content
    objective: "Apply the approved disclaimer to selected service pages."
    subroutines:
      - targeted/apply-change
    work:
      items:
        - drain-cleaning
        - water-heater-repair
        - sewer-line-repair
      parallel_max: 3
    inputs:
      content_path: "/.spec/workspaces/website/deliverables/writing/pages/example/service-pages/"
    outputs:
      deliverable_dir: "/.spec/workspaces/website/deliverables/writing/pages/example/service-pages/"
    checkpoint: false

  - name: final-audit
    skill: test-audit-deliverable
    objective: "Audit all mini-blueprint changes before operator approval."
    inputs:
      target_skill: write-content
      deliverable_paths:
        - "<filled-by-orchestrator>"
    checkpoint: true
```

## Rules

- The planner emits this block in its log; it does not write handoff JSON.
- `parallel-with` and `work.items[]` are scheduling hints for the orchestrator.
- `subroutines: []` intentionally delegates local planning to the target skill.
- Malformed plan blocks halt with `HALT: PLAN_PARSE_FAILED`.
