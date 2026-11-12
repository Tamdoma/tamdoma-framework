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

Example grouped execution (one prep/execution/finalize triple):

```yaml
phases:
  - name: development-data-extraction-prep
    skill: dev-build-astro
    scope: data-extraction-prep
    route: data-extraction-prep
  - name: development-data-extraction
    skill: dev-extract-batch
    scope: data-extraction
    parallelizable: true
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
    repairs_with: dev-extract-batch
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
      font_delivery_path: /.spec/workspaces/[workspace]/deliverables/design/components/[project]/_font-delivery.json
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

## Phase Contracts

Declare every cross-phase promise here before a downstream phase relies on it. Use `-` in both artifact columns when the contract is not tied to a framework-owned artifact path. `test-verify` rows may instead use a shape-validated `handoff:<snake_case_chain>` source and `runtime:<kebab-name>` consumer as labels rather than resolved paths; that form is rejected on non-`test-verify` rows. Advisory rows that wait on sibling-owned runtime work must include `owner created by issue <slug>` and `Promotion criterion: ...`.

### Blocking

| id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence |
|---|---|---|---|---|---|---|---|---|---|
| `template-handoff-shape` | delegated-phase | hard-pinned-phase | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TPL-001 | .claude/hooks/validation/validate-handoff-schema.ts |
| `template-operator-invariants` | delegated-phase | hard-pinned-phase | - | - | handoff-schema | hook | validate-handoff-schema | PCC-INV-001 | .claude/hooks/validation/validate-handoff-schema.ts |
| `section-shape-alignment` | delegated-phase | hard-pinned-phase | - | - | framework-verify | framework-verify-script | framework:verify | SCA-TPL-001 | .claude/hooks/scripts/scan-section-shape-alignment.ts |
| `template-parallelizable-skill-spawn-handoff` | delegated-phase | hard-pinned-phase | - | - | hook | hook | validate-parallel-execution | PXM-TPL-001 | .claude/hooks/validation/validate-parallel-execution.ts |
| `template-forms-build-verify-handoff` | development-forms-declaration | development-build-verify | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TPL-002 | .claude/hooks/validation/validate-handoff-schema.ts |
| `resume-state-park-and-dispatch` | resumed-phase-startup | next-phase-dispatch | - | - | hook | hook | validate-orchestrator-work | PCC-RST-001 | .claude/hooks/validation/validate-orchestrator-work.ts |

Upkeep owner for the section-shape-alignment row: `meta-create-blueprint; meta-update-skill-subroutines`.

Allowed `enforced_by`: `handoff-schema`, `hook`, `deterministic-deliverable-verification`, `skill-gate-script`, `test-verify`, `framework-verify`.

Allowed `blocks_at_kind`: `phase`, `checkpoint`, `hook`, `verification-phase`, `skill-gate-script`, `framework-verify-script`.

Upkeep owner for the parallelizable skill spawn handoff row: `meta-update-skill-subroutines`.

### Advisory

| id | produced_by | consumed_by | reason_blocking_not_owned |
|---|---|---|---|

### No Blocking Cross-Phase Contract

| phase | reason_no_blocking_contract |
|---|---|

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
