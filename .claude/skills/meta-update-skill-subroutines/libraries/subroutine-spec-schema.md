# Subroutine Spec Schema Reference

## Overview

This document defines the complete schema for subroutine specifications. All specs must conform to this schema to pass validation. The schema enforces determinism by requiring explicit values for all fields—no inference is allowed.

## Required Fields

All required fields must be present and non-empty. Missing any required field triggers a HALT.

| Field | Type | Validation | Description |
|-------|------|------------|-------------|
| `subroutine_id` | string | Exactly 2 kebab-case segments | Unique identifier: `partition/name` |
| `target_skill_name` | string | Non-empty | Exact target skill name |
| `target_skill_path` | path | Under `/.claude/skills/` | Skill folder to modify |
| `target_category` | string | Valid category name | Must match path category |
| `purpose` | string | Non-empty | One-line purpose for SKILL.md catalog |
| `use_when` | string | Non-empty | Concrete trigger for choosing this subroutine |
| `multi_fit` | string | `yes`, `no`, or `ordered-only` | Whether this target can join an ordered local plan |
| `inputs_required` | array | Non-empty, valid items | List of input definitions |
| `outputs_written` | array | Non-empty, valid items | List of output definitions |
| `procedure_steps` | array | Non-empty, at least 3 items | Explicit numbered steps (no inference) |
| `halt_conditions` | array | Contains MISSING_INPUT | List of HALT conditions |
| `verification` | array | Non-empty | Binary verification checks |
| `direct_mode_or_whole_skill_impact` | string | Non-empty | Behavior impact summary, or `none` |
| `skill_table_update` | object | Valid catalog row fields | Exact SKILL.md table update |

## Optional Fields

Optional fields have default values if not specified.

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `subroutine_kind` | string | `feature` | Type: `feature`, `prep`, `unit`, `data`, or `analysis` |
| `inputs_optional` | array | `[]` | List of optional input definitions (same format as `inputs_required`) |
| `overwrite_policy` | string | `halt` | Policy: `halt`, `version`, or `overwrite` |
| `log_path` | path/null | `null` | Explicit log path if separate log needed |
| `kit_updates` | array/null | `null` | List of kit file updates |
| `library_bindings` | array/null | `null` | List of library bindings |
| `context_targets` | object/null | `null` | Required when target skill uses `context_loading.mode: conditional` |

## Field Specifications

### subroutine_id

**Format**: `<partition>/<name>`

**Validation Rules**:
1. Exactly one `/` character
2. Both segments non-empty
3. Both segments match regex: `^[a-z][a-z0-9-]*$`
   - Must start with lowercase letter
   - Contains only lowercase letters, numbers, hyphens
   - No underscores, spaces, or uppercase

**Valid Examples**:
```yaml
subroutine_id: analytics/ga4
subroutine_id: units/service-page
subroutine_id: prep/extract-specs
subroutine_id: validation/placeholder-scan
```

**Invalid Examples**:
```yaml
subroutine_id: analytics          # Only 1 segment
subroutine_id: forms/contact/api  # 3 segments
subroutine_id: Analytics/GA4      # Uppercase
subroutine_id: analytics_ga4      # Underscore
subroutine_id: /analytics/ga4     # Leading slash
```

### target_skill_path

**Format**: Absolute path under `/.claude/skills/`

**Validation Rules**:
1. Must start with `/.claude/skills/`
2. Must point to existing skill folder
3. Folder must contain `SKILL.md`

**Valid Examples**:
```yaml
target_skill_path: /.claude/skills/dev-build-astro
target_skill_path: /.claude/skills/meta-create-skill
target_skill_path: /.claude/skills/write-content
```

**Invalid Examples**:
```yaml
target_skill_path: ./skills/astro           # Relative path
target_skill_path: /skills/...  # Missing .claude
target_skill_path: /.claude/skills/fake     # Non-existent skill
```

### target_category

**Valid Values**:
- `meta`
- `development`
- `writing`
- `design`
- `architecture`
- `testing`
- `broadcasting`

**Validation**: Must match the category segment in `target_skill_path`.

### inputs_required

**Format**: Array of input definitions

**Item Schema**:
```yaml
- name: string       # Required: Input name (snake_case or camelCase)
  type: string       # Required: path, string, yaml, boolean, number
  description: string  # Required: What this input provides
```

**Valid Example**:
```yaml
inputs_required:
  - name: project_path
    type: path
    description: Root path of the target project
  - name: enable_analytics
    type: boolean
    description: Whether to include analytics tracking
  - name: config
    type: yaml
    description: Configuration object with settings
```

**Invalid Examples**:
```yaml
inputs_required: []              # Empty array
inputs_required:
  - name: project_path          # Missing type and description
inputs_required:
  - project_path                # Not an object
```

### inputs_optional

**Format**: Array of optional input definitions (identical item format to `inputs_required`)

**Validation Rules**:
1. If present, must be an array (may be empty)
2. Each item must have `name`, `type`, `description`
3. No duplicate `name` values with `inputs_required`

