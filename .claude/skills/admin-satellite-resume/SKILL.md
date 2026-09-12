---
name: admin-satellite-resume
aliases:
  - satellite-resume
  - admin-pbn-resume
  - pbn-resume
description: |
  Resumes halted satellite-network work or force-resets a non-live site from a known phase. Default mode requires current_state halted and re-enters the halted phase; force-reset mode calls scripts/force-reset.ts, which refuses live and handed-off sites, archives 08-audit/ into an event-indexed failure envelope, and appends a force_reset phase-log entry. Regenerates STATUS.html and never deletes failed evidence.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-4-8
effort: medium
tools: Read, Write, Bash
output-type: log
workspace: admin
context: fork
allowed-tools: [Read, Write, Bash]
user-invocable: true
intent_id: resume
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-resume "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# admin-satellite-resume

Re-enters a halted site or resets failed deliverables into an archive envelope.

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
