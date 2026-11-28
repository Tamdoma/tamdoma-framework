---
name: admin-satellite-republish
aliases:
  - satellite-republish
description: |
  Republishes a live satellite-network site by opening an update-cycle entry for it so the deploy lane can run again. Requires current_state live and --confirm; calls scripts/republish.ts, which refuses non-live sites and frozen 0.3.0 ledgers (SATELLITE_REPUBLISH_REFUSED), adds an open cycle entry carrying the site's deployed snapshot baseline (REPUBLISH_BASELINE_MISSING, REPUBLISH_BASELINE_MISMATCH, REPUBLISH_CYCLE_BUSY on the refusals), and appends a republish phase-log entry. The site stays live. Repeatable `--refresh <slug> --angle <text>` pairs append one pending refresh idea per pair, bound to the page's current body hash, to the opened or already-open entry. Regenerates STATUS.html.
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
- Optional repeatable `--refresh <slug> --angle <text>` pairs; the angle is rewrite guidance only and adds no facts

The command receives `network_id`, `site_id`, `--confirm`, and any `--refresh`/`--angle` pairs as `$ARGUMENTS`.

## Process

1. Require `--confirm`; refuse without it.
2. Run `scripts/republish.ts` with the network and site IDs, `--confirm`, and every `--refresh <slug> --angle <text>` pair from `$ARGUMENTS`. Pass each angle verbatim as one shell argument.
3. The script requires `current_state: live`, adds an open update-cycle entry with the site's deployed snapshot baseline, and appends a `republish` phase-log entry; the site stays live. Each `--refresh <slug> --angle <text>` pair appends one pending refresh idea to the opened or already-open entry, hash-bound to the page's current body; a slug with no page or absent from `04-content/weave-manifest.json` halts REPUBLISH_REFRESH_SLUG_UNKNOWN, a blank angle halts REPUBLISH_REFRESH_ANGLE_BLANK, a slug already holding a pending refresh in the entry halts REPUBLISH_REFRESH_PENDING, and the same slug twice in one run halts REPUBLISH_REFRESH_DUPLICATE, each before any ledger write. An open cycle holding a deployed or discarded entry for the site halts REPUBLISH_CYCLE_BUSY, a site with no deployed snapshot halts REPUBLISH_BASELINE_MISSING, and a snapshot disagreeing with the last completed deploy halts REPUBLISH_BASELINE_MISMATCH. A frozen 0.3.0 ledger refuses before the state check.
4. Regenerate STATUS.html through the satellite-network wrapper.

## Must Not

- Republish non-live sites or sites on a frozen 0.3.0 ledger
- Edit the ledger by hand
