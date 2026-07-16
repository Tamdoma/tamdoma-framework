# Input Manifests

Declarative input contracts for efficient orchestration.

---

## Overview

Skills declare their input contracts in YAML frontmatter using the `inputs:` block. This enables:

1. **Token-efficient orchestration** — The orchestrator queries manifests via CLI (~4K tokens per skill invocation instead of reading full SKILL.md)
2. **Hook enforcement** — `validate-handoff-schema.ts` rejects handoffs missing required inputs
3. **Path security** — Inputs with `type: path` are validated against traversal attacks

When a skill has no manifest, the orchestrator falls back to parsing the `## Input` section (backward compatible).

---

## Quick Start

Add an `inputs:` block to your skill's YAML frontmatter:

```yaml
---
name: [prefix]-example-skill
version: "1.0.0"
# ... other frontmatter ...

inputs:
  required:
    - key: source_path
      type: path
      description: "Input file to process"
  optional:
    - key: include_nav
      type: boolean
      default: true
---
```

Inspect the registered manifest:

```bash
bun .claude/hooks/infrastructure/skill-registry.ts manifest [prefix]-example-skill
```

---

## Schema Reference

```yaml
inputs:
  required:                             # Inputs the skill cannot proceed without
    - key: <handoff_input_key>          # The handoff.inputs.* key name
      type: <type>                      # string|path|boolean|number|integer|array|enum|object
      description: "<description>"      # Human-readable description

  optional:                             # Inputs with defaults or graceful fallbacks
    - key: <handoff_input_key>
      type: <type>
      default: <default_value>          # Value used if not provided

  variants:                             # Conditional requirements
    - when:                             # Condition object (single field match)
        <input_key>: "<value>"          # Matches when handoff.inputs[key] === value
      required:                         # Additional required inputs when condition matches
        - key: <handoff_input_key>
          type: <type>
          description: "<description>"

  one_of:                               # "At least one" / "exactly one" constraints
    - mode: any_of                      # any_of|exactly_one
      keys: [key_a, key_b]              # 2+ handoff.inputs keys
      description: "key_a OR key_b"     # Optional human explanation
```

### Type Reference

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

### Array Item Typing

For `type: array`, optionally specify `items_type`:

```yaml
inputs:
  required:
    - key: deliverable_paths
      type: array
      items_type: path   # path|string
      description: "One or more repo-relative deliverable paths"
```

---

## Path Security Rules

For `type: path` inputs (and all output paths), hooks enforce:

| Rule | Rejected Examples |
|------|-------------------|
| No traversal | `../secret`, `foo/../bar` |
| No absolute Windows paths | `C:\Users\...`, `D:\...` |
| No UNC paths | `\\server\share`, `//server/share` |
| No sensitive paths | `.git/`, `.env*`, `credentials`, `secrets/` |

**Allowed paths:**
- `/.spec/...` or `.spec/...`
- `/.claude/...` or `.claude/...`
- Relative paths starting with alphanumeric characters

---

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

Use variants for explicit handoff-level switches (e.g., `subroutine` dispatch):

```yaml
inputs:
  required:
    - key: business_info_path
      type: path
      description: "Structured business info file"
    - key: output_path
      type: path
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

Use `one_of` when a contract is inherently "A OR B":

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
      description: "Provide a design system path OR set use_smart_defaults=true"
```

**Presence semantics for one_of:**
- `boolean`: present iff `=== true`
- `number`: present iff finite number
- `integer`: present iff finite whole number (`Number.isInteger`)
- `string` / `path` / `enum`: present iff non-empty string
- `array`: present iff length > 0
- `object`: present iff non-null object (not array)

---

## Testing Your Manifest

### CLI Command

This command inspects the registry entry; it does not validate manifest structure.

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
      { "key": "pages", "type": "array", "description": "..." }
    ],
    "optional": [...],
    "one_of": [...]
  }
}
```

**Failure output (exit 1):**
```
Error: Skill 'unknown-skill' not found
```

### Hook Validation

When a handoff is created, the `validate-handoff-schema.ts` hook:
1. Retrieves the skill's manifest
2. Validates all required inputs are present
3. Validates type constraints (such as path security and enum values)
4. Validates variant-specific requirements based on input values
5. Validates one_of constraints

---

## Migration Guide

To add a manifest to an existing skill:

1. Read the skill's `## Input` / `### Required Inputs` section
2. Identify required vs optional inputs
3. Identify conditional inputs (if any)
4. Add `inputs:` block to frontmatter
5. Inspect the registry entry: `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill-name>`

---

## Orchestrator Manifest Query

The orchestrator queries skill manifests via CLI before invoking a skill:

```bash
bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill-name>
```

This returns the skill's input contract as JSON (~4K tokens), avoiding the need to read the full SKILL.md. The orchestrator uses this to:

1. Discover required and optional inputs
2. Resolve inputs according to the operating mode (blueprint or direct)
3. Build the handoff JSON with all required fields

If the manifest query fails (exit 1), the orchestrator falls back to parsing the skill's `## Input` section directly. Hooks enforce that handoffs include all manifest-declared required inputs — a handoff missing required inputs will be rejected by `validate-handoff-schema.ts`.

## Related Documentation

- [Creating Skills](creating-components.md) — Full skill creation guide
- [Validation](validation.md) — The 5-layer quality system
- [Architecture](architecture.md) — Framework folder structure
