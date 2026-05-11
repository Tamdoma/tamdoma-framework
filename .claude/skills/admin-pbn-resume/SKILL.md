---
name: admin-pbn-resume
aliases:
  - pbn-resume
description: Resume halted satellite-network work or force-reset a non-live site from a known phase.
version: "1.0.0"
_schema_version: "3.0.0"
model: sonnet
tools: Read, Write, Bash
output-type: log
workspace: admin
context: fork
allowed-tools: [Read, Write, Bash]
disable-model-invocation: true
user-invocable: true
intent_id: resume
---

# admin-pbn-resume

Use this operator command to re-enter a halted site or reset failed deliverables into an archive envelope.

## Input

- `network_id`
- `site_id`
- Optional `--from-phase <phase-id> --confirm-reset`

## Process

1. Resolve the site ledger row.
2. Default mode requires `current_state: halted` and re-enters the halted phase.
3. Force-reset mode calls `scripts/force-reset.ts`.
4. The script refuses `live` and `handed_off` sites, and refuses unknown phase ids with the allowed phase list.
5. The script archives `08-audit/` to `08-audit.failed.event-<N>/`, where `<N>` is computed from the ledger event index immediately before append.
6. The script appends a `force_reset` phase-log entry with event index `<N>`.
7. Regenerate STATUS.html through the satellite-network wrapper.

## Must Not

- Delete failed evidence
- Reset live or handed-off sites
- Bypass checkpoint-gate state
