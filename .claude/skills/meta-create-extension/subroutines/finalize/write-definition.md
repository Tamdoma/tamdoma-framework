# Subroutine: finalize/write-definition

## Purpose

Write the two-file extension definition after sufficiency analysis is clean.

## When to Use

Run only when `validation/sufficiency-analysis` returns `status: clean`.

## Input

| Field | Type | Required | Description |
|---|---|---|---|
| `canonical_candidate` | object | Yes | Canonicalized extension candidate with resolved skill names. |

## Process

### Step 1: Create the Extension Directory

Create `.claude/extensions/<id>/` where `<id>` equals `canonical_candidate.id`.

If the directory already contains `extension.yaml` or `extension.md`, HALT with:

```text
HALT: EXTENSION_EXISTS: [.claude/extensions/<id>/]
```

### Step 2: Write `extension.yaml`

Write exactly one YAML manifest with these fields:

```yaml
id: <id>
version: "1.0.0"
description: <description>
activation_mode: insert-or-skip
nesting: forbidden
phases: []
contributions: []
```

Use the canonical candidate's `phases` and `contributions`. Keep phase field names identical to the extension schema. The contribution selected-target field is `subroutines`.

### Step 3: Write `extension.md`

Write:

1. A short rationale for the extension.
2. A `## Skill Choice` section explaining each inserted phase skill.
3. `## Phase Contracts`
4. `### Coverage`
5. A markdown table with `produced_by` and `consumed_by` columns for each extension-internal boundary.
6. A short note that blueprint `extension_points[]` wiring remains an operator or blueprint-authoring next step.

When the extension has one inserted phase and no internal boundary, the coverage table still exists with no data rows.

### Step 4: Verify

Run:

```bash
bun .claude/hooks/tests/test-extension-verify-gates.ts
```

Fix only the newly authored extension files if the verifier reports findings.

## Output

Writes:

- `.claude/extensions/<id>/extension.yaml`
- `.claude/extensions/<id>/extension.md`

## Validation

- [ ] Only two registry files are written.
- [ ] Manifest id matches the containing directory name.
- [ ] Manifest fields match `.claude/schemas/extension.schema.yaml`.
- [ ] `extension.md` includes `## Phase Contracts` and `### Coverage`.
- [ ] Coverage rows reference only inserted extension phases.
- [ ] Verifier passes without editing hooks, schemas, blueprints, skills, or the production fixture.
