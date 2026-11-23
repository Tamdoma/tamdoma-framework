# Input Manifest Schema

## Scope

**Read this when:** Defining input requirements for a skill's frontmatter.
**Skip this when:** Skill has no manifest (uses fallback Input section parsing).

## Overview

The input manifest is an **optional** YAML block in skill frontmatter that declares the `handoff.inputs.*` contract. When present, it enables:

1. **Lightweight validation** - Orchestrator can validate inputs without reading full SKILL.md (~485 token savings)
2. **Hook enforcement** - `validate-handoff-schema.ts` rejects handoffs missing required inputs
3. **Path security** - Inputs with `type: path` are validated against traversal attacks

Blueprint phases may also declare an `inputs:` mapping. During blueprint-mode handoff drafting, those phase inputs are copied into `handoff.inputs` before manifest variants are evaluated. Existing handoff inputs and user overlays remain more specific than blueprint phase inputs.

## Schema

```yaml
inputs:
  required:                             # Inputs the skill cannot proceed without
    - key: <handoff_input_key>          # The handoff.inputs.* key name
      type: <type>                      # string|path|boolean|number|integer|array|enum|object
      path_class: <path_class>          # Optional for type:path; workspace-artifact-root|write-destination
      description: "<description>"      # Human-readable description
  optional:                             # Inputs with defaults or graceful fallbacks
    - key: <handoff_input_key>
      type: <type>                      # string|path|boolean|number|integer|array|enum|object
      default: <default_value>          # Value used if not provided
  variants:                             # Conditional requirements
    - when:                             # Condition object (single field match)
        <input_key>: "<value>"          # Matches when handoff.inputs[key] === value
      required:                         # Additional required inputs when condition matches
        - key: <handoff_input_key>
          type: <type>                  # string|path|boolean|number|integer|array|enum|object
          description: "<description>"
  one_of:                               # "At least one" / "exactly one" constraints (optional)
    - mode: any_of                      # any_of|exactly_one
      keys: [key_a, key_b]              # 2+ handoff.inputs keys
      description: "key_a OR key_b"     # Optional human explanation
      when_mode: [direct]                 # Optional: only enforce in these modes (blueprint|direct)
```

## Type Reference

| Type | Description | Hook Validation |
|------|-------------|-----------------|
| `string` | Any string value | Must be non-empty string |
| `path` | File or directory path | Security hardened (see below) |
| `boolean` | true/false | Must be boolean type |
| `number` | Numeric value | Must be a finite number |
| `integer` | Whole numeric value | Must be a finite number and satisfy `Number.isInteger` |
| `array` | List of values | Must be array type |
| `enum` | One of allowed values | Define `values: [...]` in manifest |
| `object` | Structured object | Existence check only (typeof === 'object') |

`path_class: workspace-artifact-root` marks a `type: path` input as the root of real artifacts owned by the active named workspace. `path_class: write-destination` marks a `type: path` input as a destination the skill will write, verified with path security only (no existence check, no workspace placement). Valid values are `workspace-artifact-root` and `write-destination`, and `path_class` is invalid on non-path entries. The same active-named-root predicate also governs `outputs.deliverable_path` and `outputs.deliverable_dir`; output fields do not carry a caller-authored `path_class`, and `outputs.log_path` does not gain artifact-root authority.

### Array item typing (optional)

For `type: array`, optionally specify `items_type` for basic element validation:

```yaml
inputs:
  required:
    - key: deliverable_paths
      type: array
      items_type: path   # path|string
      description: "One or more repo-relative deliverable paths"
```

### Path Security Rules

For `type: path` inputs (and all output paths), hooks enforce:

1. **No traversal.** A `..` segment is forbidden. Both `/` and `\` separate segments. Names such as `[...home].astro` and `a..b` are valid.
2. **No absolute Windows paths**: Rejects `C:\...` or `D:\...`
3. **No UNC paths**: Rejects `\\server\share` or `//server/share`
4. **No sensitive paths.** The check rejects `.git`, `.env`, `.envrc`, `.env.local`, and `.env.*.local` segments at any depth. It also rejects `secret` and `secrets` as non-final segments. These names are matched case-insensitively. The segment rule allows names such as `credentials.astro`, `.env.production`, `.env.development`, and `.env.example`.
5. **Repo-relative only.** The check accepts `.`, paths starting with an ASCII letter, digit, or underscore, and paths starting with an approved prefix such as `./`, `/.spec/`, `/.claude/`, or `/.temp/`. A leading slash is also allowed for paths rooted in the active named workspace, such as `/website/src/pages/[...home].astro` when `website` is active.

