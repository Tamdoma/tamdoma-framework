---
name: dev-cf-domain-purchase
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Registers per-site Cloudflare Registrar domains directly on each site's assigned hosting account for satellite-network sites. Buys exactly the ledger's planned domain names, re-checks availability and recorded spend caps immediately before each billable registration, records spend in a purchase log written before the POST, reconciles unconfirmed registrations from the log, performs same-account zone resolution and activation verification, and emits purchase logs plus the network index without centralizing purchasing.
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: development
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: network_config_path
      type: path
      description: "Satellite-network config with infra.cf_hosting_pool and domain settings."
    - key: ledger_path
      type: path
      description: "Network ledger path."
    - key: network_root
      type: path
      path_class: workspace-artifact-root
      description: "Network artifact root seo/satellite-network/<network_id> containing the site folders."
  optional:
    - key: mode
      type: enum
      values: [per-network, per-site, rollback, dry-run-availability, account-status-report]
      description: "Top-level mode when local planning is delegated."
    - key: site_id
      type: string
      description: "Single site id for per-site repair or resume."
kit:
  quickref: kit/quickref.md
libraries:
  required: []
routes:
  default:
    - phases/per-network
  per-site:
    - phases/per-site
  dry-run-availability:
    - phases/dry-run-availability
  account-status-report:
    - phases/account-status-report
  rollback:
    - phases/rollback
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-domain-purchase "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-domain-purchase "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-domain-purchase "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-domain-purchase "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-domain-purchase "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-domain-purchase "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-domain-purchase "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-domain-purchase "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-domain-purchase "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-domain-purchase "$ARGUMENTS" --page 10`


# Cloudflare Domain Purchaser

## Purpose

Buy and verify one Cloudflare Registrar domain per satellite-network site using the Cloudflare account already assigned to host that site. The skill keeps cost-bearing registration behind a parent-recorded operator approval and writes durable purchase artifacts for deploy, status, teardown, and orchestrator consumers. This skill never asks the operator: it reports the approval item or HALTs so the parent can collect it.

Operator setup must be beginner-friendly and repeatable. For every project, generate an operator readiness report from `data/operator-readiness.schema.json`, then use `connectors/browser-automation` for dashboard-only setup that the Cloudflare API cannot verify. Exploratory dashboard automation is recorded as a browser dry run under `.spec/workspaces/<workspace>/browser-automation/runs/<run-id>/`; repeated stable dashboard flows are promoted to project recipes under `.spec/workspaces/<workspace>/browser-automation/recipes/<recipe-id>/`. Do not call raw `blepsis` commands directly as the normal framework path.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `phases/per-network` | Run the complete domain-purchase workflow for a network. | A network is approved for domain purchase. | no | network_config_path, ledger_path, network_root | purchase logs, purchase index, domain_ready ledger entries |
| `phases/per-site` | Resume or repair one site's domain purchase state. | One site needs targeted domain work. | yes | site_id, ledger_path, network_root | site purchase log |
| `phases/rollback` | Emit manual support-review rollback guidance after a failed purchase. | A purchased domain requires operator cleanup decisions. | yes | purchase_log_path | rollback report |
| `phases/dry-run-availability` | Check planned names against the live domain-check reply without approval, registration, or ledger advancement. | Operators want cost-free availability research. | yes | network_config_path, ledger_path, network_root | dry-run purchase log |
| `phases/account-status-report` | Read account domains, zones, and homepage signals without mutation. | Operators need account inventory and labeling. | yes | network_config_path | account-status report |
| `prep/check-availability` | Read the live `result.domains[]` reply and evaluate the registrable step. | A planned name's registrability is needed. | yes | account_id, domain | parsed domain-check entry |
| `prep/adopt-existing-zone` | Verify and adopt an operator-owned zone on the assigned account without purchase. | A site's `domain.mode` is `existing`. | yes | site_id, network_config_path, ledger_path | purchase log, ledger domain record, domain_ready state |
| `prep/operator-approve` | Read the gate-recorded purchase approval and enforce recorded spend caps. | Purchase approval is required before billing. | yes | ledger_path | purchase approval |
| `connectors/cf-zone-list` | List Cloudflare zones for one account with pagination. | Preflight or status reporting needs zone inventory. | yes | account_id | zone list |
| `connectors/cf-registrar-register` | Start registration and poll registration status. | A selected domain is approved for billable registration. | yes | account_id, domain | registration result |
| `connectors/cf-zone-resolve` | Resolve or create the same-account zone after registration. | Registered domain needs a usable zone id and nameservers. | yes | account_id, domain | zone resolution |
| `validation/preflight` | Validate accounts, locks, registrar readiness, billing, and token scope. | Before any domain purchase pass. | yes | network_config_path | preflight report |
| `validation/verify-activation` | Verify registrar holds clear and DNS nameservers resolve. | After registration and zone resolution. | yes | purchase_log_path | propagation report |
| `validation/post-purchase` | Validate purchase log, purchase index, and ledger advancement. | After each terminal site purchase. | yes | purchase_log_path | post-purchase validation |