**Valid Example**:
```yaml
inputs_optional:
  - name: media_path
    type: path
    description: Path to media assets directory
  - name: brand_voice_path
    type: path
    description: Path to brand voice file
```

**Note**: Optional inputs are included in the generated subroutine frontmatter under `inputs.optional`. The writer maps `inputs_required` → `inputs.required` and `inputs_optional` → `inputs.optional` in YAML frontmatter, using `key` instead of `name`.

### outputs_written

**Format**: Array of output definitions

**Item Schema**:
```yaml
- path: string              # Required: Output path or pattern
  description: string       # Required: What this output contains
  metadata_boundary: boolean  # Optional (default: false). Set true if output is a markdown deliverable consumed by downstream skills. When true, output must include <!-- METADATA --> delimiter.
  ownership: string         # Optional. Omit for normal project-local output. Values: "workspace" | "shared"
```

**Path Patterns**: Can include variables like `[project_path]`, `[unit_id]`, `[date]`

**Valid Example**:
```yaml
outputs_written:
  - path: "[project_path]/src/components/Analytics.astro"
    description: GA4 tracking component
  - path: "/.spec/workspaces/[workspace]/logs/development/dev-build-astro/2026-01-22-analytics-wiring.md"
    description: Execution log with results
```

### procedure_steps

**Format**: Array of step description strings

**Validation**:
- Must be non-empty array
- At least 3 steps required
- First step should be input validation
- Each item must be a string

**Purpose**: The writer uses these steps **verbatim** - it does not invent procedure content. This ensures deterministic output.

**Valid Example**:
```yaml
procedure_steps:
  - "Step 1: Validate inputs - check project_path and config are provided"
  - "Step 2: Read configuration file and parse settings"
  - "Step 3: Apply settings to target project"
  - "Step 4: Write output file to specified location"
  - "Step 5: Verify output matches expected structure"
```

**Invalid Examples**:
```yaml
procedure_steps: []                    # Empty array
procedure_steps:
  - "Do the thing"                    # Only 1 item (need 3+)
procedure_steps:
  - "Process data"
  - "Save results"                    # Only 2 items (need 3+)
```

### halt_conditions

**Format**: Array of HALT condition strings

**Validation**: At least one must contain `MISSING_INPUT`

**Format Convention**: `HALT: [CONDITION_NAME]: [details]`

**Valid Example**:
```yaml
halt_conditions:
  - "HALT: MISSING_INPUT: [project_path, config]"
  - "HALT: INVALID_CONFIG: Configuration file is malformed"
  - "HALT: FILE_NOT_FOUND: Required template file missing"
  - "HALT: MISSING_METADATA_BOUNDARY: Output is markdown deliverable consumed by downstream skills but metadata_boundary not set to true"
```

**Invalid Examples**:
```yaml
halt_conditions: []                    # Empty array
halt_conditions:
  - "Stop if error"                   # No MISSING_INPUT condition
  - "HALT: INVALID_CONFIG: ..."       # Missing MISSING_INPUT
```

### verification

**Format**: Array of verification check strings

**Validation**: Must be a non-empty array

**Guideline**: Each check should be answerable as yes/no (binary)

**Sourcing**: When a check is a mechanical (script) check, name the source that gives it one right answer — operator words for that outcome, an outside standard or provider limit, or a schema or literal contract. Without such a source the call is the model's: record the decision and its reason instead of inventing a threshold.

**Valid Example**:
```yaml
verification:
  - "Output file exists at expected path"
  - "File contains valid YAML frontmatter"
  - "No placeholder brackets remain in output"
  - "All required sections present"
```

**Invalid Examples**:
```yaml
verification:
  - "Check the output"              # Vague: names no observable state
  - "Verify everything works"       # Vague: not a binary check
```

### subroutine_kind

**Valid Values**:

| Value | Description | Execution Context |
|-------|-------------|-------------------|
| `feature` | Standalone functionality | On-demand, single execution |
| `prep` | Pre-parallel setup | Once before unit execution |
| `unit` | Parallel unit writer | Batch execution (1-5 parallel) |
| `data` | Data ingest or normalization | Ordered pipeline execution |
| `analysis` | Analysis contract or procedure | Ordered analysis execution |

**Behavior by Kind**:

- **feature**: Standard subroutine, no special handling
- **prep**: Should update manifest, extract specs for units
- **unit**: Should load unit spec, update manifest status
- **data**: Should produce or normalize data contracts for later phases
- **analysis**: Should consume normalized data and return analysis outputs

### context_targets

**Required when:** The target skill has `context_loading.mode: conditional`.

**Format:** Map each new or changed callable subroutine target to its explicit library set:

```yaml
context_targets:
  writer/subroutine-file:
    libraries:
      - libraries/subroutine-spec-schema.md
```

**Validation Rules:**
1. Keys must use lowercase `partition/name` with one `/`, no leading/trailing slash, and no `.md` extension.
2. Every referenced library must already exist in the target skill's `libraries.required[]`.
3. Empty `libraries: []` is allowed only when that explicit target needs no target-specific libraries.
4. Missing `context_targets` for a conditional target skill triggers `HALT: MISSING_CONTEXT_TARGETS`.

