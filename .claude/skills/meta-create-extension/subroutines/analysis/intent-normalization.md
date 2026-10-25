# Subroutine: analysis/intent-normalization

## Purpose

Normalize an operator request into a concrete extension definition candidate.

## When to Use

Run first in the whole-skill pipeline, before any sufficiency analysis.

## Input

| Field | Type | Required | Description |
|---|---|---|---|
| `extension_intent` | string | Yes | Operator description of the extension to define. |
| `extension_id` | string | No | Kebab-case id when already chosen. |
| `version` | string | No | Semantic version; default is `1.0.0`. |
| `phases` | array | No | Candidate inserted phases. |
| `contributions` | array | No | Candidate target-phase contributions. |
| `candidate_target_blueprints` | array | Conditional | Required when the candidate has any contribution. |

## Process

### Step 1: Normalize Identity

Derive or confirm:

| Field | Rule |
|---|---|
| `id` | Kebab-case, matches `^[a-z][a-z0-9-]*$`, and becomes `.claude/extensions/<id>/`. |
| `version` | Use provided semantic version or `1.0.0`. |
| `description` | One line, at most 200 characters. |
| `activation_mode` | Always `insert-or-skip`. |
| `nesting` | Always `forbidden`. |

HALT with `INVALID_EXTENSION_ID` when the id cannot be normalized without guessing.

### Step 2: Normalize Inserted Phases

Convert the requested inserted work into `phases[]` entries using extension vocabulary only.

Each phase must include:

| Field | Rule |
|---|---|
| `name` | Kebab-case phase name. |
| `skill` | Existing framework skill name or operator-provided candidate name. |
| `checkpoint` | Boolean; a `skill: manual` inserted phase carries `checkpoint: true` — a manual phase closes only through its checkpoint gate. |

Optional fields are allowed only when the operator intent requires them and the extension schema defines them: `actor`, `scope`, `parallelizable`, `parallel-with`, `inputs`, `route`, `browser_packs`, `invokes_blueprint`.

Omit `route` when the inserted phase resolves the `default` route or delegates local planning to the target skill.

### Step 3: Normalize Contributions

Convert requested target-phase additions into `contributions[]`.

Each contribution must include `target_phase`. Include `inputs` only when explicitly needed. Do not invent target phases.

If the candidate has any contribution, require `candidate_target_blueprints`. If no candidate target blueprint is named, HALT:

```text
HALT: NEEDS_CLARIFICATION: [candidate_target_blueprints]
```

### Step 4: Emit Candidate

Produce a normalized candidate with this shape:

```yaml
extension_candidate:
  id: "<extension-id>"
  version: "1.0.0"
  description: "<description>"
  activation_mode: insert-or-skip
  nesting: forbidden
  phases: []
  contributions: []
  candidate_target_blueprints: []
```

## Output

Returns a normalized extension candidate for sufficiency analysis.

## Validation

- [ ] Extension id is kebab-case and schema-shaped.
- [ ] Description is one line and at most 200 characters.
- [ ] Every inserted phase has `name`, `skill`, and `checkpoint`.
- [ ] Every `skill: manual` inserted phase carries `checkpoint: true`.
- [ ] No empty selected-target arrays are emitted.
- [ ] Contributions name candidate target blueprints.
- [ ] Missing contribution target context halts with `NEEDS_CLARIFICATION`.
