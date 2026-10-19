---
name: admin-satellite-network-decommission
aliases:
  - admin-pbn-network-teardown
_schema_version: "3.0.1"
description: |
  Decommissions a satellite network in two operator-triggered stages with a cooldown window in between. Stage 1 snapshots ledger and deliverables to a timestamped immutable archive, deploys a surgical-edit graceful-decay build that removes the client link from every site, and live-verifies the link is gone. Stage 2 retires domains and retires hosting by platform after the cooldown elapses: CF Pages projects are archived and CF Workers scripts are deleted. Reversible before stage 2 starts.
model: claude-opus-5-5
effort: medium
output-type: artifact
workspace: admin
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-kind: handoff
routes:
  default:
    - phases/full-teardown
  abort:
    - phases/abort
  cancel-pending:
    - phases/cancel-pending
  stage-1:
    - phases/stage-1
  stage-2:
    - phases/stage-2
inputs:
  optional:
    - key: cf_account_id
      type: string
      description: "Resolved Cloudflare account id the worker script lives in, copied from the site's deploy log into the delete-worker handoff; scopes the hosting-ledger release ref."
    - key: hosting_network_key
      type: string
      description: "<owner/repo>/<network_id> from the network ledger; when present the delete-worker runner releases the site's hosting-ledger assignment after a confirmed delete."
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-network-decommission "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-network-decommission "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-network-decommission "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-network-decommission "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-network-decommission "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-network-decommission "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-network-decommission "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-network-decommission "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-network-decommission "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-network-decommission "$ARGUMENTS" --page 10`


# admin-satellite-network-decommission

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `analytics/summarize-stage` | Print one structured transition summary. | A phase changes ledger state. | yes | ledger state, report path | one stdout summary |
| `connectors/archive-cf-pages-project` | Archive CF Pages projects with per-operation status. | Stage 2 retires Pages-hosted sites. | yes | deploy log, archive contract | operation status rows |
| `connectors/deploy-link-removed` | Build peer deploy handoffs for surgical link removal. | Stage 1 handles live or prior-deployed sites. | yes | link plan, deploy log | link removal deploy log |
| `connectors/retire-domain` | Record domain retirement decisions without auto-renew mutation. | Stage 2 processes purchased domains. | yes | purchase log, retirement mode | retirement evidence |
| `connectors/snapshot-to-archive` | Copy deliverables into immutable snapshot and manifest. | Stage 1 or cancel-pending starts. | no | network root, archive root | snapshot, manifest |
| `finalize/append-log` | Append domain audit events as JSONL. | Any stage records a transition. | yes | event payload | tear-down log row |
| `finalize/update-ledger` | Update only documented tear-down ledger fields. | A phase reaches a terminal state. | yes | ledger path, state patch | ledger update |
| `finalize/write-report` | Write markdown and JSON report siblings outside snapshot. | A phase completes or records failure. | yes | report payload | report files |
| `phases/abort` | Abort cooldown and optionally restore links. | Operator invokes abort before stage 2 starts. | no | ledger, restore flag | aborted ledger |
| `phases/cancel-pending` | Archive a never-deployed pending network. | Every site lacks deploy evidence. | no | network root | archived pending record |
| `phases/full-teardown` | Route between fresh stage 1, stage 2, retry, abort, and pending paths. | Handoff omits a specific phase. | no | ledger state, action | selected phase |
| `phases/stage-1` | Snapshot, deploy link removal, verify, and enter cooldown. | Fresh live, paused, or halted networks. | no | network root, confirm | cooldown ledger |
| `phases/stage-2` | Enforce cooldown, retire domains, retire hosting units, and finish. | Cooldown elapsed or retrying stage 2. | no | ledger, confirm | archived or failed ledger |
| `prep/check-cooldown` | Enforce stage 2 timing and fixture clock gate. | Stage 2 starts. | yes | initiated_at, now | elapsed decision |
| `prep/enumerate-deliverables` | Enumerate required and optional snapshot artifacts. | Snapshot planning starts. | yes | network config | artifact list |
| `prep/load-defaults` | Load cooldown, retirement, and archive defaults. | Any phase needs defaults. | yes | defaults file | resolved defaults |
| `prep/load-purchase-records` | Index purchase logs by stable site/domain id. | Stage 2 needs registrar evidence. | yes | site roots | purchase index |
| `prep/resolve-network` | Resolve network root, config, and ledger. | Startup validates target network. | no | handoff inputs | network context |
| `validation/post-deploy` | Validate deploy logs after surgical link removal. | Stage 1 deploy lane finishes. | yes | deploy logs | deploy gate |
| `validation/post-deploy-live-verify` | Verify client link anchor absence through blepsis shape. | Stage 1 finishes deploys. | yes | resolved routes | live verify gate |
| `validation/post-snapshot` | Recompute snapshot manifest and check immutability. | Snapshot is created or rechecked. | yes | snapshot path, manifest | hash gate |
| `validation/post-stage-2` | Require terminal domain and project archive outcomes. | Stage 2 is about to archive ledger. | yes | report statuses | terminal gate |
| `validation/preflight` | Validate handoff, confirm, writable archive root, and peer readiness. | Before any destructive action. | no | handoff, defaults | preflight result |

When the resolved route carries entries, load the listed subroutine files in order and execute the requested procedure. When the resolved route carries no entries, use the handoff objective and action to route through `phases/full-teardown`. Never use a singular selected-target field.

## Dispatch and Local Planning

Startup reads the handoff JSON path from `$ARGUMENTS`, validates `$schema: handoff-v1`, extracts `handoff.inputs.*`, and resolves `handoff.outputs.log_path` before any network path is read. The script entrypoint is `scripts/run-teardown.ts`; direct operators may run:

```text
bun .claude/skills/admin-satellite-network-decommission/scripts/run-teardown.ts <handoff-path>
```

The runtime enforces stable boundary halt codes: `MISSING_INPUT`, `INVALID_HANDOFF`, `MISSING_CONFIRM`, and `MISSING_FIXTURE_ENV`. Stage selection, cooldown, snapshot hashing, report writing, and fixture smoke behavior live in `scripts/teardown-core.ts`. Worker deletion (`scripts/run-delete-worker.ts`) depends on the shared libraries `_shared/libraries/cf-workers-deploy` and `_shared/libraries/secret-env`, which are owned outside this skill.

## Purpose

This skill gives the operator a bounded, auditable way to retire a satellite network without sudden link disappearance. Stage 1 preserves evidence and removes the client link from deployed sites; stage 2 waits for the cooldown before recording domain retirement and platform-specific hosting retirement outcomes.

## Inputs

Required handoff fields:

- `inputs.network_root`: network folder containing `network-config.json`, `ledger.json`, and site folders.
- `inputs.archive_root`: folder where immutable archives are written.
- `inputs.action`: `stage_1`, `stage_2`, `abort`, `cancel_pending`, or `full`.
- `outputs.log_path`: framework execution log path.

Stage 1 and stage 2 require `inputs.confirm: true`. `inputs.now` is accepted only when `TAMDOMA_TEARDOWN_FIXTURE_MODE=1`.

## Output

The runtime returns:

```text
DONE
Log: <handoff.outputs.log_path>
```

Domain artifacts are written beside the immutable snapshot: `tear-down-report.json`, `tear-down-report.md`, `tear-down.log.jsonl`, and `manifest.snapshot.sha256`.
