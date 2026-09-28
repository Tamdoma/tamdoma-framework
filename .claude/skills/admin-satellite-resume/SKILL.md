---
name: admin-satellite-resume
aliases:
  - satellite-resume
  - admin-pbn-resume
  - pbn-resume
description: |
  Resumes halted satellite-network work. Requires current_state halted and re-enters the halted phase. Regenerates STATUS.html and never deletes failed evidence.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: medium
tools: Read, Write, Bash
output-type: log
workspace: admin
context: fork
allowed-tools: [Read, Write, Bash]
argument-kind: positional
user-invocable: true
intent_id: resume
---

# admin-satellite-resume

Re-enters a halted site.

## Input

- `network_id`
- `site_id`

The command receives `network_id` and `site_id` as `$ARGUMENTS`.

## Process

1. Resolve the site ledger row.
2. Requires `current_state: halted` and re-enters the halted phase.
3. Regenerate STATUS.html through `cast-satellite-status-report`.

## Must Not

- Delete failed evidence
- Bypass checkpoint-gate state
