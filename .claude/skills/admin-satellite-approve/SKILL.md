---
name: admin-satellite-approve
aliases:
  - satellite-approve
  - admin-pbn-approve
  - pbn-approve
description: |
  Approves a satellite network at the network-human-gate checkpoint after deploy-readiness passes. Runs scripts/resolve-gate.ts, which requires overall_status pass, enforces the strategy.audit_evidence_ttl_days freshness window so stale audit evidence is never approved, writes gate_opened_at when absent, resolves the checkpoint gate with the approve action, and records current_state approved for the network.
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
intent_id: approve
---

# admin-satellite-approve

Approves the existing framework checkpoint for the satellite-network human gate.

## Input

- `network_id`
- `--max-network-spend <usd>` and `--max-account-spend <usd>`, required together only under the renderer ledger contract when an affected `new` site has no ready domain yet; approving them is approving the purchase caps.

The command receives `network_id` as `$ARGUMENTS`.

## Process

1. Run `scripts/resolve-gate.ts <network_id> [--max-network-spend <usd> --max-account-spend <usd>]`.
2. The script requires `overall_status: pass`.
3. The script enforces `strategy.audit_evidence_ttl_days`.
4. The script writes `gate_opened_at` if absent.
5. The script calls `resolveCheckpointGate({ action: "approve" })`.
6. The script records `current_state: approved`.

Under the renderer ledger contract, approval is review-bound: the script also verifies audited, recorded and current dist tree hashes are equal for every site, each site has a fresh passing `review_results` entry, `repairs` is empty, and `p2_coverage` covers every pair sharing a sitemap page kind per region.

The renderer branch also owns the purchase approval (single producer). When any affected site carrying a planned non-deferred domain lacks a ready domain — a `new` site that will POST or an `existing` site that will adopt — the script records `purchase_approval` (gate handoff id, planned names, assigned accounts, and caps when given) on the ledger through `updateNetworkLedger`. The caps flags are required only when a pending site is `new`-mode and must be given together as finite positive numbers; missing or malformed caps halt `PURCHASE_CAPS_MISSING` before the gate resolves. On approval the script prints each site's planned name, assigned account and the caps before recording. When every affected domain is already ready, caps are not needed, no `purchase_approval` is written, and purchase completes with no POST.

## Must Not

- Call `setCheckpointGate`
- Import `hook-state.ts` helpers other than `getCheckpointGate` and `resolveCheckpointGate`
- Approve stale audit evidence
