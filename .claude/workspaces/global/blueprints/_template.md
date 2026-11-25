---
name: [blueprint-name]
version: 1.0.0
type: blueprint
workspace_package: global
workspace_scope: global
artifact_root: docs/
planning_root: .spec/workspaces/global/
phases:
  - name: delegated-phase
    skill: prefix-skill-name
    checkpoint: false
    route: default
  - name: hard-pinned-phase
    skill: prefix-skill-name
    checkpoint: false
    route: <route-name>
  - name: development-forms-declaration
    skill: dev-build-astro
    checkpoint: false
    route: finalize/forms-declaration
  - name: development-build-verify
    skill: dev-build-astro
    checkpoint: false
    route: build-verify
  - name: resumed-phase-startup
    skill: admin-project-status
    checkpoint: false
  - name: next-phase-dispatch
    skill: prefix-skill-name
    checkpoint: false
    route: <route-name>
---

# [Project Type]

## Metadata
- **Name:** [blueprint-name]
- **Version:** 1.0.0
- **Replace Before Use:** Set `workspace_package`, `workspace_scope`, `artifact_root`, and `planning_root` to the real package and target paths for the new blueprint.

## Workflow Diagram

```text
USER REQUEST
  |
  v
ORCHESTRATOR
  |
  v
PHASE 1
  |
  v
DELIVERABLE + HANDOFF + LOG
  |
  v
[optional test-verify phase]
  |
  v
[optional checkpoint]
  |
  v
NEXT PHASE
```

## Communication Flow

```text
USER -> ORCHESTRATOR -> SUB-AGENT/SKILL -> ORCHESTRATOR -> USER
```

## Sub-Phase Conventions

Split phases only when `/.claude/workflow/phase-decomposition-rules.md` requires it.

Example website development group. Prep derives the page data. Follow the [website cohort close](../../../workflow/orchestrator/parallel.md#forkjoin-with-parallel-with) after component build.

```yaml
phases:
  - name: development-data-extraction-prep
    skill: dev-build-astro
    scope: data-extraction-prep
    route: data-extraction-prep
  - name: development-data-extraction
    skill: dev-build-astro
    scope: data-extraction
    parallelizable: true
    route: data-extraction-finalize
  - name: development-component-build
    skill: dev-build-astro
    scope: component-build
    route: component-build
    parallel-with: development-data-extraction
  - name: development-data-extraction-finalize
    skill: dev-build-astro
    scope: data-extraction-finalize
    route: data-extraction-finalize
  - name: development-foundation-data-verify
    skill: test-verify
    scope: foundation
    route: foundation-data
  - name: development-foundation-component-verify
    skill: test-verify
    scope: foundation
    route: foundation-component
    repairs_with: dev-build-astro
  - name: development-page-assembly-prep
    skill: dev-build-astro
    scope: page-assembly-prep
    route: page-assembly-prep
  - name: development-page-assembly
    skill: dev-assemble-batch
    scope: page-assembly
    parallelizable: true
  - name: development-page-assembly-finalize
    skill: dev-build-astro
    scope: page-assembly-finalize
    route: page-assembly-finalize
    checkpoint: true
  - name: development-forms-declaration
    skill: dev-build-astro
    checkpoint: false
    scope: forms-declaration
    route: finalize/forms-declaration
  - name: development-build-verify
    skill: dev-build-astro
    checkpoint: false
    scope: build-verify
    inputs:
      forms_path: /.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml
      analytics_config_path: /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml
    route: build-verify
  - name: development-render-verify
    skill: test-verify
    scope: render
    route: render
```

Within `development-data-extraction-finalize` the media publish stage `phases/site-media-publish` runs the publisher (`site-media-publisher.ts publish`) between `phases/media-asset-integration` and `phases/image-prop-wiring`.

Within `development-page-assembly-prep` the provision stage `prep/forms-provision` runs between `analytics/apply-config` and `phases/pre-page-gate`, provisioning Formspark forms into `unit-specs/form-keys.yaml`.

## Verification Phases

Insert explicit `test-verify` phases when a preceding phase:
- reshapes content into structured data
- maps content into component references
- renders pages or another fidelity-sensitive build
- expands section plans into final copy that is expensive to debug later

Typical subroutines:
- `verify/content-extraction-coverage`
- `verify/content-writing-coverage`
- `verify/component-coverage`
- `verify/invariant-adherence`
- `verify/render-coverage`
- `verify/image-coverage`

## Extension Points

Declare `extension_points:` only when this blueprint exposes extension attachment boundaries. Extension ids come from the extension registry and follow the `01p-extension-schema` kebab-case id format.

```yaml
extension_points:
  - after_phase: development-render-verify
    extension_ids:
      - analytics-audit
      - search-console-review
```

`extension_ids` order is insertion order for selected extension phases. `after_phase` may name the final phase to append selected work. Before-first attachment is out of scope for this wave.

## Phases

### Phase 1: [Name]
- **Agent:** [prefix]-[name]
- **Skill:** [prefix]-[skill]
- **Type:** [artifact | log]
- **Checkpoint:** [Yes/No]
- **Dispatch:** Delegates target selection to SKILL.md local planning: name a `route:` key whose `routes:` entry is empty (for example `default: []`), so the resolved route carries no subroutine list. Omitting `route:` on a skill that has a `routes:` map is an error; phases on skills with no `routes:` map (such as `admin-project-status`) carry no `route:` at all.

### Phase 2: [Name]
- **Agent:** [prefix]-[name]
- **Skill:** [prefix]-[skill]
- **Type:** [artifact | log]
- **Checkpoint:** [Yes/No]
- **Dispatch:** Hard-pins execution to a named route through the `route:` frontmatter key; the value must exist in the skill's `routes:` map and is the mandatory ordered subroutine list.

## Agent + Skill Assignments

| Phase | Agent | Skill | Type | Output |
|-------|-------|-------|------|--------|
| 1 | [prefix]-[a] | [prefix]-[s] | artifact | /.spec/[a]/deliverables/[type]/ |
| 2 | [prefix]-[b] | [prefix]-[s] | log | /.spec/[b]/deliverables/[type]/ |

## Handoffs

### Phase 1 → Phase 2
- [Requirements from Phase 1 output]

## User Checkpoints

1. After Phase [N]: [What to review]

## Constraints

1. One deliverable per phase
2. Include Handoff Notes in all outputs

---

# SETUP

1. Create agents using `/.claude/agents/_template/`
2. Create skills using `/.claude/skills/_template/`
3. Create root `/.spec/` structures only; workspace runtime state is launcher-owned
4. Update orchestrator's agent-workspace mapping
5. Customize the workflow diagram above for your project
6. Remove this section
