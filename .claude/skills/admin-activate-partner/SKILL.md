---
name: admin-activate-partner
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Records the install's unique partner identity (the Lens partner id) in `.spec/shared/infrastructure/partner.yaml`.
  Idempotent activation: writes once on first run, reuses on rerun, and rewrites only behind an explicit
  warn-and-confirm correction lane. Never stores secrets or env-var values and never calls Lens APIs.
model: claude-opus-4-8
effort: medium
tools: Read, Write, Glob, Grep
output-type: log
workspace: admin

context: fork
allowed-tools: [Read, Write, Glob, Grep]
user-invocable: true
produces:
  - key: partner_identity_path
    output_path_pattern: "/.spec/shared/infrastructure/partner.yaml"
    format: yaml
    description: "Install-wide Lens partner identity owned by this skill"
    consumers:
      - skill: dev-lens-connector
        shared_state:
          stored_field: name
          record_field: id
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-activate-partner "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# admin-activate-partner

## Purpose

Record the install's unique partner identity as minimal global `.spec` state. One partner per install. The identity is the Lens partner id, and `.spec/shared/infrastructure/partner.yaml` is the only surface this skill writes. No Lens API calls happen at activation time.

## Ownership

Owns:
- `.spec/shared/infrastructure/partner.yaml`

Does not write:
- Workspace runtime state or `/.spec/orchestrator/state.md`
- Lens credentials or env vars — credentials such as `LENS_PARTNER_API_KEY_PROD` stay env-side; the YAML never carries them
- `.spec/shared/infrastructure/deploy-accounts.yaml`

Does not call:
- Lens APIs

## When To Use

- Once per install, before Lens workflows that consume the partner identity
- When a Lens consumer HALTs with `MISSING_PARTNER_IDENTITY` or `INVALID_PARTNER_IDENTITY`
- When the operator explicitly asks to correct the recorded partner id

## Input

- The Lens partner `id`: the lowercase-slug tenant identifier used for Lens login and `/v1/partners/{partnerId}` addressing — not the Lens display `name` (for example `mdc`, not `MDConsultingNY`)
- The value may be supplied with the invocation; when the file is absent and no value was supplied, the skill interviews the operator for it

### Input Validation (BLOCKING)

Required, in order:
- [ ] Trim the supplied value
- [ ] The trimmed value matches `/^[a-z0-9][a-z0-9-]{1,39}$/`
- [ ] The value is not the reserved identifier `master`

The value is the Lens partner `id` (the lowercase-slug tenant identifier), not the Lens display `name`. Reject and re-interview on any validation failure; never write an invalid value.

## Process

Check the lanes in order:

1. `.spec/shared/infrastructure/partner.yaml` absent → interview the operator for the Lens partner id → validate → write the file → report the path and recorded name.
2. File present and the supplied value matches the recorded `name` → reuse-and-report; no write.
3. File present and no value was supplied → report the recorded partner; no write.
4. File present and a different value was supplied without explicit correction intent → HALT, reporting the existing path and recorded value. A supplied different name alone is never correction intent — correction requires the operator explicitly asking to change or correct the value.
5. Explicit correction request → warn that the value is a durable identity possibly already consumed by Lens provisioning → require confirmation → rewrite only the `name` field through the same validation.

## Consumer Contract

Canonical path: `.spec/shared/infrastructure/partner.yaml`

Schema:

```yaml
_schema_version: "1.0.0"
name: <lens-partner-id>
```

`name` holds the Lens partner `id` (`partners.id`) — the lowercase-slug tenant identifier used for login and `/v1/partners/{partnerId}` addressing — not the Lens display `name`.

Consumers read the file before Lens work and HALT when it is missing or malformed:

- `MISSING_PARTNER_IDENTITY: Run /admin-activate-partner to record the partner name before this workflow continues.`
- `INVALID_PARTNER_IDENTITY: .spec/shared/infrastructure/partner.yaml must contain _schema_version: "1.0.0" and a single name field.`

Consumers compare the stored `name` field to the Lens partner record's `id` field. The record's display `name` is not an identity comparison field.

## Must Not

- Call Lens APIs
- Write YAML fields beyond `_schema_version` and `name`
- Store secrets or env-var values
- Create a template or `.spec-template/` entry
- Write outside `.spec/shared/infrastructure/partner.yaml`
- Rewrite the recorded name without the explicit warn-confirm correction lane

## Output

### Execution Log

Report:
- Whether `.spec/shared/infrastructure/partner.yaml` was written, reused, or corrected
- The recorded partner name (Lens partner id)
- The canonical path

## Acceptance Criteria

- [ ] Fresh install: first run interviews, validates, writes the YAML, and reports the path and recorded name
- [ ] Rerun with the same or no supplied value reuses and reports without writing
- [ ] A different supplied value without explicit correction intent HALTs with the existing path and recorded value
- [ ] An explicit correction request warns, requires confirmation, then rewrites only the `name` field through the same validation
- [ ] The file never contains secrets, env-var values, or fields beyond `_schema_version` and `name`