For `path_class: workspace-artifact-root`, hooks additionally require the normalized path to equal or descend from the `<workspace>/` named by the root `/.spec/orchestrator/state.md` activation sentinel. Validation fails when the sentinel has no active workspace or names `global`, which has no physical artifact root. This class permits a not-yet-created target, so it does not perform the ordinary on-disk existence check. For `path_class: write-destination`, hooks enforce path security alone: no existence check and no workspace placement requirement.

## Examples

### Simple Skill (No Variants)

```yaml
inputs:
  required:
    - key: wireframe_path
      type: path
      description: "Wireframe markdown file to convert"
  optional:
    - key: include_nav
      type: boolean
      default: true
```

### Skill with Variants (Conditional Inputs)

**[WARN] Use variants only for explicit handoff-level switches** (e.g., `subroutine` dispatch). Do NOT use variants for values that can be derived from a required file input (e.g., `location_addresses` can be derived from `business_info_path`).

```yaml
inputs:
  required:
    - key: business_info_path
      type: path
      description: "Structured business info file"
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Where to write deliverables"
  optional:
    - key: subroutines
      type: string[]
      description: "Optional ordered dispatcher targets (partition/name)"
  variants:
    - when:
        subroutines: ["forms/formspark"]
      required:
        - key: form_action
          type: string
          description: "Endpoint for form submit"
    - when:
        subroutines: ["units/service-page"]
      required:
        - key: unit_spec_path
          type: path
          description: "Unit spec YAML for the specific page"
```

### Skill with Enum Type

```yaml
inputs:
  required:
    - key: output_format
      type: enum
      values: [markdown, html, json]
      description: "Output format for the deliverable"
```

### Skill with one_of (A OR B)

Use `one_of` when a contract is inherently "A OR B" and you want hooks to enforce it deterministically.

**Presence semantics (used by hooks):**
- `boolean`: present iff `=== true`
- `number`: present iff finite number
- `string` / `path` / `enum`: present iff non-empty string
- `array`: present iff length > 0
- `object`: present iff non-null object (not array)

```yaml
inputs:
  required:
    - key: output_path
      type: path
      description: "Where to write deliverables"
  optional:
    - key: design_system_path
      type: path
      description: "Design tokens path"
    - key: use_smart_defaults
      type: boolean
      default: false
      description: "Use embedded defaults instead of tokens"
  one_of:
    - mode: any_of
      keys: [design_system_path, use_smart_defaults]
      when_mode: [direct]
      description: "Provide a design system path OR set use_smart_defaults=true (Direct mode only)"
      # when_mode: [direct] means this constraint is only enforced in Direct mode.
      # blueprint-mode flows enforce design_system_path as a hard required input.
```

## CLI Access

Orchestrator inspects registered manifests via CLI. This command does not validate manifest structure:

```bash
bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill-name>
```

**Success output (exit 0):**
```json
{
  "name": "design-create-mockup",
  "path": ".claude/skills/design-create-mockup/SKILL.md",
  "workspace": "design",
  "inputs": {
    "required": [
      { "key": "wireframe_path", "type": "path", "description": "..." }
    ],
    "optional": [...],
    "variants": [...]
  }
}
```

**Failure output (exit 1):**
```
Error: Skill 'unknown-skill' not found
```

## Fallback Behavior

When a skill has no `inputs:` manifest:

1. Orchestrator falls back to reading the skill's `## Input` section
2. Hooks skip input validation (backward compatible)
3. All existing skills work unchanged

## Migration Guide

To add a manifest to an existing skill:

1. Read the skill's `## Input` / `### Required Inputs` section
2. Identify required vs optional inputs
3. Identify conditional inputs (if any)
4. Add `inputs:` block to frontmatter
5. Inspect the registry entry: `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill-name>`

## Related Runbooks

- [input-resolution.md](./input-resolution.md) - How orchestrator resolves inputs
- [invoke-contract.md](./invoke-contract.md) - Canonical invoke procedure
- [handoff-schema.md](./handoff-schema.md) - Handoff schema and field tiers