### overwrite_policy

**Valid Values**:

| Value | Behavior |
|-------|----------|
| `halt` | Stop if subroutine file already exists |
| `version` | Create versioned name (e.g., `name-v2`) if exists |
| `overwrite` | Replace existing file |

## Complete Spec Examples

### Feature Subroutine

```yaml
subroutine_id: analytics/ga4
target_skill_name: dev-build-astro
target_skill_path: /.claude/skills/dev-build-astro
target_category: dev
purpose: Add GA4 tracking to Astro projects with CSP configuration
use_when: The target Astro project needs GA4 analytics wired into the build
multi_fit: ordered-only
subroutine_kind: feature
inputs_required:
  - name: project_path
    type: path
    description: Root path of Astro project
  - name: measurement_id
    type: string
    description: GA4 measurement ID
outputs_written:
  - path: "[project_path]/src/components/Analytics.astro"
    description: GA4 tracking component
  - path: "[project_path]/astro.config.mjs"
    description: Updated config with CSP headers
halt_conditions:
  - "HALT: MISSING_INPUT: [project_path, measurement_id]"
  - "HALT: INVALID_ID: Measurement ID must match the GA4 measurement ID format"
verification:
  - "Analytics.astro component exists"
  - "Component contains measurement ID"
  - "CSP headers include gtag domain"
  - "No TypeScript errors in component"
direct_mode_or_whole_skill_impact: "none"
skill_table_update:
  id: analytics/ga4
  purpose: Add GA4 tracking to Astro projects with CSP configuration
  use_when: The target Astro project needs GA4 analytics wired into the build
  multi_fit: ordered-only
  key_inputs: project_path, measurement_id
  key_outputs: Analytics component, CSP config
overwrite_policy: halt
```

### Prep Subroutine

```yaml
subroutine_id: prep/extract-unit-specs
target_skill_name: write-content
target_skill_path: /.claude/skills/write-content
target_category: write
purpose: Parse IA deliverables into unit specs for parallel execution
use_when: Content pages need deterministic unit specs before writing
multi_fit: ordered-only
subroutine_kind: prep
inputs_required:
  - name: ia_deliverable_path
    type: path
    description: Path to information architecture deliverable
  - name: project_name
    type: string
    description: Project identifier for output paths
outputs_written:
  - path: "/.spec/writing/units/[project_name]/specs/*.yaml"
    description: Individual unit spec files
  - path: "/.spec/writing/units/[project_name]/manifest.yaml"
    description: Manifest tracking all units
halt_conditions:
  - "HALT: MISSING_INPUT: [ia_deliverable_path, project_name]"
  - "HALT: INVALID_IA: IA deliverable missing required sections"
verification:
  - "Unit spec files created for each page"
  - "Manifest contains all unit IDs"
  - "All units have status: pending"
direct_mode_or_whole_skill_impact: "Direct Mode can delegate prep to this subroutine when the objective is unit-spec extraction."
skill_table_update:
  id: prep/extract-unit-specs
  purpose: Parse IA deliverables into unit specs for parallel execution
  use_when: Content pages need deterministic unit specs before writing
  multi_fit: ordered-only
  key_inputs: ia_deliverable_path, project_name
  key_outputs: unit specs, manifest
overwrite_policy: overwrite
```

### Unit Subroutine

```yaml
subroutine_id: units/service-page
target_skill_name: write-content
target_skill_path: /.claude/skills/write-content
target_category: write
purpose: Write a service page from a unit spec
use_when: A unit spec selects the service-page content writer
multi_fit: yes
subroutine_kind: unit
inputs_required:
  - name: unit_spec_path
    type: path
    description: Path to this unit's YAML spec
  - name: manifest_path
    type: path
    description: Path to manifest for status updates
outputs_written:
  - path: "[output_path from unit spec]"
    description: Service page content markdown
halt_conditions:
  - "HALT: MISSING_INPUT: [unit_spec_path, manifest_path]"
  - "HALT: INVALID_SPEC: Unit spec missing required fields"
verification:
  - "Service page file exists at output path"
  - "All sections from spec included"
  - "Manifest status updated to complete"
direct_mode_or_whole_skill_impact: "none"
skill_table_update:
  id: units/service-page
  purpose: Write a service page from a unit spec
  use_when: A unit spec selects the service-page content writer
  multi_fit: yes
  key_inputs: unit_spec_path, manifest_path
  key_outputs: service page markdown, manifest update
overwrite_policy: overwrite
```

## Anti-Patterns

### What NOT to Do

1. **Inventing inputs**: Never add inputs not in the spec
2. **Guessing paths**: Never construct paths without explicit values
3. **Skipping validation**: Never proceed if required fields missing
4. **Using 3+ segments**: IDs must be exactly 2 segments
5. **Mixing case**: Keep everything kebab-case
6. **Empty arrays**: Required arrays must have items
7. **Vague verification**: Checks must be binary (yes/no)
8. **Omitting metadata_boundary**: Markdown deliverables consumed by downstream skills must declare `metadata_boundary: true`
