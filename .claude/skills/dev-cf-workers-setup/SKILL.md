---
name: dev-cf-workers-setup
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Prepares Cloudflare Workers deploy accounts for beginner-friendly framework use. It verifies env-bound account credentials, repairs non-secret account registry fields, checks GitHub and Cloudflare prerequisites, generates guarded smoke handoffs, emits production provision handoffs, and routes dashboard-only setup through explicit operator actions without storing secrets.
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: development
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
kit:
  quickref: kit/quickref.md
libraries:
  required: []
routes:
  default:
    - prep/provision-handoff
    - prep/registry-repair
    - prep/smoke-handoff
    - connectors/browser-automation
    - validation/guarded-smoke
    - phases/doctor
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-setup "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-setup "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-setup "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-setup "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-setup "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-setup "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-setup "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-setup "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-setup "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-setup "$ARGUMENTS" --page 10`


# Cloudflare Workers Setup Wizard

## Purpose

Prepare a Cloudflare Workers deploy account for `dev-cf-workers-deploy` by automating safe checks and writes, then routing secrets, approvals, dashboard actions, and external state that cannot be proven safely to the five-class readiness report. This skill never asks the operator.

## Subroutines

| id | purpose | use when | key outputs |
|---|---|---|---|
| `phases/doctor` | Read-only readiness report. | Before account mutation or deploy smoke. | `setup-readiness.json` |
| `prep/registry-repair` | Write non-secret account registry fields. | Registry entries are missing or stale. | repaired `deploy-accounts.yaml` |
| `prep/smoke-handoff` | Generate deploy `prep` and `bring_up` smoke handoffs. | Readiness allows a disposable smoke. | handoff JSON |
| `prep/provision-handoff` | Resolve the GitHub repo, or explicitly create/push it through the deploy-owned primitive, and write a production prep handoff. | `github_token_env` is configured, or the manual path supplies `repo_id`. | prep handoff JSON |
| `validation/guarded-smoke` | Run deploy smoke only for `prep` and `bring_up`. | Smoke handoff is approved. | deploy log or setup halt |
| `connectors/browser-automation` | Route dashboard-only setup. | Provider UI action is required. | operator action record |

## Input

This skill receives a `handoff-v1` JSON file as `$ARGUMENTS`.

Required handoff inputs:
- `setup_action`: `doctor`, `repair_registry`, `smoke_handoff`, `provision_handoff`, or `guarded_smoke`
- `registry_path`

Required outputs:
- `log_path`

Optional routing:
- The resolved route may name exact advertised subroutines to execute in order; when it carries no entries, `inputs.setup_action` selects the route.

## Process

1. Load and validate the handoff.
2. Read env-var names from the registry; never request or persist secret values.
3. Emit a five-class readiness report: `automated`, `operator_secret`, `operator_approval`, `operator_dashboard_action`, `blocked_external_state`.
4. Repair only non-secret registry fields when `setup_action` is `repair_registry`.
5. Generate schema-valid `prep` plus `bring_up` smoke handoffs when `setup_action` is `smoke_handoff`; reserve the project-config path for deploy prep.
6. Generate a production `prep` handoff with a resolved numeric GitHub repo id when `setup_action` is `provision_handoff`; create an absent repository only when the handoff explicitly sets `repo_create_policy: create-then-read-id`.
7. Refuse `go_live` in `guarded_smoke`; only dispatch deploy `prep` or `bring_up`.
8. Write the execution log at `handoff.outputs.log_path`.

## Output

Return only:

```text
DONE
Log: [handoff.outputs.log_path]
```

## Validation Checklist

- [ ] Handoff is loaded before dispatch.
- [ ] Readiness artifact validates against `data/setup-readiness.schema.json`.
- [ ] Every readiness item uses exactly one of the five automation-boundary classes.
- [ ] Secret values are absent from artifacts, logs, and generated handoffs.
- [ ] Registry repair writes only non-secret account fields.
- [ ] Setup does not write the prep-owned project config; generated smoke handoffs validate against their deploy handoff schemas.
- [ ] Production provision handoff writes `dry_run: false`, preserves manual `repo_id` when `github_token_env` is absent, requires explicit `repo_create_policy: create-then-read-id` for repo creation, and never writes GitHub token values.
- [ ] Guarded smoke refuses `go_live`.
- [ ] Handoff Notes section is included in generated operator-facing artifacts.

## Handoff Requirements

Provide the log path and any generated readiness, registry, or smoke handoff paths to the next operator or skill. The deploy `prep` action owns project-config emission after proving build authority.
