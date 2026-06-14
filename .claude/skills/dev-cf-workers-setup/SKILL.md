---
name: dev-cf-workers-setup
version: "1.0.0"
_schema_version: "3.0.0"
description: |
  Prepares Cloudflare Workers deploy accounts for beginner-friendly framework use. It verifies env-bound account credentials, repairs non-secret account registry fields, checks GitHub and Cloudflare prerequisites, generates guarded Workers deploy smoke handoffs, and routes dashboard-only setup through explicit operator actions without storing secrets.
model: opus
tools: Read, Write, Glob, Grep, Bash, WebFetch, AskUserQuestion
output-type: artifact
workspace: development
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash, WebFetch, AskUserQuestion]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
kit:
  quickref: kit/quickref.md
libraries:
  required: []
---

# Cloudflare Workers Setup Wizard

## Purpose

Prepare a Cloudflare Workers deploy account for `dev-cf-workers-deploy` by automating safe checks and writes, then asking the operator only for secrets, approvals, dashboard actions, or external state that cannot be proven safely.

## Subroutines

| id | purpose | use when | key outputs |
|---|---|---|---|
| `phases/doctor` | Read-only readiness report. | Before account mutation or deploy smoke. | `setup-readiness.json` |
| `prep/registry-repair` | Write non-secret account registry fields. | Registry entries are missing or stale. | repaired `deploy-accounts.yaml` |
| `prep/smoke-handoff` | Generate deploy `prep` and `bring_up` smoke handoffs. | Readiness allows a disposable smoke. | project config and handoff JSON |
| `validation/guarded-smoke` | Run deploy smoke only for `prep` and `bring_up`. | Smoke handoff is approved. | deploy log or setup halt |
| `connectors/browser-automation` | Route dashboard-only setup. | Provider UI action is required. | operator action record |

## Input

This skill receives a `handoff-v1` JSON file as `$ARGUMENTS`.

Required handoff inputs:
- `setup_action`: `doctor`, `repair_registry`, `smoke_handoff`, or `guarded_smoke`
- `registry_path`

Required outputs:
- `log_path`

Optional routing:
- `handoff.subroutines` may name exact advertised subroutines to execute in order; when omitted, `inputs.setup_action` selects the route.

## Process

1. Load and validate the handoff.
2. Read env-var names from the registry; never ask for or persist secret values.
3. Emit a five-class readiness report: `automated`, `operator_secret`, `operator_approval`, `operator_dashboard_action`, `blocked_external_state`.
4. Repair only non-secret registry fields when `setup_action` is `repair_registry`.
5. Generate schema-valid smoke config and `prep` plus `bring_up` deploy handoffs when `setup_action` is `smoke_handoff`.
6. Refuse `go_live` in `guarded_smoke`; only dispatch deploy `prep` or `bring_up`.
7. Write the execution log at `handoff.outputs.log_path`.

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
- [ ] Smoke config validates against `dev-cf-workers-deploy/data/project-deploy.schema.json`.
- [ ] Guarded smoke refuses `go_live`.
- [ ] Handoff Notes section is included in generated operator-facing artifacts.

## Handoff Requirements

Provide the log path and any generated readiness, registry, project config, or smoke handoff paths to the next operator or skill.
