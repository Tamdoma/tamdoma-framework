---
name: admin-satellite-republish
aliases:
  - satellite-republish
description: |
  Republishes a live satellite-network site by opening an update-cycle entry for it so the deploy lane can run again. Requires current_state live and --confirm; calls scripts/republish.ts, which refuses non-live sites and frozen 0.3.0 ledgers (SATELLITE_REPUBLISH_REFUSED), adds an open cycle entry carrying the site's deployed snapshot baseline (REPUBLISH_BASELINE_MISSING, REPUBLISH_BASELINE_MISMATCH, REPUBLISH_CYCLE_BUSY on the refusals), and appends a republish phase-log entry. The site stays live. Regenerates STATUS.html.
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
intent_id: republish
---

# admin-satellite-republish

Opens an update-cycle entry for a live site so it redeploys. The site stays live.

## Input

- `network_id`
- `site_id`
- Required `--confirm`

The command receives `network_id`, `site_id`, and `--confirm` as `$ARGUMENTS`.

## Process

1. Require `--confirm`; refuse without it.
2. Run `scripts/republish.ts` with the network and site ids.
3. The script requires `current_state: live`, adds an open update-cycle entry with no ideas and the site's deployed snapshot baseline, and appends a `republish` phase-log entry; the site stays live. An open cycle holding a deployed or discarded entry for the site halts REPUBLISH_CYCLE_BUSY, a site with no deployed snapshot halts REPUBLISH_BASELINE_MISSING, and a snapshot disagreeing with the last completed deploy halts REPUBLISH_BASELINE_MISMATCH. A frozen 0.3.0 ledger refuses before the state check.
4. Regenerate STATUS.html through the satellite-network wrapper.

## Must Not

- Republish non-live sites or sites on a frozen 0.3.0 ledger
- Edit the ledger by hand
