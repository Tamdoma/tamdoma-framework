# dev-build-astro Spot-check Handoff Evidence

These are synthetic handoff checks against the migrated dispatch contract. They exercise the documented planner surface without invoking an external orchestrator harness.

## Direct Mode no-targets

Input:
```json
{"mode":"direct","objective":"Build a marketing landing page from this mockup","inputs":{"output_path":".","project_name":"marketing-site","mockup_path":"mockups/home.html"},"outputs":{"log_path":"/.spec/default/logs/dev-build-astro/spot-check-no-targets.md"}}
```

Resulting log entry:
```yaml
chosen_plan: ["phases/mockup-analysis", "phases/component-build", "phases/page-assembly", "phases/build-verify"]
rationale: "objective requires a build from mockup through page assembly and verification; omitted targets delegate local planning"
```

## Direct Mode empty-array

Input:
```json
{"mode":"direct","objective":"Apply a one-shot CSS class swap","subroutines":[],"inputs":{"output_path":".","project_name":"existing-site"},"outputs":{"log_path":"/.spec/default/logs/dev-build-astro/spot-check-empty-array.md"}}
```

Resulting log entry:
```yaml
chosen_plan: ["targeted/apply-change"]
rationale: "objective is one-shot CSS class swap; matches targeted fast-path"
```

## Blueprint Mode non-empty

Input:
```json
{"mode":"blueprint","objective":"Analyze the supplied mockup","subroutines":["phases/mockup-analysis"],"inputs":{"output_path":".","project_name":"blueprint-site","mockup_path":"mockups/home.html"},"outputs":{"log_path":"/.spec/default/logs/dev-build-astro/spot-check-blueprint.md"}}
```

Resulting log entry:
```yaml
chosen_plan: ["phases/mockup-analysis"]
rationale: "blueprint dispatch (controller-supplied); executed listed target exactly with no substitution"
```
