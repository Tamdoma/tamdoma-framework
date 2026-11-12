---
name: admin-satellite-discard
aliases:
  - satellite-discard
description: |
  Discards one site's open update-cycle entry on a renderer ledger. Runs scripts/discard-update.ts, which restores the site's artifact root from its deployed snapshot, deletes the network review envelope, and reconciles the ledger: it appends the site-render and update-discard entries, returns a halted site row to live with halt_reason cleared, and closes the cycle entry as discarded. Refuses without writing when the site has no open entry, a deploy_pending.json awaits reconciliation or the site owes a deploy, the snapshot baseline is missing or drifted, or an update run is in progress.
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
intent_id: discard_update
---

# admin-satellite-discard

Discards one site's open update-cycle entry and restores it to the deployed snapshot.

## Input

- `network_id`
- `site_id`
- `reason`

The command receives `network_id`, `site_id`, and `reason` as `$ARGUMENTS`.

## Process

1. Run `scripts/discard-update.ts <network_id> <site_id> <reason>`.
2. The script refuses with a `HALT: <CODE>` line and writes nothing when the site has no open cycle entry, a deploy record is pending or the site owes a deploy, the snapshot baseline is missing or mismatched, or a bound satellite-network-v2 run sits before the human gate.
3. The script restores the site artifact root from the deployed snapshot, preserving `09-maintenance/`.
4. The script deletes `08-review/repairs.json` so approval cannot pass until re-review.
5. The script appends the reconcile entries and closes the cycle entry as `discarded` in one ledger write, then prints `{"cycle_id","restored_dist_tree_hash"}` as one JSON line.

## Must Not

- Write or delete anything before the refusal checks pass
- Touch the snapshot layout or its hash bytes
- Clear stopped checkpoint gates without the operator typing `RESUME`
