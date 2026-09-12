---
name: admin-bootstrap-operator-ds
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Bootstraps the shared Tamdoma operator-tooling design system once per framework install. Validates a fixed operator persona, acquires a concurrency lock, short-circuits when the existing `_operator` deliverable is valid, and coordinates with `design-create-design-system` through the operator-tooling system-font mode. Later default invocations return a clean no-op without writing files.
model: claude-opus-4-8
effort: medium
tools: Read, Write, Glob, Grep, Bash, Agent
output-type: artifact
workspace: development
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash, Agent]
argument-hint: "[handoff-json-path]"
output_scope: shared
inputs:
  optional:
    - key: force
      type: boolean
      description: "Rebuild the shared operator design system after archiving the existing output."
    - key: subroutines
      type: array
      description: "Optional ordered subroutine targets to execute exactly."
kit:
  quickref: kit/quickref.md
libraries:
  required: []
routes:
  default:
    - phases/bootstrap
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-bootstrap-operator-ds "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# Admin Bootstrap Operator Design System

## Purpose

Create the framework-shared operator-tooling design system at `.claude/shared/design-systems/_operator/` exactly once, then return a clean no-op on later default invocations. The skill uses a fixed framework-owned persona and delegates actual token generation to `design-create-design-system` with `typography_class: "system-fonts-operator-tooling"`.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `phases/bootstrap` | Run the bootstrap flow for default or `--force` invocation. | The operator design system must be created, validated, or force-rebuilt. | no | force | BootstrapResult |
| `prep/load-operator-persona` | Read and validate the fixed operator persona JSON. | Before composing any upstream handoff. | yes | private _persona_path | parsed operator persona |
| `prep/compose-handoff` | Compose the design-create-design-system handoff after typography is unblocked. | Typography gate is resolved. | yes | operator persona | upstream handoff JSON |
| `connectors/spawn-design-skill` | Invoke design-create-design-system or the private mock fixture in tests. | A composed upstream handoff exists. | yes | handoff path, output path | structured spawn result |
| `validation/preflight` | Validate upstream version compatibility and acquire the bootstrap lock. | First step of every bootstrap pass, before idempotency. | yes | output paths | lock acquisition |
| `validation/idempotency-check` | Validate an existing `_operator` deliverable from files only. | After lock acquisition and for force archive classification. | yes | output path | validation result |
| `validation/post-bootstrap` | Validate generated output after upstream returns. | After upstream writes `_operator/`. | yes | output path | terminal validation result |
| `finalize/write-bootstrap-log` | Append one audit-log phase entry after a real bootstrap write. | After post-bootstrap validation succeeds. | yes | bootstrap metadata | audit log |

When `handoff.subroutines` is omitted or empty, run `phases/bootstrap`. Non-empty `handoff.subroutines` arrays execute exact targets in order after startup validation; do not substitute singular target fields.

## Input

This skill receives inputs through a handoff JSON file passed as `$ARGUMENTS`. Direct operator invocation without a handoff is equivalent to default bootstrap with `force: false`.

Optional handoff inputs:

- `force`: boolean, default `false`.
- `subroutines`: ordered subroutine targets.

## Process

### Step 0: Startup

1. Read the handoff JSON when `$ARGUMENTS` is present.
2. Validate `$schema: "handoff-v1"` for handoff-driven calls.
3. Extract `handoff.inputs.force` and `handoff.subroutines`.
4. Dispatch exact `handoff.subroutines` when provided; otherwise run `phases/bootstrap`.

### Step 1: Bootstrap Boundary

1. Run `validation/preflight` to verify the upstream design skill version and acquire `.claude/shared/design-systems/_operator.bootstrap.lock`.
2. For default mode, run `validation/idempotency-check`; valid existing output returns a no-op `BootstrapResult` and writes no deliverable or audit-log files.
3. Verify the output parent directory is writable only after the default no-op short-circuit and before any `_operator/` mutation.
4. For `force: true`, classify and archive an existing `_operator/` as `.archived.<safe-iso>/` or `.invalid-archived.<safe-iso>/`.
5. Run `prep/load-operator-persona`, `prep/compose-handoff`, and `connectors/spawn-design-skill`.
6. Run `validation/post-bootstrap`; on upstream or validation failure, quarantine partial output to `_operator.failed.<safe-iso>/` and apply the force rollback rules.
7. Run `finalize/write-bootstrap-log`, release the lock, and return `BootstrapResult`.

## Output

Return a `BootstrapResult` object:

```json
{
  "bootstrapped": true,
  "output_path": ".claude/shared/design-systems/_operator/",
  "design_skill_version": "3.0.0",
  "persona_seed_canonical": "<sha256>",
  "archived_previous_to": null,
  "rollback_command": null
}
```

No-op returns set `bootstrapped: false`, `reason: "deliverable already exists"`, and null provenance fields. Consumers that need current-design-system provenance read `.claude/shared/design-systems/_operator-bootstrap-log.json` directly.

## Validation Checklist

- [ ] Handoff loaded before dispatch.
- [ ] Explicit `handoff.subroutines` arrays execute exactly in order.
- [ ] Lock acquisition uses atomic exclusive create.
- [ ] Idempotency reads `_operator/design-system.md` and `_operator/tokens.yaml`, never the audit log.
- [ ] Default valid-output no-op performs zero writes.
- [ ] Private `_persona_path` is not documented in operator quickref as a public flag.
- [ ] Handoff composition sets `discovery_answers.typography_class` to `system-fonts-operator-tooling`.
- [ ] Force-mode failure restores a valid archived prior output.

## Handoff Requirements

Return only the structured `BootstrapResult` or a `BootstrapHalt` with a SCREAMING_SNAKE_CASE halt code.
