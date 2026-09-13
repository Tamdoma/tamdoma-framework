# Mockup Orchestration Reference

## Page Mockups Mode Parallel Flow

The leaf-static `phases/whole-skill-page-mockups` subroutine executes the page-mockup process inline. When an orchestrator intentionally splits Page Mockups Mode into prep, build, and finalize agents, use this flow:

```
Phase 1: PREP (1 agent)                     Phase 2: BUILD (up to 5 parallel)      Phase 3: FINALIZE (1 agent)
-------------------                          ------------------------                ----------------------
resolved route: prep/page-planner        resolved route: build/page-builder      resolved route: finalize/page-assembler
                                             (one agent per page type)
1. Read handoff + validate                   1. Read own page entry only             1. Read assignments YAML
2. Read IA page inventory                    2. Read IA section order                2. Verify all page files exist
3. Read component library                    3. Read writer content                  3. Component class fidelity check
4. Extract locked aesthetic                  4. Read component library               4. Placeholder content check
5. Load tokens                               5. Load tokens + Tailwind config        5. Locked aesthetic consistency
6. Write _page-assignments.yaml              6. Compose page from components         6. Write _page-mockup-notes.md
                                             7. Apply locked aesthetic               7. Write execution log
                                             8. Write [page-type].html
```

## Orchestrator Flow

1. Spawn prep agent with master handoff -> outputs `_page-assignments.yaml`
   - Master handoff must include: `component_library_path`, `chosen_variant_path`, `ia_path`
   - Prep handoff must include `outputs.deliverable_path` pointing to the assignments YAML
2. Read `outputs.deliverable_path` from prep handoff to locate `_page-assignments.yaml`
3. Read assignments YAML to get `meta.total_pages` and per-page entries
4. Create per-page handoffs -- each must include:
   - ALL manifest-required inputs: `pages`, `content_path`, `output_path`, `design_system_path` (from master handoff)
   - Subroutine-specific inputs: `page_type`, `assignments_path`, `master_handoff_path`
   - a resolved route carrying `build/page-builder` (via the phase `route:` key or `handoff.route`)
   - `user_confirmation.proceed: true`
   - `outputs.deliverable_path` pointing to `[page-type].html`
   - `outputs.log_path` pointing to per-page log
5. Spawn up to `parallel_max` (5) build agents concurrently
   - Wave 1: pages 1 through min(total_pages, parallel_max)
   - Wave 2+: remaining pages, if any
6. After all builds return DONE, spawn finalize agent with `assignments_path`, `output_path`, `master_handoff_path`, `design_system_path`

**Page-mockups output directory:** `/.spec/workspaces/[workspace]/deliverables/design/page-mockups/[project]/` (separate from variant output at `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/`)