When the resolved route carries no entries, use `handoff.objective`, `handoff.inputs.mode`, and resolved inputs to choose the best advertised route. Use `phases/per-network` for broad purchase requests, `phases/dry-run-availability` for non-billable availability research, and `phases/account-status-report` for read-only inventory. Halt with `NEEDS_CLARIFICATION` when no safe advertised route exists.

## Dispatch

Run startup validation before dispatch. A resolved route with entries executes exact targets in order, including length-1 arrays; never use a singular target field. A resolved route with no entries delegates local planning to this `SKILL.md`; `handoff.mode` does not decide dispatch behavior. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Input

This skill receives all inputs via a handoff JSON file passed as `$ARGUMENTS`.

Required handoff inputs:
- `network_config_path`
- `ledger_path`
- `network_root`

Optional handoff inputs:
- `mode`
- `site_id`

## Process

### Step 0: Load Handoff

1. Read handoff JSON from `$ARGUMENTS`.
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: handoff_path`.
3. Validate `$schema` is `handoff-v1`.
4. Extract `handoff.inputs.*` and `handoff.outputs.log_path`.
5. If required fields are missing: `HALT: INVALID_HANDOFF`.

### Step 1: Validate Runtime Boundaries

Verify the network config, ledger, Cloudflare account token environment names, operator readiness report, Browser Core automation plan, and per-account settings exist before mutation. Do not log tokens. Do not use central purchasing-account fields.

For dashboard-only Cloudflare setup, invoke the shared `connectors/browser-automation` subroutine. Use Browser Core through the framework connector, not as a raw subprocess. Legal acceptance, payment-method changes, and the final billable registration POST each require a parent-recorded operator approval; this skill HALTs instead of asking.

### Step 2: Dispatch or Plan

If explicit subroutines are present, load each `subroutines/<partition>/<name>.md` file and execute it inline. Otherwise choose the route from the catalog using the objective and `mode`.

### Final Step: Write Execution Log

Write the execution log exactly to `handoff.outputs.log_path`.

## Validation Checklist

- [ ] Handoff loaded before dispatch.
- [ ] Explicit subroutine arrays executed exactly in order.
- [ ] Operator readiness report generated before live Cloudflare checks.
- [ ] Browser Core dashboard automation routes through `connectors/browser-automation` or a framework browser recipe, not raw adapter calls.
- [ ] Account preflight completes before registration.
- [ ] Availability is re-checked immediately before every registration POST.
- [ ] Only the recorded `standard` tier is purchasable; no other tier is auto-registered.
- [ ] The purchase log is written `registering` before every POST and indexes are rebuilt from live logs.
- [ ] Existing-mode sites adopt without availability, approval, spend, or registration.
- [ ] Account-status-report mode makes no purchase, zone mutation, registration mutation, or ledger-advancement calls.
- [ ] Library self-test passes: `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` exits 0.

## Handoff Requirements

Return only:

```text
DONE
Log: [handoff.outputs.log_path]
```
